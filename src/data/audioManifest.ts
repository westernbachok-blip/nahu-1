import { LESSONS } from "./index";
import { stripHighlightMarkers } from "../utils/nahuScoring";

export type TtsMode = "passage" | "word" | "poem" | "proverb";

export interface AudioClipEntry {
  key: string;
  mode: TtsMode;
  text: string;
}

/**
 * Deterministic 64-bit hash (dual 32-bit FNV-1a with distinct seeds) so browser
 * and Node.js generate identical static audio filenames without crypto imports.
 */
export function getAudioCacheKey(mode: TtsMode, text: string): string {
  const normalized = `${mode}:${text.trim()}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + ((i + 1) & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const hex1 = (h1 >>> 0).toString(16).padStart(8, "0");
  const hex2 = (h2 >>> 0).toString(16).padStart(8, "0");
  return `${mode}_${hex1}${hex2}`;
}

export function getAllAudioEntries(): AudioClipEntry[] {
  const map = new Map<string, AudioClipEntry>();

  const add = (text: string, mode: TtsMode) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const key = getAudioCacheKey(mode, trimmed);
    if (!map.has(key)) {
      map.set(key, { key, mode, text: trimmed });
    }
  };

  for (const lesson of LESSONS) {
    // 1. Lesson example sentences (individual + full group)
    add(
      lesson.examples.map((s) => s.ar).join(" "),
      "passage"
    );
    for (const ex of lesson.examples) {
      add(ex.ar, "passage");
    }

    // 2. Grammar rules definitions & example chips
    for (const rule of lesson.rules) {
      add(rule.definitionAr, "passage");
      for (const chip of rule.examplesAr) {
        add(chip, "word");
      }
    }

    // 3. Optional comparison table rows
    if (lesson.comparisonTable) {
      for (const row of lesson.comparisonTable.rows) {
        add(`${row.rightAr}، ${row.leftAr}`, "passage");
      }
    }

    // 4. Mind map branch examples & grammar terms
    for (const branch of lesson.summaryBranches) {
      add(stripHighlightMarkers(branch.exampleAr), "passage");
    }
    for (const term of lesson.terms) {
      add(term.termAr, "word");
    }

    // 5. All interactive Nahu exercise audio triggers
    for (const ex of lesson.exercises) {
      switch (ex.type) {
        case "table_extract":
          for (const row of ex.rows) {
            add(row.sentenceAr, "passage");
          }
          break;
        case "transform_sentence":
          for (const item of ex.items) {
            add(item.promptAr, "passage");
            add(item.answerAr, "passage");
            if (item.secondaryAnswerAr) {
              add(item.secondaryAnswerAr, "word");
            }
          }
          break;
        case "match_pairs":
          for (const pair of ex.items) {
            add(`${pair.rightAr}، ${pair.leftAr}`, "word");
          }
          break;
        case "reorder_sentence":
          for (const item of ex.items) {
            add(item.correctOrder.join(" "), "passage");
          }
          break;
        case "fill_blank":
          for (const item of ex.items) {
            add(`${item.beforeAr} ${item.answerAr} ${item.afterAr}`.trim(), "passage");
          }
          break;
        case "compose_sentence":
          for (const item of ex.items) {
            add(item.sampleSentenceAr, "passage");
          }
          break;
      }
    }
  }

  return Array.from(map.values());
}
