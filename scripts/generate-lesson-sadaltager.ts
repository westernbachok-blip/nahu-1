import "dotenv/config";
import fs from "fs";
import os from "os";
import path from "path";
import { execFileSync, spawnSync } from "child_process";
import { GoogleGenAI } from "@google/genai";
import { LESSONS } from "../src/data/index";
import { stripHighlightMarkers } from "../src/utils/nahuScoring";
import { getAudioCacheKey, type TtsMode } from "../src/data/audioManifest";

const OUT_DIR = path.resolve(process.cwd(), "public/assets/audio");

const STYLE_INSTRUCTIONS =
  "Read the following Classical Arabic textbook lines clearly at a gentle, natural teacher's pace, pronouncing every harakat accurately. Leave a distinct ~1.5-second pause between each blank-line-separated block, and a natural ~0.8-second pause at '—' or '|'.";

const VOICE_NAME = "Sadaltager";
const modelArg = process.argv.find((a) => a.startsWith("--model="));
const TTS_MODEL = modelArg ? modelArg.split("=")[1] : "gemini-3.8-flash-tts";
const COMPACT_MODE = process.argv.includes("--compact");

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

interface BatchItem {
  key: string;
  mode: TtsMode;
  originalText: string;
  spokenText: string;
  label: string;
}

interface SilenceInterval {
  start: number;
  end: number;
  duration: number;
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

function parseSilenceStderr(stderr: string): SilenceInterval[] {
  const intervals: SilenceInterval[] = [];
  let currentStart: number | null = null;
  for (const line of stderr.split(/\r?\n/)) {
    const startMatch = line.match(/silence_start:\s*([0-9.]+)/);
    if (startMatch) {
      currentStart = parseFloat(startMatch[1]);
      continue;
    }
    const endMatch = line.match(
      /silence_end:\s*([0-9.]+)\s*\|\s*silence_duration:\s*([0-9.]+)/
    );
    if (endMatch) {
      const end = parseFloat(endMatch[1]);
      const duration = parseFloat(endMatch[2]);
      const start =
        currentStart !== null ? currentStart : Math.max(0, end - duration);
      intervals.push({ start, end, duration });
      currentStart = null;
    }
  }
  return intervals;
}

function findInteriorSilences(
  wavPath: string,
  totalDuration: number,
  minDurationSec: number,
  noiseDb: number
): SilenceInterval[] {
  const res = spawnSync(
    "ffmpeg",
    [
      "-i",
      wavPath,
      "-af",
      `silencedetect=noise=${noiseDb}dB:d=${minDurationSec}`,
      "-f",
      "null",
      "-",
    ],
    { encoding: "utf8" }
  );
  const raw = parseSilenceStderr(res.stderr || "");
  return raw.filter((iv) => iv.start > 0.12 && iv.end < totalDuration - 0.12);
}

async function generateBatchWav(
  batchName: string,
  items: BatchItem[],
  tmpDir: string
): Promise<string> {
  const scriptText = items.map((it) => it.spokenText).join("\n\n");
  console.log(
    `\n[Batch ${batchName}] Calling ${TTS_MODEL} (voice=${VOICE_NAME}) for ${items.length} blocks (${scriptText.length} chars)...`
  );

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await audioAi.interactions.create({
        model: TTS_MODEL,
        input: [
          {
            type: "text",
            text: scriptText,
            annotations: [
              {
                type: "speech_metadata",
                style: STYLE_INSTRUCTIONS,
              },
            ],
          },
        ],
        response_format: { type: "audio" },
        generation_config: {
          speech_config: [
            {
              language: "ar-XA",
              voice: VOICE_NAME,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        throw new Error(`No audio data returned for batch ${batchName}`);
      }
      const wavBuf = Buffer.from(audio.data, "base64");
      const wavPath = path.join(tmpDir, `${batchName}.wav`);
      fs.writeFileSync(wavPath, wavBuf);
      const dur = getDuration(wavPath);
      console.log(
        `[Batch ${batchName}] Received WAV: ${(wavBuf.length / 1024).toFixed(1)} KB, duration=${dur.toFixed(2)}s`
      );
      return wavPath;
    } catch (err) {
      lastError = err;
      console.warn(`[Batch ${batchName}] Attempt ${attempt + 1} failed:`, err);
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
  }
  throw lastError;
}

function estimateSpeechWeight(text: string): number {
  const baseChars = text.replace(/[\u064B-\u065F\u0670\u0640\s]/g, "").length;
  const internalPauses = (text.match(/[،,:؛—|]/g) || []).length;
  return Math.max(3, baseChars + internalPauses * 4.5);
}

function pickOptimalBoundaries(
  silences: SilenceInterval[],
  items: BatchItem[],
  speechStart: number,
  speechEnd: number
): SilenceInterval[] {
  const N = items.length;
  const K = N - 1;
  const M = silences.length;
  if (K === 0) return [];
  if (M === K) return silences;

  const weights = items.map((it) => estimateSpeechWeight(it.spokenText));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const totalSpan = Math.max(0.5, speechEnd - speechStart);

  const expectedDurs = weights.map((w) => (w / totalWeight) * totalSpan);
  const maxGap = Math.max(...silences.map((s) => s.duration), 1.0);

  const pts: number[] = [
    speechStart,
    ...silences.map((s) => (s.start + s.end) / 2),
    speechEnd,
  ];

  const INF = 1e18;
  const dp: number[][] = Array.from({ length: N + 1 }, () =>
    Array(M + 2).fill(INF)
  );
  const prev: number[][] = Array.from({ length: N + 1 }, () =>
    Array(M + 2).fill(-1)
  );

  const segmentCost = (
    blockIdx: number,
    startPtIdx: number,
    endPtIdx: number
  ): number => {
    const segDur = pts[endPtIdx] - pts[startPtIdx];
    const exp = expectedDurs[blockIdx];
    if (segDur < Math.max(0.68, exp * 0.35)) return INF / 10;
    const relErr = (segDur - exp) / Math.max(exp, 1.2);
    const gapScore =
      endPtIdx >= 1 && endPtIdx <= M
        ? (1 - Math.min(1, silences[endPtIdx - 1].duration / maxGap)) * 1.4 +
          (silences[endPtIdx - 1].duration < 0.72 ? 2.5 : 0)
        : 0;
    return relErr * relErr * 4.0 + gapScore;
  };

  for (let j = 1; j <= M - (K - 1); j++) {
    dp[1][j] = segmentCost(0, 0, j);
    prev[1][j] = 0;
  }

  for (let i = 2; i <= K; i++) {
    for (let j = i; j <= M - (K - i); j++) {
      let bestCost = INF;
      let bestP = -1;
      for (let p = i - 1; p < j; p++) {
        if (dp[i - 1][p] >= INF / 20) continue;
        const c = dp[i - 1][p] + segmentCost(i - 1, p, j);
        if (c < bestCost) {
          bestCost = c;
          bestP = p;
        }
      }
      dp[i][j] = bestCost;
      prev[i][j] = bestP;
    }
  }

  let bestTotal = INF;
  let lastSplit = -1;
  for (let p = K; p <= M; p++) {
    if (dp[K][p] >= INF / 20) continue;
    const c = dp[K][p] + segmentCost(N - 1, p, M + 1);
    if (c < bestTotal) {
      bestTotal = c;
      lastSplit = p;
    }
  }

  if (lastSplit === -1) {
    return [...silences]
      .sort((a, b) => b.duration - a.duration)
      .slice(0, K)
      .sort((a, b) => a.start - b.start);
  }

  const chosenIndices: number[] = [];
  let cur = lastSplit;
  for (let i = K; i >= 1; i--) {
    chosenIndices.push(cur - 1);
    cur = prev[i][cur];
  }
  chosenIndices.reverse();
  return chosenIndices.map((idx) => silences[idx]);
}

function sliceBatchToMp3s(
  batchName: string,
  wavPath: string,
  items: BatchItem[]
): { key: string; mp3Path: string; duration: number }[] {
  const totalDuration = getDuration(wavPath);
  const neededSplits = items.length - 1;

  let silences: SilenceInterval[] = [];
  const attempts: [number, number][] = [
    [0.45, -36],
    [0.35, -34],
    [0.25, -32],
    [0.18, -30],
    [0.12, -28],
    [0.08, -26],
    [0.05, -24],
  ];
  for (const [minDur, db] of attempts) {
    silences = findInteriorSilences(wavPath, totalDuration, minDur, db);
    if (silences.length >= neededSplits) {
      console.log(
        `[Batch ${batchName}] Detected ${silences.length} interior silences (d>=${minDur}s, noise=${db}dB); need ${neededSplits}.`
      );
      break;
    }
  }

  if (silences.length < neededSplits) {
    throw new Error(
      `[Batch ${batchName}] Only detected ${silences.length} interior silences, need ${neededSplits}!`
    );
  }

  const chosen = pickOptimalBoundaries(silences, items, 0, totalDuration);
  const minChosenDur =
    chosen.length > 0 ? Math.min(...chosen.map((c) => c.duration)) : 0;
  const avgChosenDur =
    chosen.reduce((acc, c) => acc + c.duration, 0) / Math.max(1, chosen.length);
  console.log(
    `[Batch ${batchName}] DP-aligned ${chosen.length} boundaries: minGap=${minChosenDur.toFixed(2)}s, avgGap=${avgChosenDur.toFixed(2)}s`
  );

  const PAD = 0.075;
  const segments: { start: number; end: number }[] = [];
  for (let i = 0; i < items.length; i++) {
    const segStart = i === 0 ? 0 : Math.max(0, chosen[i - 1].end - PAD);
    const segEnd =
      i === items.length - 1
        ? totalDuration
        : Math.min(totalDuration, chosen[i].start + PAD);
    segments.push({ start: segStart, end: segEnd });
  }

  const results: { key: string; mp3Path: string; duration: number }[] = [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const seg = segments[i];
    const segDur = Math.max(0.25, seg.end - seg.start);
    const mp3Path = path.join(OUT_DIR, `${item.key}.mp3`);
    const fadeOutStart = Math.max(0.05, segDur - 0.025);

    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-ss",
        seg.start.toFixed(3),
        "-to",
        seg.end.toFixed(3),
        "-i",
        wavPath,
        "-af",
        `afade=t=in:st=0:d=0.015,afade=t=out:st=${fadeOutStart.toFixed(3)}:d=0.02`,
        "-ac",
        "1",
        "-ar",
        "24000",
        "-c:a",
        "libmp3lame",
        "-b:a",
        "64k",
        mp3Path,
      ],
      { stdio: "ignore" }
    );

    const finalDur = getDuration(mp3Path);
    const baseLen = item.spokenText.replace(
      /[\u064B-\u065F\u0670\u0640\s]/g,
      ""
    ).length;
    console.log(
      `  -> [${i + 1}/${items.length}] ${item.key}.mp3 (${finalDur.toFixed(2)}s, ${baseLen} ch) | ${item.label}: ${item.originalText.slice(0, 48)}`
    );
    results.push({ key: item.key, mp3Path, duration: finalDur });
  }
  return results;
}

function stitchFullPassage(
  sentenceMp3Paths: string[],
  outKey: string,
  tmpDir: string
): void {
  const silencePath = path.join(tmpDir, "pause_650ms.mp3");
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-f",
      "lavfi",
      "-i",
      "anullsrc=r=24000:cl=mono",
      "-t",
      "0.65",
      "-c:a",
      "libmp3lame",
      "-b:a",
      "64k",
      silencePath,
    ],
    { stdio: "ignore" }
  );

  const listLines: string[] = [];
  sentenceMp3Paths.forEach((p, idx) => {
    listLines.push(`file '${p.replace(/'/g, "'\\''")}'`);
    if (idx < sentenceMp3Paths.length - 1) {
      listLines.push(`file '${silencePath.replace(/'/g, "'\\''")}'`);
    }
  });
  const listFile = path.join(tmpDir, "full_passage_concat.txt");
  fs.writeFileSync(listFile, listLines.join("\n"));

  const outMp3 = path.join(OUT_DIR, `${outKey}.mp3`);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      listFile,
      "-ac",
      "1",
      "-ar",
      "24000",
      "-c:a",
      "libmp3lame",
      "-b:a",
      "64k",
      outMp3,
    ],
    { stdio: "ignore" }
  );

  const dur = getDuration(outMp3);
  console.log(
    `\n[Full Passage] Stitched ${outKey}.mp3 (${dur.toFixed(2)}s) from ${sentenceMp3Paths.length} Sadaltager sentence clips!`
  );
}

async function main() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is required.");
  }

  const lessonArg = process.argv.find((a) => a.startsWith("--lesson="));
  const lessonId = lessonArg ? Number(lessonArg.split("=")[1]) : 2;
  const lesson = LESSONS.find((l) => l.id === lessonId);
  if (!lesson) {
    throw new Error(`Lesson ${lessonId} not found.`);
  }

  const batchesArg = process.argv.find((a) => a.startsWith("--batches="));
  const selectedBatches = batchesArg
    ? new Set(
        batchesArg
          .split("=")[1]
          .split(",")
          .map((s) => Number(s.trim()))
      )
    : new Set([1, 2, 3, 4]);

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const tmpDir = fs.mkdtempSync(
    path.join(os.tmpdir(), `nahu-l${lessonId}-sadaltager-`)
  );

  const mkItem = (
    originalText: string,
    mode: TtsMode,
    label: string,
    spokenOverride?: string
  ): BatchItem => ({
    key: getAudioCacheKey(mode, originalText.trim()),
    mode,
    originalText: originalText.trim(),
    spokenText: (spokenOverride ?? originalText).trim(),
    label,
  });

  const dedupe = (arr: BatchItem[]): BatchItem[] => {
    const seen = new Set<string>();
    return arr.filter((it) => {
      if (seen.has(it.key)) return false;
      seen.add(it.key);
      return true;
    });
  };

  // Batch 1: Lesson example sentences
  const batch1 = dedupe(
    lesson.examples.map((ex, idx) =>
      mkItem(ex.ar, "passage", `example_${idx + 1}`)
    )
  );

  // Batch 2: Grammar rules, rule chips, branches, terms, comparison rows
  const batch2Raw: BatchItem[] = [
    ...lesson.rules.map((r, i) => mkItem(r.definitionAr, "passage", `ruleDef_${i + 1}`)),
    ...lesson.rules.flatMap((r, ri) =>
      r.examplesAr.map((chip, ci) => mkItem(chip, "word", `ruleChip_${ri + 1}_${ci + 1}`))
    ),
    ...lesson.summaryBranches.map((b, i) =>
      mkItem(stripHighlightMarkers(b.exampleAr), "passage", `branch_${i + 1}`)
    ),
    ...lesson.terms.map((t, i) => mkItem(t.termAr, "word", `term_${i + 1}`)),
  ];
  if (lesson.comparisonTable) {
    lesson.comparisonTable.rows.forEach((row, i) => {
      batch2Raw.push(mkItem(`${row.rightAr}، ${row.leftAr}`, "passage", `cmp_${i + 1}`));
    });
  }
  const batch2 = dedupe(batch2Raw);

  // Batch 3: Table Extract & Match Pairs
  const batch3Raw: BatchItem[] = [];
  for (const ex of lesson.exercises) {
    if (ex.type === "table_extract") {
      ex.rows.forEach((row, i) =>
        batch3Raw.push(mkItem(row.sentenceAr, "passage", `extract_${i + 1}`))
      );
    } else if (ex.type === "match_pairs") {
      ex.items.forEach((p, i) =>
        batch3Raw.push(
          mkItem(
            `${p.rightAr}، ${p.leftAr}`,
            "word",
            `match_${i + 1}`,
            `${p.rightAr} — ${p.leftAr}`
          )
        )
      );
    }
  }
  const batch3 = dedupe(batch3Raw);

  // Batch 4: Remaining Nahu exercises (Transform, Fill Blank, Reorder, Compose)
  const batch4Raw: BatchItem[] = [];
  for (const ex of lesson.exercises) {
    if (ex.type === "fill_blank") {
      ex.items.forEach((it, i) => {
        const orig = `${it.beforeAr} ${it.answerAr} ${it.afterAr}`.trim();
        batch4Raw.push(
          mkItem(orig, "passage", `fill_${i + 1}`, orig.replace(/\s+\./g, "."))
        );
      });
    } else if (ex.type === "transform_sentence") {
      ex.items.forEach((it, i) => {
        batch4Raw.push(mkItem(it.promptAr, "passage", `trPrompt_${i + 1}`));
        batch4Raw.push(mkItem(it.answerAr, "passage", `trAns_${i + 1}`));
        if (it.secondaryAnswerAr) {
          batch4Raw.push(mkItem(it.secondaryAnswerAr, "word", `trSec_${i + 1}`));
        }
      });
    } else if (ex.type === "reorder_sentence") {
      ex.items.forEach((it, i) =>
        batch4Raw.push(
          mkItem(it.correctOrder.join(" "), "passage", `reorder_${i + 1}`)
        )
      );
    } else if (ex.type === "compose_sentence") {
      ex.items.forEach((it, i) =>
        batch4Raw.push(mkItem(it.sampleSentenceAr, "passage", `compose_${i + 1}`))
      );
    }
  }
  const batch4 = dedupe(batch4Raw);

  console.log(
    `Lesson ${lessonId} Sadaltager Plan: B1=${batch1.length}, B2=${batch2.length}, B3=${batch3.length}, B4=${batch4.length} (+ 1 stitched full passage = ${
      batch1.length + batch2.length + batch3.length + batch4.length + 1
    } clips)`
  );

  const reuseRestArg = process.argv.find((a) => a.startsWith("--reuse-rest-wav="));
  const reuseRestWav = reuseRestArg ? reuseRestArg.split("=")[1] : null;

  if (selectedBatches.has(1) && batch1.length > 0 && !reuseRestWav) {
    const wav1 = await generateBatchWav(`l${lessonId}_b1_examples`, batch1, tmpDir);
    const res1 = sliceBatchToMp3s(`l${lessonId}_b1_examples`, wav1, batch1);
    const fullPassageText = lesson.examples.map((s) => s.ar).join(" ");
    const fullPassageKey = getAudioCacheKey("passage", fullPassageText);
    stitchFullPassage(
      res1.map((r) => r.mp3Path),
      fullPassageKey,
      tmpDir
    );
  }

  if (COMPACT_MODE) {
    const combinedRest = dedupe([...batch2, ...batch3, ...batch4]);
    if (combinedRest.length > 0) {
      const wavRest = reuseRestWav
        ? reuseRestWav
        : await generateBatchWav(
            `l${lessonId}_rest_compact`,
            combinedRest,
            tmpDir
          );
      sliceBatchToMp3s(`l${lessonId}_rest_compact`, wavRest, combinedRest);
    }
  } else {
    if (selectedBatches.has(2) && batch2.length > 0) {
      const wav2 = await generateBatchWav(`l${lessonId}_b2_words`, batch2, tmpDir);
      sliceBatchToMp3s(`l${lessonId}_b2_words`, wav2, batch2);
    }

    if (selectedBatches.has(3) && batch3.length > 0) {
      const wav3 = await generateBatchWav(`l${lessonId}_b3_comp_match`, batch3, tmpDir);
      sliceBatchToMp3s(`l${lessonId}_b3_comp_match`, wav3, batch3);
    }

    if (selectedBatches.has(4) && batch4.length > 0) {
      const wav4 = await generateBatchWav(`l${lessonId}_b4_exercises`, batch4, tmpDir);
      sliceBatchToMp3s(`l${lessonId}_b4_exercises`, wav4, batch4);
    }
  }

  fs.rmSync(tmpDir, { recursive: true, force: true });

  // Bump manifest version so browser busts cache immediately
  const manifestPath = path.join(OUT_DIR, "manifest.json");
  if (fs.existsSync(manifestPath)) {
    const m = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    m.version = (m.version || 1) + 1;
    m.lessonVoices = {
      ...(m.lessonVoices || {}),
      [`lesson${lessonId}`]: `${TTS_MODEL}:${VOICE_NAME}`,
    };
    fs.writeFileSync(manifestPath, JSON.stringify(m));
    console.log(`\nUpdated manifest.json -> version=${m.version}`);
  }

  console.log(
    `\n✅ All Lesson ${lessonId} Sadaltager clips completed cleanly!`
  );
}

main().catch((err) => {
  console.error("Lesson Sadaltager generation failed:", err);
  process.exit(1);
});
