import {
  cleanArabicToken,
  normalizeArabicKey,
  type AiWordAnalysis,
} from "./arabicMorphology";

export interface CompactWordMeaning {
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

interface PrecomputedDataset {
  byContext: Record<string, AiWordAnalysis>;
  byWord: Record<string, string>;
  byNormalized: Record<string, string>;
}

const IDB_NAME = "nahu_precomputed_cache";
const IDB_STORE = "datasets";
const MEANINGS_CACHE_KEY = "word_meanings_v3";
const ANALYSIS_CACHE_KEY = "word_analysis_v3";

let meaningsDataset: CompactMeaningsDataset | null = null;
let meaningsPromise: Promise<CompactMeaningsDataset | null> | null = null;
const meaningsListeners = new Set<() => void>();

let analysisDataset: PrecomputedDataset | null = null;
let analysisPromise: Promise<PrecomputedDataset> | null = null;

function openCacheDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readIdb<T>(key: string): Promise<T | null> {
  const db = await openCacheDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeIdb<T>(key: string, value: T): Promise<void> {
  const db = await openCacheDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function subscribeMeaningsReady(listener: () => void): () => void {
  meaningsListeners.add(listener);
  return () => {
    meaningsListeners.delete(listener);
  };
}

export function isMeaningsDatasetReady(): boolean {
  return meaningsDataset !== null;
}

/**
 * Lazily loads the 1.1 MB meanings dictionary off the critical startup path,
 * checking IndexedDB first so repeat visits hydrate almost instantaneously.
 */
export function ensureWordMeaningsLoaded(): Promise<CompactMeaningsDataset | null> {
  if (meaningsDataset) return Promise.resolve(meaningsDataset);
  if (meaningsPromise) return meaningsPromise;

  meaningsPromise = (async () => {
    try {
      const cached = await readIdb<CompactMeaningsDataset>(MEANINGS_CACHE_KEY);
      if (cached?.byContext) {
        meaningsDataset = cached;
        for (const fn of meaningsListeners) fn();
        return cached;
      }

      const mod = await import("../data/precomputedWordMeanings.json");
      const loaded = (mod.default ?? mod) as unknown as CompactMeaningsDataset;
      meaningsDataset = loaded;
      for (const fn of meaningsListeners) fn();
      void writeIdb(MEANINGS_CACHE_KEY, loaded);
      return loaded;
    } catch {
      return null;
    }
  })();

  return meaningsPromise;
}

async function loadDataset(): Promise<PrecomputedDataset> {
  if (analysisDataset) return analysisDataset;
  if (!analysisPromise) {
    analysisPromise = (async () => {
      const cached = await readIdb<PrecomputedDataset>(ANALYSIS_CACHE_KEY);
      if (cached?.byContext) {
        analysisDataset = cached;
        return cached;
      }
      const mod = await import("../data/precomputedWordAnalysis.json");
      const loaded = (mod.default ?? mod) as unknown as PrecomputedDataset;
      analysisDataset = loaded;
      void writeIdb(ANALYSIS_CACHE_KEY, loaded);
      return loaded;
    })();
  }
  return analysisPromise;
}

function lookupInIndexedDataset<T>(
  data: {
    byContext: Record<string, T>;
    byWord: Record<string, string>;
    byNormalized: Record<string, string>;
  },
  clean: string,
  contextSentence?: string
): T | null {
  const ctx = (contextSentence ?? "").trim();

  if (ctx) {
    const exactKey = `${clean}|${ctx.slice(0, 80)}`;
    if (data.byContext[exactKey]) {
      return data.byContext[exactKey];
    }
  }

  const directCtxKey = data.byWord[clean];
  if (directCtxKey && data.byContext[directCtxKey]) {
    return data.byContext[directCtxKey];
  }

  const norm = normalizeArabicKey(clean);
  if (norm) {
    const normCtxKey = data.byNormalized[norm];
    if (normCtxKey && data.byContext[normCtxKey]) {
      return data.byContext[normCtxKey];
    }

    if (norm.startsWith("ال") && norm.length > 3) {
      const bareKey = data.byNormalized[norm.slice(2)];
      if (bareKey && data.byContext[bareKey]) {
        return data.byContext[bareKey];
      }
    }

    if (norm.length > 3 && /^[وفبلك]/.test(norm)) {
      const stripped = norm.slice(1);
      const strippedKey = data.byNormalized[stripped];
      if (strippedKey && data.byContext[strippedKey]) {
        return data.byContext[strippedKey];
      }
      if (stripped.startsWith("ال") && stripped.length > 3) {
        const bareKey = data.byNormalized[stripped.slice(2)];
        if (bareKey && data.byContext[bareKey]) {
          return data.byContext[bareKey];
        }
      }
    }
  }

  return null;
}

export function lookupPrecomputedWordMeaningSync(
  word: string,
  contextSentence?: string
): CompactWordMeaning | null {
  if (!meaningsDataset) {
    void ensureWordMeaningsLoaded();
    return null;
  }

  const clean = cleanArabicToken(word);
  if (!clean) return null;

  // Ignore single isolated letters / tatweel-only fragments
  const baseLetters = clean.replace(/[\u064B-\u065F\u0670ـ]/g, "");
  if (baseLetters.length < 2) return null;

  return lookupInIndexedDataset(meaningsDataset, clean, contextSentence);
}

export async function lookupPrecomputedWordAnalysis(
  word: string,
  contextSentence?: string
): Promise<AiWordAnalysis | null> {
  const clean = cleanArabicToken(word);
  if (!clean) return null;

  const data = await loadDataset();
  return lookupInIndexedDataset(data, clean, contextSentence);
}
