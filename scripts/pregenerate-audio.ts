import "dotenv/config";
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { getAllAudioEntries, type AudioClipEntry } from "../src/data/audioManifest";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_DIR = path.resolve(__dirname, "../public/assets/audio");
const MANIFEST_PATH = path.join(OUTPUT_DIR, "manifest.json");

/**
 * Splits longer Arabic passages into <=175-character chunks along natural
 * sentence/clause boundaries so every clip downloads cleanly without truncation.
 */
function splitArabicChunks(text: string, maxLen = 175): string[] {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLen) return [cleaned];

  const segments = cleaned
    .split(/(?<=[.؟!،:])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let current = "";

  for (const seg of segments) {
    if (seg.length > maxLen) {
      if (current) {
        chunks.push(current);
        current = "";
      }
      const words = seg.split(/\s+/);
      let piece = "";
      for (const w of words) {
        const candidate = piece ? `${piece} ${w}` : w;
        if (candidate.length > maxLen && piece) {
          chunks.push(piece);
          piece = w;
        } else {
          piece = candidate;
        }
      }
      if (piece) chunks.push(piece);
    } else {
      const candidate = current ? `${current} ${seg}` : seg;
      if (candidate.length > maxLen && current) {
        chunks.push(current);
        current = seg;
      } else {
        current = candidate;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

async function fetchTtsChunk(chunk: string): Promise<Buffer> {
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=ar&client=tw-ob&q=${encodeURIComponent(chunk)}`;

  let lastErr: unknown;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          Referer: "https://translate.google.com/",
        },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const arrBuf = await res.arrayBuffer();
      const buf = Buffer.from(arrBuf);
      if (buf.length < 300) {
        throw new Error(`Unexpectedly small MP3 payload (${buf.length} bytes)`);
      }
      return buf;
    } catch (err) {
      lastErr = err;
      const delay = 500 * Math.pow(2, attempt);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastErr;
}

function normalizeAndSaveMp3(buffers: Buffer[], outFile: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tmpFile = `${outFile}.tmp.mp3`;
    // Single chunk is already clean MPEG audio; multi-chunk is re-muxed via ffmpeg
    if (buffers.length === 1) {
      fs.writeFileSync(tmpFile, buffers[0]);
      fs.renameSync(tmpFile, outFile);
      resolve();
      return;
    }

    const combined = Buffer.concat(buffers);
    const ff = spawn("ffmpeg", [
      "-y",
      "-hide_banner",
      "-loglevel",
      "error",
      "-f",
      "mp3",
      "-i",
      "pipe:0",
      "-codec:a",
      "libmp3lame",
      "-ac",
      "1",
      "-ar",
      "24000",
      "-b:a",
      "48k",
      tmpFile,
    ]);

    let stderr = "";
    ff.stderr.on("data", (d: Buffer) => {
      stderr += d.toString();
    });
    ff.on("error", reject);
    ff.on("close", (code) => {
      if (code === 0 && fs.existsSync(tmpFile)) {
        fs.renameSync(tmpFile, outFile);
        resolve();
      } else {
        if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
        reject(new Error(`ffmpeg exited with code ${code}: ${stderr}`));
      }
    });
    ff.stdin.on("error", () => {});
    ff.stdin.write(combined);
    ff.stdin.end();
  });
}

async function downloadEntry(entry: AudioClipEntry): Promise<void> {
  const outFile = path.join(OUTPUT_DIR, `${entry.key}.mp3`);
  const chunks = splitArabicChunks(entry.text);
  const buffers: Buffer[] = [];
  for (const chunk of chunks) {
    buffers.push(await fetchTtsChunk(chunk));
  }
  await normalizeAndSaveMp3(buffers, outFile);
}

function writeManifest(entries: AudioClipEntry[]): number {
  const availableKeys = entries
    .map((e) => e.key)
    .filter((key) => {
      const p = path.join(OUTPUT_DIR, `${key}.mp3`);
      return fs.existsSync(p) && fs.statSync(p).size > 300;
    })
    .sort();

  fs.writeFileSync(
    MANIFEST_PATH,
    JSON.stringify({ version: 1, count: availableKeys.length, keys: availableKeys }),
    "utf8"
  );
  return availableKeys.length;
}

async function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const entries = getAllAudioEntries();

  const concurrencyArg = process.argv.find((a) => a.startsWith("--concurrency="));
  const concurrency = concurrencyArg ? Number(concurrencyArg.split("=")[1]) : 8;

  const missing = entries.filter((entry) => {
    const outFile = path.join(OUTPUT_DIR, `${entry.key}.mp3`);
    return !fs.existsSync(outFile) || fs.statSync(outFile).size <= 300;
  });

  console.log(
    `Total unique speaker clips: ${entries.length} | Already downloaded: ${entries.length - missing.length} | Remaining: ${missing.length}`
  );

  if (missing.length === 0) {
    const count = writeManifest(entries);
    console.log(`All ${count}/${entries.length} clips ready! Manifest up to date.`);
    return;
  }

  let nextIdx = 0;
  let completed = 0;
  let failed = 0;

  async function worker() {
    while (true) {
      const idx = nextIdx++;
      if (idx >= missing.length) return;
      const entry = missing[idx];
      try {
        await downloadEntry(entry);
        completed++;
        if (completed % 40 === 0 || completed === missing.length) {
          console.log(`Progress: ${completed}/${missing.length} downloaded (${failed} failed)`);
        }
      } catch (err) {
        failed++;
        console.error(
          `Failed [${entry.key}]:`,
          err instanceof Error ? err.message : err
        );
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, missing.length) }, () => worker())
  );

  const readyCount = writeManifest(entries);
  console.log(
    `Done! Ready on disk: ${readyCount}/${entries.length} (${failed} failed).`
  );
  if (failed > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
