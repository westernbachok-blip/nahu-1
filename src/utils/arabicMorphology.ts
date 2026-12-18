import { LESSONS } from "../data";

export interface LetterPart {
  letter: string;
  diacritics: string;
  combined: string;
  letterNameAr: string;
  letterNameBm: string;
  harakatBm: string;
  hasShaddah: boolean;
}

export interface TextbookWordMatch {
  wordAr: string;
  meaningBm: string;
  synonymAr?: string;
  antonymAr?: string;
  sourceBm: string;
}

export interface RelatedArabicWord {
  ar: string;
  bm: string;
}

export interface IsAPartOfInfo {
  isAAr: string;
  isABm: string;
  partOfAr: string;
  partOfBm: string;
}

export interface SorofInfo {
  rootAr: string;
  patternAr: string;
  formLabelAr: string;
  formLabelBm: string;
  tasrifAr: string;
  noteBm: string;
}

export interface IrabInfo {
  positionAr: string;
  signAr: string;
  irabAr: string;
  irabBm: string;
}

export interface AiWordAnalysis {
  vocalizedAr: string;
  transliteration: string;
  meaningBm: string;
  contextMeaningBm: string;
  synonyms: RelatedArabicWord[];
  synonymsNoteBm: string;
  antonyms: RelatedArabicWord[];
  antonymsNoteBm: string;
  isAPartOf: IsAPartOfInfo;
  sorof: SorofInfo;
  irab: IrabInfo;
  exampleSentenceAr: string;
  exampleSentenceBm: string;
}

const ARABIC_DIACRITICS_RE = /[\u064B-\u065F\u0670]/;
const ARABIC_LETTER_RE = /[\u0621-\u064A\u0671]/;

const LETTER_NAMES: Record<string, [string, string]> = {
  ا: ["أَلِف", "Alif"],
  أ: ["أَلِف هَمْزَة", "Alif Hamzah"],
  إ: ["أَلِف هَمْزَة", "Alif Hamzah"],
  آ: ["أَلِف مَدّ", "Alif Mad"],
  ء: ["هَمْزَة", "Hamzah"],
  ؤ: ["وَاو هَمْزَة", "Waw Hamzah"],
  ئ: ["يَاء هَمْزَة", "Ya Hamzah"],
  ب: ["بَاء", "Ba"],
  ت: ["تَاء", "Ta"],
  ة: ["تَاء مَرْبُوطَة", "Ta Marbutah"],
  ث: ["ثَاء", "Tha"],
  ج: ["جِيم", "Jim"],
  ح: ["حَاء", "Ha"],
  خ: ["خَاء", "Kha"],
  د: ["دَال", "Dal"],
  ذ: ["ذَال", "Dzal"],
  ر: ["رَاء", "Ra"],
  ز: ["زَاي", "Zai"],
  س: ["سِين", "Sin"],
  ش: ["شِين", "Syin"],
  ص: ["صَاد", "Sad"],
  ض: ["ضَاد", "Dad"],
  ط: ["طَاء", "Ta (Tebal)"],
  ظ: ["ظَاء", "Za (Tebal)"],
  ع: ["عَيْن", "Ain"],
  غ: ["غَيْن", "Ghain"],
  ف: ["فَاء", "Fa"],
  ق: ["قَاف", "Qaf"],
  ك: ["كَاف", "Kaf"],
  ل: ["لَام", "Lam"],
  م: ["مِيم", "Mim"],
  ن: ["نُون", "Nun"],
  ه: ["هَاء", "Ha (Simpul)"],
  و: ["وَاو", "Waw"],
  ي: ["يَاء", "Ya"],
  ى: ["أَلِف مَقْصُورَة", "Alif Maqsurah"],
};

const SHAMSIYYAH_LETTERS = new Set([
  "ت",
  "ث",
  "د",
  "ذ",
  "ر",
  "ز",
  "س",
  "ش",
  "ص",
  "ض",
  "ط",
  "ظ",
  "ل",
  "ن",
]);

export function cleanArabicToken(raw: string): string {
  return raw
    .replace(/[«»""''()\[\]{}.,،؛:؟!?\-—–←→✦#…·0-9٠-٩]/g, "")
    .trim();
}

export function normalizeArabicKey(str: string): string {
  return cleanArabicToken(str)
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .trim();
}

function describeDiacritics(marks: string): { label: string; hasShaddah: boolean } {
  const parts: string[] = [];
  let hasShaddah = false;
  if (marks.includes("\u0651")) {
    hasShaddah = true;
    parts.push("Sabdu");
  }
  if (marks.includes("\u064E")) parts.push("Fathah (Atas)");
  if (marks.includes("\u0650")) parts.push("Kasrah (Bawah)");
  if (marks.includes("\u064F")) parts.push("Dammah (Depan)");
  if (marks.includes("\u0652")) parts.push("Sukun (Mati)");
  if (marks.includes("\u064B")) parts.push("Tanwin Fath");
  if (marks.includes("\u064D")) parts.push("Tanwin Kasr");
  if (marks.includes("\u064C")) parts.push("Tanwin Damm");
  if (marks.includes("\u0670")) parts.push("Alif Kecil");

  return {
    label: parts.length > 0 ? parts.join(" + ") : "Huruf Mad / Tanpa Baris",
    hasShaddah,
  };
}

export function decomposeArabicLetters(word: string): LetterPart[] {
  const cleaned = cleanArabicToken(word);
  const chars = Array.from(cleaned);
  const result: LetterPart[] = [];

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (!ARABIC_LETTER_RE.test(ch)) continue;

    let diacritics = "";
    while (i + 1 < chars.length && ARABIC_DIACRITICS_RE.test(chars[i + 1])) {
      diacritics += chars[i + 1];
      i++;
    }

    const [letterNameAr, letterNameBm] = LETTER_NAMES[ch] ?? [ch, "Huruf Arab"];
    const { label, hasShaddah } = describeDiacritics(diacritics);

    result.push({
      letter: ch,
      diacritics,
      combined: ch + diacritics,
      letterNameAr,
      letterNameBm,
      harakatBm: label,
      hasShaddah,
    });
  }

  return result;
}

export function detectAlRule(
  word: string
): { type: "syamsiyyah" | "qamariyyah"; labelBm: string; explanationBm: string } | null {
  const norm = normalizeArabicKey(word);
  if (!norm.startsWith("ال") || norm.length < 3) return null;
  const thirdChar = norm[2];
  if (SHAMSIYYAH_LETTERS.has(thirdChar)) {
    return {
      type: "syamsiyyah",
      labelBm: "Alif Lam Syamsiyyah",
      explanationBm: `Huruf '${thirdChar}' ialah huruf Syamsiyyah — huruf Lam dimasukkan (idgham) ke dalam huruf selepasnya.`,
    };
  }
  return {
    type: "qamariyyah",
    labelBm: "Alif Lam Qamariyyah",
    explanationBm: `Huruf '${thirdChar}' ialah huruf Qamariyyah — huruf Lam dibaca jelas (izhar) dengan tanda sukun.`,
  };
}

let cachedDictionary: Map<string, TextbookWordMatch[]> | null = null;

function buildTextbookDictionary(): Map<string, TextbookWordMatch[]> {
  if (cachedDictionary) return cachedDictionary;
  const map = new Map<string, TextbookWordMatch[]>();

  const add = (keyRaw: string, match: TextbookWordMatch) => {
    const key = normalizeArabicKey(keyRaw);
    if (!key) return;
    const list = map.get(key) ?? [];
    if (!list.some((x) => x.sourceBm === match.sourceBm && x.meaningBm === match.meaningBm)) {
      list.push(match);
    }
    map.set(key, list);

    // Also index without leading ال so searching either form matches
    if (key.startsWith("ال") && key.length > 3) {
      const bare = key.slice(2);
      const bareList = map.get(bare) ?? [];
      if (!bareList.some((x) => x.sourceBm === match.sourceBm && x.meaningBm === match.meaningBm)) {
        bareList.push(match);
      }
      map.set(bare, bareList);
    }
  };

  for (const lesson of LESSONS) {
    const src = `Pelajaran ${lesson.id}: ${lesson.titleBm}`;
    for (const term of lesson.terms) {
      add(term.termAr, {
        wordAr: term.termAr,
        meaningBm: `${term.meaningBm} — ${term.explanationBm}`,
        sourceBm: `${src} (Istilah Nahu)`,
      });
    }
    for (const rule of lesson.rules) {
      add(rule.titleAr, {
        wordAr: rule.titleAr,
        meaningBm: `${rule.titleBm} — ${rule.definitionBm}`,
        sourceBm: `${src} (Al-Qawaid)`,
      });
    }
    if (lesson.comparisonTable) {
      for (const row of lesson.comparisonTable.rows) {
        add(row.rightAr, {
          wordAr: row.rightAr,
          meaningBm: row.bm,
          synonymAr: row.leftAr,
          sourceBm: `${src} (${lesson.comparisonTable.titleBm})`,
        });
      }
    }
    for (const ex of lesson.exercises) {
      if (ex.type === "match_pairs") {
        for (const p of ex.items) {
          add(p.rightAr, {
            wordAr: p.rightAr,
            meaningBm: p.meaningBm,
            synonymAr: p.leftAr,
            sourceBm: `${src} (${ex.modeLabelBm})`,
          });
        }
      }
    }
  }

  cachedDictionary = map;
  return map;
}

export function lookupTextbookMatches(word: string): TextbookWordMatch[] {
  const dict = buildTextbookDictionary();
  const key = normalizeArabicKey(word);
  if (!key) return [];
  const direct = dict.get(key) ?? [];
  if (direct.length > 0) return direct;

  // Try stripping common attached single-letter prefixes (و، ف، ب، ل، ك)
  if (key.length > 3 && /^[وفبلك]/.test(key)) {
    const stripped = key.slice(1);
    const hit = dict.get(stripped);
    if (hit && hit.length > 0) return hit;
    if (stripped.startsWith("ال") && stripped.length > 3) {
      return dict.get(stripped.slice(2)) ?? [];
    }
  }
  return [];
}

/**
 * Splits an Arabic sentence into tokens preserving whitespace/punctuation so
 * every Arabic word can be rendered as an interactive clickable button.
 */
export function tokenizeArabicSentence(
  sentence: string
): Array<{ text: string; isArabicWord: boolean; cleanWord: string }> {
  const parts = sentence.split(/(\s+)/);
  return parts.map((part) => {
    const cleanWord = cleanArabicToken(part);
    const isArabicWord = cleanWord.length > 0 && ARABIC_LETTER_RE.test(cleanWord);
    return { text: part, isArabicWord, cleanWord };
  });
}
