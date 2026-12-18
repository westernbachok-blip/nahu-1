import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import { getAudioCacheKey, type TtsMode } from "./src/data/audioManifest";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

const STATIC_AUDIO_DIR = path.resolve(
  __dirname,
  isProduction ? "dist/assets/audio" : "public/assets/audio"
);

let _ai: GoogleGenAI | null = null;
let _audioAi: GoogleGenAI | null = null;

function getAi(): GoogleGenAI {
  if (!_ai) {
    _ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return _ai;
}

function getAudioAi(): GoogleGenAI {
  if (!_audioAi) {
    _audioAi = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: "v1beta",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return _audioAi;
}

interface CachedAudio {
  audioBase64: string;
  mimeType: string;
}

const MAX_CACHE_ENTRIES = 250;
const ttsCache = new Map<string, CachedAudio>();

const MAX_ANALYSIS_CACHE = 400;
const wordAnalysisCache = new Map<string, Record<string, unknown>>();

function getCachedAudio(key: string): CachedAudio | undefined {
  const hit = ttsCache.get(key);
  if (!hit) return undefined;
  ttsCache.delete(key);
  ttsCache.set(key, hit);
  return hit;
}

function setCachedAudio(key: string, value: CachedAudio): void {
  if (ttsCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey) ttsCache.delete(oldestKey);
  }
  ttsCache.set(key, value);
}

function getCachedAnalysis(key: string): Record<string, unknown> | undefined {
  const hit = wordAnalysisCache.get(key);
  if (!hit) return undefined;
  wordAnalysisCache.delete(key);
  wordAnalysisCache.set(key, hit);
  return hit;
}

function setCachedAnalysis(key: string, value: Record<string, unknown>): void {
  if (wordAnalysisCache.size >= MAX_ANALYSIS_CACHE) {
    const oldestKey = wordAnalysisCache.keys().next().value;
    if (oldestKey) wordAnalysisCache.delete(oldestKey);
  }
  wordAnalysisCache.set(key, value);
}

const STYLE_PROMPTS: Record<string, string> = {
  passage:
    "Read the following Classical Arabic textbook lines clearly at a gentle, natural teacher's pace, pronouncing every harakat accurately. Leave a distinct ~1.5-second pause between each blank-line-separated block, and a natural ~0.8-second pause at '—' or '|'.",
  word:
    "Read the following Classical Arabic textbook vocabulary clearly at a gentle, natural teacher's pace, pronouncing every harakat accurately. Leave a natural ~0.8-second pause at '—' or '|'.",
  poem:
    "Read the following Classical Arabic educational poem clearly and gently at a natural teacher's pace, pronouncing every harakat accurately with natural pauses between hemistichs.",
  proverb:
    "Read the following Classical Arabic proverb clearly at a gentle, dignified teacher's pace, pronouncing every harakat accurately.",
};

const VALID_MODES = new Set<TtsMode>(["passage", "word", "poem", "proverb"]);

function resolveStaticAudioFile(mode: TtsMode, text: string): string | null {
  const modesToCheck: TtsMode[] = [
    mode,
    ...(["word", "passage", "poem", "proverb"] as const).filter((m) => m !== mode),
  ];

  for (const m of modesToCheck) {
    const key = getAudioCacheKey(m, text);
    const candidate = path.join(STATIC_AUDIO_DIR, `${key}.mp3`);
    if (fs.existsSync(candidate)) {
      return candidate;
    }
    const fallback = path.resolve(__dirname, "public/assets/audio", `${key}.mp3`);
    if (fs.existsSync(fallback)) {
      return fallback;
    }
  }
  return null;
}

async function synthesizeArabicAudio(
  text: string,
  mode: string
): Promise<CachedAudio> {
  const style = STYLE_PROMPTS[mode] || STYLE_PROMPTS.passage;
  const modelsToTry = ["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts"] as const;

  let lastError: unknown;
  for (const model of modelsToTry) {
    try {
      const interaction = await getAudioAi().interactions.create({
        model,
        input: [
          {
            type: "text",
            text,
            annotations: [
              {
                type: "speech_metadata",
                style,
              },
            ],
          },
        ],
        response_format: { type: "audio" },
        generation_config: {
          speech_config: [
            {
              language: "ar-XA",
              voice: "Sadaltager",
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (audio?.data) {
        return {
          audioBase64: audio.data,
          mimeType: audio.mime_type || "audio/wav",
        };
      }
      throw new Error("Audio response did not contain audio data.");
    } catch (err) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      if (status && status >= 400 && status < 500 && status !== 429) {
        throw err;
      }
    }
  }
  throw lastError;
}

async function analyzeArabicWord(
  word: string,
  contextSentence: string
): Promise<Record<string, unknown>> {
  const prompt = contextSentence
    ? `Analisis perkataan Arab berikut untuk murid Tahun 1 sekolah agama (Yayasan Islam Kelantan):\nPerkataan: "${word}"\nAyat konteks: "${contextSentence}"\nBerikan 5 bahagian analisis lengkap (1- Sinonim, 2- Antonim, 3- Is a / Part of, 4- Sorof, 5- I'rab) dengan harakat penuh untuk semua teks Arab, dan penerangan mudah difahami dalam Bahasa Melayu.`
    : `Analisis perkataan Arab berikut untuk murid Tahun 1 sekolah agama (Yayasan Islam Kelantan):\nPerkataan: "${word}"\nBerikan 5 bahagian analisis lengkap (1- Sinonim, 2- Antonim, 3- Is a / Part of, 4- Sorof, 5- I'rab) dengan harakat penuh untuk semua teks Arab, dan penerangan mudah difahami dalam Bahasa Melayu.`;

  const modelsToTry = ["gemini-3.5-flash-lite", "gemini-4-hydrogen"] as const;
  let lastError: unknown;

  for (const model of modelsToTry) {
    try {
      const interaction = await getAi().interactions.create({
        model,
        system_instruction:
          "Anda ialah guru Bahasa Arab (Nahu, Saraf, dan Leksikologi) sekolah agama di Malaysia yang pakar menjelaskan kosa kata Bahasa Arab Tahun 1 kepada pelajar dengan jelas dalam Bahasa Melayu dan Bahasa Arab berbaris penuh (harakat). Jawab dalam format JSON yang tepat.",
        input: prompt,
        generation_config: {
          thinking_level: "low",
        },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              vocalizedAr: { type: "string" },
              transliteration: { type: "string" },
              meaningBm: { type: "string" },
              contextMeaningBm: { type: "string" },
              synonyms: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    ar: { type: "string" },
                    bm: { type: "string" },
                  },
                  required: ["ar", "bm"],
                },
              },
              synonymsNoteBm: { type: "string" },
              antonyms: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    ar: { type: "string" },
                    bm: { type: "string" },
                  },
                  required: ["ar", "bm"],
                },
              },
              antonymsNoteBm: { type: "string" },
              isAPartOf: {
                type: "object",
                properties: {
                  isAAr: { type: "string" },
                  isABm: { type: "string" },
                  partOfAr: { type: "string" },
                  partOfBm: { type: "string" },
                },
                required: ["isAAr", "isABm", "partOfAr", "partOfBm"],
              },
              sorof: {
                type: "object",
                properties: {
                  rootAr: { type: "string" },
                  patternAr: { type: "string" },
                  formLabelAr: { type: "string" },
                  formLabelBm: { type: "string" },
                  tasrifAr: { type: "string" },
                  noteBm: { type: "string" },
                },
                required: [
                  "rootAr",
                  "patternAr",
                  "formLabelAr",
                  "formLabelBm",
                  "tasrifAr",
                  "noteBm",
                ],
              },
              irab: {
                type: "object",
                properties: {
                  positionAr: { type: "string" },
                  signAr: { type: "string" },
                  irabAr: { type: "string" },
                  irabBm: { type: "string" },
                },
                required: ["positionAr", "signAr", "irabAr", "irabBm"],
              },
              exampleSentenceAr: { type: "string" },
              exampleSentenceBm: { type: "string" },
            },
            required: [
              "vocalizedAr",
              "transliteration",
              "meaningBm",
              "contextMeaningBm",
              "synonyms",
              "synonymsNoteBm",
              "antonyms",
              "antonymsNoteBm",
              "isAPartOf",
              "sorof",
              "irab",
              "exampleSentenceAr",
              "exampleSentenceBm",
            ],
          },
        },
        store: false,
      });

      const jsonStr = interaction.output_text?.trim();
      if (!jsonStr) {
        throw new Error("Respons analisis kata kosong daripada pelayan AI.");
      }
      return JSON.parse(jsonStr) as Record<string, unknown>;
    } catch (err) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      if (status && status >= 400 && status < 500 && status !== 429) {
        throw err;
      }
      console.warn(`[Analyze Word] Model ${model} transient failure, trying fallback...`, status);
    }
  }

  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  // Serve pre-downloaded static speaker MP3s with long-lived immutable caching
  const audioServeDir = fs.existsSync(STATIC_AUDIO_DIR)
    ? STATIC_AUDIO_DIR
    : path.resolve(__dirname, "public/assets/audio");

  app.use(
    "/assets/audio",
    express.static(audioServeDir, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith(".mp3")) {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        } else if (filePath.endsWith("manifest.json")) {
          res.setHeader("Cache-Control", "public, max-age=60");
        }
      },
    })
  );

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post("/api/tts", async (req: Request, res: Response) => {
    try {
      const rawText = typeof req.body?.text === "string" ? req.body.text.trim() : "";
      const requestedMode = typeof req.body?.mode === "string" ? req.body.mode : "passage";
      const mode: TtsMode = VALID_MODES.has(requestedMode as TtsMode)
        ? (requestedMode as TtsMode)
        : "passage";

      if (!rawText) {
        res.status(400).json({ error: "Teks Arab diperlukan untuk bacaan audio." });
        return;
      }
      if (rawText.length > 2200) {
        res.status(400).json({ error: "Teks terlalu panjang untuk sekali bacaan." });
        return;
      }

      // Fast path 1: pre-downloaded static MP3 on disk
      const staticFile = resolveStaticAudioFile(mode, rawText);
      if (staticFile) {
        const mp3Buf = fs.readFileSync(staticFile);
        res.json({
          audioBase64: mp3Buf.toString("base64"),
          mimeType: "audio/mpeg",
        });
        return;
      }

      // Fast path 2: in-memory LRU cache
      const cacheKey = `${mode}:${rawText}`;
      const cached = getCachedAudio(cacheKey);
      if (cached) {
        res.json(cached);
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error:
            "Perkhidmatan suara AI memerlukan kunci API Gemini dikonfigurasi pada pelayan.",
        });
        return;
      }

      const result = await synthesizeArabicAudio(rawText, mode);
      setCachedAudio(cacheKey, result);
      res.json(result);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal menjana audio bacaan.";
      const status = (err as { status?: number })?.status || 500;
      console.error("[TTS Error]", err);
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error:
          status === 429
            ? "Had bacaan suara sementara tercapai. Sila cuba sebentar lagi."
            : "Audio AI tidak dapat dimainkan buat sementara waktu. Sila cuba lagi.",
        details: message,
      });
    }
  });

  app.post("/api/analyze-word", async (req: Request, res: Response) => {
    try {
      const word = typeof req.body?.word === "string" ? req.body.word.trim() : "";
      const contextSentence =
        typeof req.body?.contextSentence === "string"
          ? req.body.contextSentence.trim().slice(0, 400)
          : "";

      if (!word || word.length > 100) {
        res.status(400).json({
          error: "Sila masukkan satu perkataan Arab yang sah untuk dianalisis.",
        });
        return;
      }

      const cacheKey = `${word}|${contextSentence.slice(0, 80)}`;
      const cached = getCachedAnalysis(cacheKey);
      if (cached) {
        res.json(cached);
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: "Analisis AI memerlukan kunci API Gemini dikonfigurasi pada pelayan.",
        });
        return;
      }

      const analysis = await analyzeArabicWord(word, contextSentence);
      setCachedAnalysis(cacheKey, analysis);
      res.json(analysis);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal menganalisis perkataan Arab.";
      const status = (err as { status?: number })?.status || 500;
      console.error("[Analyze Word Error]", err);
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error:
          status === 429
            ? "Had analisis AI sementara tercapai. Sila cuba sebentar lagi."
            : "Tidak dapat memuatkan analisis Nahu & Saraf buat sementara waktu.",
        details: message,
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*splat}", (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build output not found.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`At-Taysir fi al-Nahwi server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
