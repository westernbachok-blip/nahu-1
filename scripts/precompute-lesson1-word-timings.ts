import "dotenv/config";
import fs from "fs";
import path from "path";
import { execFileSync, spawnSync } from "child_process";
import { GoogleGenAI } from "@google/genai";
import { LESSONS } from "../src/data/index";
import { getAudioCacheKey } from "../src/data/audioManifest";
import { tokenizeArabicSentence } from "../src/utils/arabicMorphology";

const AUDIO_DIR = path.resolve(process.cwd(), "public/assets/audio");
const OUT_TS_FILE = path.resolve(process.cwd(), "src/data/lessonWordTimings.ts");

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
    timeout: 25000,
  },
});

interface SpeechIsland {
  start: number;
  end: number;
}

interface RawWordTiming {
  index: number;
  word: string;
  start: number;
  end: number;
}

function getDuration(filePath: string): number {
  const out = execFileSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      filePath,
    ],
    { encoding: "utf8" }
  ).trim();
  return parseFloat(out);
}

function detectSpeechIslands(filePath: string, totalDuration: number): SpeechIsland[] {
  const res = spawnSync(
    "ffmpeg",
    [
      "-i",
      filePath,
      "-af",
      "silencedetect=noise=-34dB:d=0.15",
      "-f",
      "null",
      "-",
    ],
    { encoding: "utf8" }
  );

  const silences: Array<{ start: number; end: number }> = [];
  let curStart: number | null = null;
  for (const line of (res.stderr || "").split(/\r?\n/)) {
    const m1 = line.match(/silence_start:\s*([0-9.]+)/);
    if (m1) {
      curStart = parseFloat(m1[1]);
      continue;
    }
    const m2 = line.match(
      /silence_end:\s*([0-9.]+)\s*\|\s*silence_duration:\s*([0-9.]+)/
    );
    if (m2) {
      const end = parseFloat(m2[1]);
      const dur = parseFloat(m2[2]);
      const start = curStart !== null ? curStart : Math.max(0, end - dur);
      silences.push({ start, end });
      curStart = null;
    }
  }
  if (curStart !== null) {
    silences.push({ start: curStart, end: totalDuration });
  }

  const islands: SpeechIsland[] = [];
  let cursor = 0;
  for (const s of silences) {
    // Filter out tiny <0.14s click artifacts at start/middle
    if (s.start - cursor >= 0.16) {
      islands.push({
        start: Number(cursor.toFixed(2)),
        end: Number(s.start.toFixed(2)),
      });
    }
    cursor = Math.max(cursor, s.end);
  }
  if (totalDuration - cursor >= 0.16) {
    islands.push({
      start: Number(cursor.toFixed(2)),
      end: Number(totalDuration.toFixed(2)),
    });
  }
  return islands;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function estimateWordWeight(word: string): number {
  const base = word.replace(/[\u064B-\u065F\u0670\u0640\s]/g, "").length;
  const longVowels = (word.match(/[اويى]/g) || []).length;
  const shadda = (word.match(/\u0651/g) || []).length;
  return Math.max(2, base + longVowels * 0.4 + shadda * 0.5);
}

function sanitizeAndAlignTimings(
  raw: RawWordTiming[],
  expectedWords: string[],
  islands: SpeechIsland[],
  totalDuration: number
): RawWordTiming[] {
  const n = expectedWords.length;
  const speechStart = islands.length > 0 ? islands[0].start : 0;
  const speechEnd =
    islands.length > 0 ? islands[islands.length - 1].end : totalDuration;

  const byIndex = new Map<number, RawWordTiming>();
  for (const item of raw) {
    if (
      typeof item.index === "number" &&
      item.index >= 0 &&
      item.index < n &&
      Number.isFinite(item.start) &&
      Number.isFinite(item.end)
    ) {
      byIndex.set(item.index, item);
    }
  }

  const out: RawWordTiming[] = [];
  for (let i = 0; i < n; i++) {
    const hit = byIndex.get(i);
    if (hit) {
      out.push({
        index: i,
        word: expectedWords[i],
        start: Math.max(0, Math.min(totalDuration, hit.start)),
        end: Math.max(0, Math.min(totalDuration, hit.end)),
      });
    } else {
      const prevEnd = i > 0 ? out[i - 1].end : speechStart;
      const remaining = Math.max(0.15, speechEnd - prevEnd);
      const step = remaining / (n - i);
      out.push({
        index: i,
        word: expectedWords[i],
        start: prevEnd,
        end: prevEnd + step,
      });
    }
  }

  // Enforce monotonic progression with sensible minimum word duration
  const MIN_DUR = 0.12;
  if (out[0].start < speechStart - 0.15 || out[0].start > speechStart + 0.35) {
    out[0].start = speechStart;
  }

  for (let i = 0; i < n; i++) {
    if (i > 0 && out[i].start < out[i - 1].end) {
      const mid = (out[i - 1].end + out[i].start) / 2;
      if (mid - out[i - 1].start >= MIN_DUR) {
        out[i - 1].end = mid;
        out[i].start = mid;
      } else {
        out[i].start = out[i - 1].end;
      }
    }
    if (out[i].end <= out[i].start + MIN_DUR) {
      out[i].end = Math.min(totalDuration, out[i].start + 0.22);
    }
  }

  // Sanity check: if Gemini timestamps drifted wildly (>25% out of speechEnd), distribute proportionally across islands
  const spanCovered = out[n - 1].end - out[0].start;
  const expectedSpan = speechEnd - speechStart;
  if (spanCovered < expectedSpan * 0.65 || out[n - 1].end > totalDuration + 0.05) {
    console.warn("  [Sanity] Adjusting drifted timestamps proportionally across speech span.");
    const weights = expectedWords.map(estimateWordWeight);
    const totalW = weights.reduce((a, b) => a + b, 0);
    let t = speechStart;
    for (let i = 0; i < n; i++) {
      const d = (weights[i] / totalW) * expectedSpan;
      out[i].start = t;
      out[i].end = t + d;
      t += d;
    }
  }

  out[n - 1].end = Math.min(totalDuration, Math.max(out[n - 1].end, speechEnd));

  return out.map((w) => ({
    index: w.index,
    word: w.word,
    start: round2(w.start),
    end: round2(w.end),
  }));
}

function distributeAcrossIslands(
  expectedWords: string[],
  islands: SpeechIsland[],
  totalDuration: number
): RawWordTiming[] {
  const n = expectedWords.length;
  if (n === 0) return [];
  const activeIslands =
    islands.length > 0
      ? islands
      : [{ start: 0, end: Math.max(0.2, totalDuration) }];
  const weights = expectedWords.map(estimateWordWeight);
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const totalSpeechSpan = activeIslands.reduce(
    (sum, isl) => sum + Math.max(0.05, isl.end - isl.start),
    0
  );

  // Map cumulative acoustic offset [0..totalSpeechSpan] onto actual [start..end] islands
  const mapSpeechOffsetToRealTime = (offset: number): number => {
    let rem = Math.max(0, Math.min(totalSpeechSpan, offset));
    for (const isl of activeIslands) {
      const span = Math.max(0.05, isl.end - isl.start);
      if (rem <= span + 1e-6) {
        return isl.start + rem;
      }
      rem -= span;
    }
    return activeIslands[activeIslands.length - 1].end;
  };

  const out: RawWordTiming[] = [];
  let accW = 0;
  for (let i = 0; i < n; i++) {
    const startOffset = (accW / totalWeight) * totalSpeechSpan;
    accW += weights[i];
    const endOffset = (accW / totalWeight) * totalSpeechSpan;
    const start = mapSpeechOffsetToRealTime(startOffset);
    const end = Math.max(start + 0.08, mapSpeechOffsetToRealTime(endOffset));
    out.push({
      index: i,
      word: expectedWords[i],
      start: round2(Math.min(totalDuration, start)),
      end: round2(Math.min(totalDuration, end)),
    });
  }
  return out;
}

async function extractWordTimingsForSentence(
  sentenceId: string,
  sentenceAr: string,
  useGemini: boolean
): Promise<{
  sentenceId: string;
  audioKey: string;
  duration: number;
  words: RawWordTiming[];
}> {
  const audioKey = getAudioCacheKey("passage", sentenceAr.trim());
  const mp3Path = path.join(AUDIO_DIR, `${audioKey}.mp3`);
  if (!fs.existsSync(mp3Path)) {
    throw new Error(`Missing MP3 for ${sentenceId}: ${mp3Path}`);
  }

  const duration = round2(getDuration(mp3Path));
  const islands = detectSpeechIslands(mp3Path, duration);
  const tokens = tokenizeArabicSentence(sentenceAr);
  const words = tokens.filter((t) => t.isArabicWord).map((t) => t.text);

  if (!useGemini || !process.env.GEMINI_API_KEY) {
    const aligned = distributeAcrossIslands(words, islands, duration);
    return {
      sentenceId,
      audioKey,
      duration,
      words: aligned,
    };
  }

  const mp3Base64 = fs.readFileSync(mp3Path).toString("base64");
  const numberedWords = words.map((w, idx) => `${idx}: ${w}`).join("\n");
  const islandsDesc = islands
    .map(
      (isl, idx) =>
        `Phrase ${idx + 1}: ${isl.start.toFixed(2)}s -> ${isl.end.toFixed(2)}s`
    )
    .join(", ");

  const prompt = [
    `Perform exact forced word-level audio alignment on this Classical Arabic recitation.`,
    `Total audio duration: ${duration.toFixed(2)} seconds.`,
    `Measured acoustic speech regions (non-silent speech phrases): ${islandsDesc}.`,
    `Listen carefully to the attached Arabic MP3 audio and return the EXACT start time and end time (in seconds, 2 decimal places) when each word begins and ends being spoken (indices 0 through ${words.length - 1}).`,
    `Rules:`,
    `- Return every single index 0..${words.length - 1} in order.`,
    `- Align phrase boundaries accurately to the measured acoustic speech regions above.`,
    `- Never overlap consecutive words (word[i].start >= word[i-1].end).`,
    `- Keep all timestamps within [${islands[0]?.start.toFixed(2) ?? "0.00"}, ${islands[islands.length - 1]?.end.toFixed(2) ?? duration.toFixed(2)}].`,
    ``,
    `Ordered Arabic words:`,
    numberedWords,
  ].join("\n");

  const modelsToTry = ["gemini-3.5-flash-lite", "gemini-4-hydrogen"] as const;
  let parsedWords: RawWordTiming[] | null = null;
  let lastErr: unknown;

  for (const model of modelsToTry) {
    try {
      console.log(
        `[${sentenceId}] Aligning ${words.length} words (${duration.toFixed(2)}s, ${islands.length} phrases) with ${model}...`
      );
      const interaction = await ai.interactions.create({
        model,
        input: [
          {
            type: "audio",
            mime_type: "audio/mp3",
            data: mp3Base64,
          },
          {
            type: "text",
            text: prompt,
          },
        ],
        generation_config: {
          thinking_level: "low",
        },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              words: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    index: { type: "integer" },
                    word: { type: "string" },
                    start: { type: "number" },
                    end: { type: "number" },
                  },
                  required: ["index", "word", "start", "end"],
                },
              },
            },
            required: ["words"],
          },
        },
        store: false,
      });

      const txt = interaction.output_text?.trim();
      if (!txt) throw new Error("Empty JSON response");
      const json = JSON.parse(txt) as { words?: RawWordTiming[] };
      if (!Array.isArray(json.words) || json.words.length === 0) {
        throw new Error("Missing words array");
      }
      parsedWords = json.words;
      break;
    } catch (err) {
      lastErr = err;
      console.warn(
        `[${sentenceId}] ${model} failed:`,
        (err as { status?: number; message?: string })?.status ||
          (err as Error)?.message
      );
    }
  }

  if (!parsedWords) {
    throw lastErr;
  }

  const aligned = sanitizeAndAlignTimings(parsedWords, words, islands, duration);
  console.log(`[${sentenceId}] Phrases: ${islandsDesc}`);
  aligned.forEach((w) => {
    console.log(
      `  [${String(w.index).padStart(2, "0")}] ${w.start.toFixed(2)}s -> ${w.end.toFixed(2)}s (${(w.end - w.start).toFixed(2)}s) | ${w.word}`
    );
  });

  return {
    sentenceId,
    audioKey,
    duration,
    words: aligned,
  };
}

async function main() {
  const useGemini = process.argv.includes("--gemini");
  const mergeExisting = process.argv.includes("--merge");
  if (useGemini && !process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is required when --gemini is specified.");
  }

  const lessonIdsArg = process.argv.find((a) => a.startsWith("--lessons="));
  const targetIds = lessonIdsArg
    ? lessonIdsArg
        .split("=")[1]
        .split(",")
        .map((n) => Number(n.trim()))
    : LESSONS.map((l) => l.id);

  const existingModule = mergeExisting
    ? await import("../src/data/lessonWordTimings").catch(() => null)
    : null;
  const entries: Record<
    string,
    {
      sentenceId: string;
      audioKey: string;
      duration: number;
      words: RawWordTiming[];
    }
  > = { ...(existingModule?.LESSON_WORD_TIMINGS ?? {}) };

  for (const lessonId of targetIds) {
    const lesson = LESSONS.find((l) => l.id === lessonId);
    if (!lesson) continue;
    for (const ex of lesson.examples) {
      entries[ex.id] = await extractWordTimingsForSentence(ex.id, ex.ar, useGemini);
    }
  }

  const tsContent = `// Auto-generated word-level karaoke timestamps for Sadaltager sentence recordings.
// Generated by scripts/precompute-lesson1-word-timings.ts

export interface WordTimestamp {
  index: number;
  word: string;
  start: number;
  end: number;
}

export interface SentenceWordTiming {
  sentenceId: string;
  audioKey: string;
  duration: number;
  words: WordTimestamp[];
}

export const LESSON_WORD_TIMINGS: Record<string, SentenceWordTiming> = ${JSON.stringify(
    entries,
    null,
    2
  )};

export function getSentenceWordTimings(
  sentenceId: string
): WordTimestamp[] | undefined {
  return LESSON_WORD_TIMINGS[sentenceId]?.words;
}
`;

  fs.writeFileSync(OUT_TS_FILE, tsContent, "utf8");
  console.log(
    `\n✅ Wrote precomputed word timestamps for ${Object.keys(entries).length} sentences (Lessons ${targetIds.join(", ")}) to ${OUT_TS_FILE}`
  );
}

main().catch((err) => {
  console.error("Failed to precompute word timings:", err);
  process.exit(1);
});
