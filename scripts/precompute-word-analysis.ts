import "dotenv/config";
import fs from "fs";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import { LESSONS } from "../src/data";
import { stripHighlightMarkers } from "../src/utils/nahuScoring";
import {
  cleanArabicToken,
  normalizeArabicKey,
  tokenizeArabicSentence,
  type AiWordAnalysis,
} from "../src/utils/arabicMorphology";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const OUT_PATH = path.resolve(
  process.cwd(),
  "src/data/precomputedWordAnalysis.json"
);

const OUT_MEANINGS_PATH = path.resolve(
  process.cwd(),
  "src/data/precomputedWordMeanings.json"
);

const DATASET_VERSION = 2;

interface WordTask {
  key: string;
  word: string;
  context: string;
}

interface PrecomputedDataset {
  version: number;
  model: string;
  generatedAt: string;
  byContext: Record<string, AiWordAnalysis>;
  byWord: Record<string, string>;
  byNormalized: Record<string, string>;
}

const APP_UI_ARABIC_PHRASES = [
  "المؤسسة الإسلامية بكلنتان",
  "التَّيْسِيرُ فِي النَّحْوِ",
  "( لِلسَّنَةِ الْأُولَى )",
  "ابدأ",
  "القَسْمُ الأَوَّلُ",
  "القَسْمُ الثَّانِي",
  "فِهْرِسُ الدُّرُوسِ",
  "الأَمْثِلَةُ",
  "القَاعِدَةُ",
  "القَوَاعِدُ النَّحْوِيَّةُ",
  "الْخُلَاصَةُ",
  "تَمْرِينَاتٌ",
  "تَحْلِيلُ الكَلِمَاتِ",
  "تَحْلِيلُ الحُرُوفِ",
  "المُرَادِفُ",
  "المُضَادُّ",
  "النَّوْعُ وَالجُزْءُ",
  "الصَّرْفُ",
  "الجذر",
  "الوزن",
  "الإِعْرَابُ",
  "المَوْقِعُ",
  "العَلَامَةُ",
  "أَرْكَانُ الإِعْرَابِ",
  // Core Nahu sample words from ArabicWordAnalyzer
  "الِاسْمُ",
  "الْفِعْلُ",
  "الْحَرْفُ",
  "مُجْتَهِدٌ",
  "الطَّالِبَانِ",
  "الْمُعَلِّمُونَ",
  "الْمَجَلَّاتِ",
  "الْمَسْجِدِ",
  "صَبَاحًا",
  "مُبْتَدَأٌ",
  "خَبَرٌ",
  "فَاعِلٌ",
  "مَفْعُولٌ بِهِ",
  "مَرْفُوعٌ",
  "مَنْصُوبٌ",
  "مَجْرُورٌ",
];

function collectAllBookWordTasks(): WordTask[] {
  const seen = new Map<string, WordTask>();

  const addSentence = (text: string | undefined, ctx?: string) => {
    if (!text) return;
    const stripped = stripHighlightMarkers(text);
    const context = stripHighlightMarkers(ctx ?? stripped).trim();
    for (const tok of tokenizeArabicSentence(stripped)) {
      if (!tok.isArabicWord) continue;
      const word = cleanArabicToken(tok.cleanWord);
      if (!word) continue;
      const baseLetters = word.replace(/[\u064B-\u065F\u0670ـ]/g, "");
      if (baseLetters.length < 2) continue;
      const key = `${word}|${context.slice(0, 80)}`;
      if (!seen.has(key)) {
        seen.set(key, { key, word, context });
      }
    }
  };

  for (const lesson of LESSONS) {
    addSentence(lesson.titleAr, lesson.titleAr);
    if (lesson.focusFormulaAr) {
      addSentence(lesson.focusFormulaAr, lesson.focusFormulaAr);
    }

    for (const ex of lesson.examples) {
      addSentence(ex.ar, ex.ar);
    }

    for (const rule of lesson.rules) {
      addSentence(rule.titleAr, rule.definitionAr);
      addSentence(rule.definitionAr, rule.definitionAr);
      if (rule.patternAr) addSentence(rule.patternAr, rule.patternAr);
      for (const chip of rule.examplesAr) {
        addSentence(chip, chip);
      }
    }

    if (lesson.comparisonTable) {
      for (const row of lesson.comparisonTable.rows) {
        const ctx = `${row.rightAr} — ${row.leftAr}`;
        addSentence(row.rightAr, ctx);
        addSentence(row.leftAr, ctx);
      }
    }

    addSentence(lesson.summaryRootAr, lesson.summaryRootAr);
    for (const branch of lesson.summaryBranches) {
      addSentence(branch.labelAr, branch.labelAr);
      const cleanEx = stripHighlightMarkers(branch.exampleAr);
      addSentence(cleanEx, cleanEx);
    }

    for (const term of lesson.terms) {
      addSentence(term.termAr, term.exampleAr ?? term.termAr);
      if (term.exampleAr) {
        addSentence(term.exampleAr, term.exampleAr);
      }
    }

    for (const ex of lesson.exercises) {
      addSentence(ex.titleAr, ex.titleAr);
      if ("exampleAr" in ex && ex.exampleAr) {
        addSentence(ex.exampleAr, ex.exampleAr);
      }
      if (ex.type === "table_extract") {
        for (const row of ex.rows) {
          addSentence(row.sentenceAr, row.sentenceAr);
        }
        for (const col of ex.columns) {
          addSentence(col.labelAr, col.labelAr);
        }
      } else if (ex.type === "transform_sentence") {
        for (const item of ex.items) {
          addSentence(item.promptAr, item.promptAr);
          addSentence(item.answerAr, item.answerAr);
          if (item.secondaryAnswerAr) {
            addSentence(item.secondaryAnswerAr, item.answerAr);
          }
        }
      } else if (ex.type === "match_pairs") {
        for (const item of ex.items) {
          const ctx = `${item.rightAr} — ${item.leftAr}`;
          addSentence(item.rightAr, ctx);
          addSentence(item.leftAr, ctx);
        }
      } else if (ex.type === "reorder_sentence") {
        for (const item of ex.items) {
          const full = item.correctOrder.join(" ");
          addSentence(full, full);
          for (const t of item.tokens) addSentence(t, full);
        }
      } else if (ex.type === "fill_blank") {
        if (ex.wordBank) {
          for (const w of ex.wordBank) addSentence(w, w);
        }
        for (const item of ex.items) {
          const full = `${item.beforeAr} ${item.answerAr} ${item.afterAr}`.trim();
          addSentence(item.beforeAr, full);
          addSentence(item.afterAr, full);
          addSentence(item.answerAr, full);
          for (const opt of item.options) addSentence(opt, full);
        }
      } else if (ex.type === "compose_sentence") {
        for (const item of ex.items) {
          addSentence(item.promptWord, item.promptWord);
          addSentence(item.sampleSentenceAr, item.sampleSentenceAr);
          for (const ch of item.starterChips) addSentence(ch, item.sampleSentenceAr);
        }
      }
    }
  }

  for (const phrase of APP_UI_ARABIC_PHRASES) {
    addSentence(phrase, phrase);
  }

  return Array.from(seen.values());
}

const CROSS_REF_ARTIFACT_RE =
  /\b(idx|indeks)\s*\d+|sama seperti\s*(idx|indeks|item)\b|lihat\s*(idx|indeks)\b/i;

function isCleanAnalysis(item: AiWordAnalysis | undefined): boolean {
  if (!item) return false;
  if (!item.meaningBm?.trim() || !item.vocalizedAr?.trim()) return false;
  const stringsToCheck = [
    item.meaningBm,
    item.contextMeaningBm,
    item.synonymsNoteBm,
    item.antonymsNoteBm,
    item.isAPartOf?.isABm,
    item.isAPartOf?.partOfBm,
    item.sorof?.noteBm,
    item.sorof?.formLabelBm,
    item.irab?.irabBm,
    item.exampleSentenceBm,
  ];
  return !stringsToCheck.some((s) => typeof s === "string" && CROSS_REF_ARTIFACT_RE.test(s));
}

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          idx: { type: "integer" },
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
          "idx",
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
  },
  required: ["items"],
};

async function analyzeBatch(
  batch: WordTask[],
  model: string
): Promise<Record<string, AiWordAnalysis>> {
  const payload = batch.map((b, idx) => ({
    idx,
    word: b.word,
    contextSentence: b.context,
  }));

  const prompt = `Analisis setiap perkataan Arab dalam senarai JSON di bawah untuk buku teks Nahu (Tatabahasa Arab) Tingkatan 1 Yayasan Islam Kelantan (التَّيْسِيرُ فِي النَّحْوِ).
Untuk SETIAP item (idx 0 hingga ${batch.length - 1}), kembalikan objek dengan "idx" yang sepadan serta 5 komponen analisis lengkap dengan harakat penuh untuk semua teks Arab dan penerangan Bahasa Melayu yang ringkas, tepat, dan mesra pelajar:
ATURAN PENTING:
- Setiap item MESTI berdiri sendiri dan lengkap sepenuhnya.
- DILARANG KERAS menulis rujukan silang seperti "Sama seperti idx ...", "Lihat idx ...", atau menyebut nombor indeks di mana-mana medan teks.

Komponen:
1. synonyms (Sinonim / المُرَادِفُ): 1-3 kata seerti Arab berbaris + maksud BM; jika kata nama khas/kata tugas/istilah nahu tanpa sinonim langsung, kosongkan [] dan terangkan sebabnya terus dalam synonymsNoteBm.
2. antonyms (Antonim / المُضَادُّ): 1-2 kata berlawanan Arab berbaris + maksud BM jika wujud; jika tiada lawan kata, kosongkan [] dan nyatakan terus dalam antonymsNoteBm.
3. isAPartOf (Is a / Part of):
   - isAAr & isABm: kategori/jenis kata Nahu itu ("... ialah sejenis Isim / Fi'il / Harf ...").
   - partOfAr & partOfBm: kedudukan/kelompoknya dalam binaan ayat Nahu ("Sebahagian daripada Jumlah Ismiyyah / Jumlah Fi'liyyah / ...").
4. sorof (الصَّرْفُ - Morfologi):
   - rootAr (kata akar 3 huruf dipisahkan ruang seperti "ع ل م", atau "-" bagi kata tugas/ganti nama),
   - patternAr (wazan seperti "فَاعِلٌ" / "يَفْعَلُ", atau "-"),
   - formLabelAr & formLabelBm (contoh: "اسْمٌ مُفْرَدٌ / فِعْلٌ مُضَارِعٌ / حَرْفُ جَرٍّ" dan "Isim Mufrad / Fi'il Mudhari' / Harf Jar"),
   - tasrifAr (mufrad/muthanna/jamak atau madhi/mudhari'/amr dalam Arab berbaris, atau "-" bagi harf mabni),
   - noteBm (penerangan saraf ringkas dalam BM).
5. irab (الإِعْرَابُ - Kedudukan tatabahasa dalam ayat konteks):
   - positionAr (contoh: "مُبْتَدَأٌ مَرْفُوعٌ", "فَاعِلٌ مَرْفُوعٌ", "اسْمٌ مَجْرُورٌ", "خَبَرٌ مَرْفُوعٌ", "مَفْعُولٌ بِهِ مَنْصُوبٌ", "فِعْلٌ مَاضٍ مَبْنِيٌّ"),
   - signAr (tanda i'rab seperti "الضَّمَّةُ الظَّاهِرَةُ" / "الأَلِفُ" / "الوَاوُ" / "اليَاءُ" / "الفَتْحَةُ" / "الكَسْرَةُ"),
   - irabAr (ayat i'rab penuh dalam Bahasa Arab berbaris mengikut ayat konteks),
   - irabBm (penerangan mudah dalam Bahasa Melayu mengapa ia berhukum marfu'/mansub/majrur/mabni dan tanda i'rabnya).

Senarai item (${payload.length}):
${JSON.stringify(payload)}`;

  const interaction = await ai.interactions.create({
    model,
    system_instruction:
      "Anda ialah pakar Nahu, Saraf, dan Leksikologi Bahasa Arab sekolah agama Malaysia (kurikulum YIK). Sentiasa berikan baris (harakat) penuh yang tepat untuk setiap teks Arab, lengkapkan semua idx 0..N-1 secara bebas tanpa sebarang rujukan 'idx'.",
    input: prompt,
    generation_config: {
      thinking_level: "low",
    },
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: RESPONSE_SCHEMA,
    },
    store: false,
  });

  const text = interaction.output_text?.trim();
  if (!text) throw new Error("Empty Gemini output");
  const parsed = JSON.parse(text) as {
    items: Array<AiWordAnalysis & { idx: number }>;
  };

  const out: Record<string, AiWordAnalysis> = {};
  for (const item of parsed.items ?? []) {
    const { idx, ...rest } = item;
    const target = batch[idx];
    if (target && isCleanAnalysis(rest)) {
      out[target.key] = rest;
    }
  }
  return out;
}

async function analyzeBatchWithRetry(
  batch: WordTask[],
  model: string
): Promise<Record<string, AiWordAnalysis>> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await analyzeBatch(batch, model);
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isRateLimit = msg.includes("429") || msg.toLowerCase().includes("rate");
      const waitMs = isRateLimit ? 6000 * (attempt + 1) : 2000 * (attempt + 1);
      console.warn(
        `Batch retry ${attempt + 1}/5 (${model}) failed (${isRateLimit ? "429 backoff" : "error"}): ${msg.slice(0, 140)}`
      );
      await new Promise((r) => setTimeout(r, waitMs));
    }
  }
  throw lastErr;
}

interface CompactWordMeaning {
  v: string;
  m: string;
  c?: string;
  t?: string;
}

interface CompactMeaningsDataset {
  byContext: Record<string, CompactWordMeaning>;
  byWord: Record<string, string>;
  byNormalized: Record<string, string>;
}

function rebuildIndices(
  tasks: WordTask[],
  byContext: Record<string, AiWordAnalysis>
): PrecomputedDataset {
  const byWord: Record<string, string> = {};
  const byNormalized: Record<string, string> = {};
  for (const t of tasks) {
    if (!byContext[t.key]) continue;
    if (!byWord[t.word]) byWord[t.word] = t.key;
    const norm = normalizeArabicKey(t.word);
    if (norm && !byNormalized[norm]) byNormalized[norm] = t.key;
  }
  for (const key of Object.keys(byContext)) {
    const word = key.split("|")[0];
    if (!word) continue;
    if (!byWord[word]) byWord[word] = key;
    const norm = normalizeArabicKey(word);
    if (norm && !byNormalized[norm]) byNormalized[norm] = key;
  }
  return {
    version: DATASET_VERSION,
    model: MODEL_ARG,
    generatedAt: new Date().toISOString(),
    byContext,
    byWord,
    byNormalized,
  };
}

function buildCompactMeanings(dataset: PrecomputedDataset): CompactMeaningsDataset {
  const byContext: Record<string, CompactWordMeaning> = {};
  for (const [key, item] of Object.entries(dataset.byContext)) {
    const entry: CompactWordMeaning = {
      v: item.vocalizedAr || key.split("|")[0],
      m: item.meaningBm,
    };
    if (
      item.contextMeaningBm &&
      item.contextMeaningBm.trim() !== item.meaningBm.trim()
    ) {
      entry.c = item.contextMeaningBm;
    }
    if (item.transliteration) {
      entry.t = item.transliteration;
    }
    byContext[key] = entry;
  }
  return {
    byContext,
    byWord: dataset.byWord,
    byNormalized: dataset.byNormalized,
  };
}

function writeDatasets(
  tasks: WordTask[],
  byContext: Record<string, AiWordAnalysis>
): PrecomputedDataset {
  const finalData = rebuildIndices(tasks, byContext);
  fs.writeFileSync(OUT_PATH, JSON.stringify(finalData, null, 0), "utf8");
  const compact = buildCompactMeanings(finalData);
  fs.writeFileSync(OUT_MEANINGS_PATH, JSON.stringify(compact, null, 0), "utf8");
  return finalData;
}

const MODEL_ARG = process.argv.includes("--model")
  ? process.argv[process.argv.indexOf("--model") + 1]
  : "gemini-3.5-flash-lite";
const LIMIT_ARG = process.argv.includes("--limit")
  ? Number(process.argv[process.argv.indexOf("--limit") + 1])
  : 0;
const FORCE_FRESH = process.argv.includes("--fresh");
const BATCH_SIZE = 45;
const CONCURRENCY = 2;

async function main() {
  const tasks = collectAllBookWordTasks();
  const validTaskKeys = new Set(tasks.map((t) => t.key));
  let byContext: Record<string, AiWordAnalysis> = {};

  if (!FORCE_FRESH && fs.existsSync(OUT_PATH)) {
    try {
      const existing = JSON.parse(
        fs.readFileSync(OUT_PATH, "utf8")
      ) as PrecomputedDataset;
      if (existing?.version === DATASET_VERSION && existing?.byContext) {
        for (const [k, v] of Object.entries(existing.byContext)) {
          if (validTaskKeys.has(k) && isCleanAnalysis(v)) {
            byContext[k] = v;
          }
        }
      }
    } catch {
      byContext = {};
    }
  }

  let pending = tasks.filter((t) => !byContext[t.key]);
  if (LIMIT_ARG > 0) {
    pending = pending.slice(0, LIMIT_ARG);
  }

  console.log(
    `Total Nahu word-context tasks: ${tasks.length} | Clean cached (v${DATASET_VERSION}): ${Object.keys(byContext).length} | Pending: ${pending.length}`
  );

  if (pending.length === 0) {
    writeDatasets(tasks, byContext);
    console.log("All Nahu words already precomputed! Updated compact meanings index.");
    return;
  }

  const batches: WordTask[][] = [];
  for (let i = 0; i < pending.length; i += BATCH_SIZE) {
    batches.push(pending.slice(i, i + BATCH_SIZE));
  }

  let nextBatchIdx = 0;
  let completedBatches = 0;

  async function worker() {
    while (true) {
      const myIdx = nextBatchIdx++;
      if (myIdx >= batches.length) return;
      const batch = batches[myIdx];
      const result = await analyzeBatchWithRetry(batch, MODEL_ARG);
      Object.assign(byContext, result);

      const missed = batch.filter((b) => !byContext[b.key]);
      if (missed.length > 0) {
        console.warn(
          `Recovering ${missed.length} missed/dirty items in batch ${myIdx + 1}...`
        );
        const rec = await analyzeBatchWithRetry(missed, MODEL_ARG);
        Object.assign(byContext, rec);
      }

      completedBatches++;
      if (completedBatches % 2 === 0 || completedBatches === batches.length) {
        writeDatasets(tasks, byContext);
        console.log(
          `Progress: ${completedBatches}/${batches.length} batches (${Object.keys(byContext).length}/${tasks.length} entries)`
        );
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  const finalData = writeDatasets(tasks, byContext);
  console.log(
    `Done! Saved ${Object.keys(finalData.byContext).length} precomputed Nahu word analyses and meanings.`
  );
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
