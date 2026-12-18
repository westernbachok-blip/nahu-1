import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  BookOpen,
  GitBranch,
  Layers,
  Loader2,
  Scale,
  Search,
  Sparkles,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  cleanArabicToken,
  decomposeArabicLetters,
  detectAlRule,
  lookupTextbookMatches,
  type AiWordAnalysis,
} from "../utils/arabicMorphology";
import { soundEffects } from "../utils/soundEffects";
import { lookupPrecomputedWordAnalysis } from "../utils/precomputedWordLookup";
import { ColoredTashkeelText } from "./ColoredTashkeelText";
import { ArabicHoverText } from "./WordMeaningTooltip";
import { acquireBodyScrollLock } from "../utils/scrollLock";
import { InteractiveIrabPanel } from "./InteractiveIrabPanel";

const clientAnalysisCache = new Map<string, AiWordAnalysis>();

const SAMPLE_WORDS = [
  { ar: "الِاسْمُ", bm: "Kata Nama (Isim)" },
  { ar: "الْفِعْلُ", bm: "Kata Kerja (Fi'il)" },
  { ar: "مُجْتَهِدٌ", bm: "Rajin (Khabar)" },
  { ar: "الطَّالِبَانِ", bm: "Dua Pelajar (Muthanna)" },
  { ar: "الْمُعَلِّمُونَ", bm: "Para Guru (Jamak)" },
  { ar: "الْمَجَلَّاتِ", bm: "Majalah-majalah (Mansub)" },
  { ar: "الْمَسْجِدِ", bm: "Masjid (Isim Majrur)" },
  { ar: "صَبَاحًا", bm: "Pada pagi (Zharaf Zaman)" },
];

type AnalyzerTab =
  | "relasi"
  | "kategori"
  | "sorof"
  | "irab"
  | "irab-interaktif"
  | "huruf";

const ANALYZER_TABS: {
  id: AnalyzerTab;
  label: string;
  shortAr: string;
  icon: typeof Sparkles;
}[] = [
  { id: "relasi", label: "Sinonim & Antonim", shortAr: "المترادفات", icon: Sparkles },
  { id: "kategori", label: "Jenis & Bahagian", shortAr: "النوع والجزء", icon: GitBranch },
  { id: "sorof", label: "Sorof", shortAr: "الصَّرْفُ", icon: BookOpen },
  { id: "irab", label: "I'rab", shortAr: "الإِعْرَابُ", icon: Scale },
  {
    id: "irab-interaktif",
    label: "I'rab Interaktif",
    shortAr: "أَرْكَانُ الإِعْرَابِ",
    icon: SlidersHorizontal,
  },
  { id: "huruf", label: "Huruf & Rujukan", shortAr: "الحروف", icon: Layers },
];

interface AnalyzerProps {
  word: string | null;
  contextSentence?: string;
  onClose: () => void;
  onInspectWord: (word: string, context?: string) => void;
}

export function ArabicWordAnalyzer({
  word,
  contextSentence,
  onClose,
  onInspectWord,
}: AnalyzerProps) {
  const [queryInput, setQueryInput] = useState("");
  const [activeTab, setActiveTab] = useState<AnalyzerTab>("relasi");
  const [aiData, setAiData] = useState<AiWordAnalysis | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const prevOpenRef = useRef(false);

  const cleanedWord = useMemo(() => (word ? cleanArabicToken(word) : ""), [word]);
  const letters = useMemo(() => decomposeArabicLetters(cleanedWord), [cleanedWord]);
  const alRule = useMemo(() => detectAlRule(cleanedWord), [cleanedWord]);
  const textbookMatches = useMemo(
    () => lookupTextbookMatches(cleanedWord),
    [cleanedWord]
  );

  // Reset to default tab when popup opens freshly
  useEffect(() => {
    const isOpen = word !== null;
    if (isOpen && !prevOpenRef.current) {
      setActiveTab("relasi");
    }
    prevOpenRef.current = isOpen;
  }, [word]);

  useEffect(() => {
    if (!cleanedWord) {
      setAiData(null);
      setAiError(null);
      setLoadingAi(false);
      return;
    }

    const cacheKey = `${cleanedWord}|${(contextSentence ?? "").slice(0, 80)}`;
    const cached = clientAnalysisCache.get(cacheKey);
    if (cached) {
      setAiData(cached);
      setAiError(null);
      setLoadingAi(false);
      return;
    }

    let cancelled = false;
    setLoadingAi(true);
    setAiError(null);
    setAiData(null);

    (async () => {
      try {
        const precomputed = await lookupPrecomputedWordAnalysis(
          cleanedWord,
          contextSentence
        );
        if (cancelled) return;
        if (precomputed) {
          clientAnalysisCache.set(cacheKey, precomputed);
          setAiData(precomputed);
          setLoadingAi(false);
          return;
        }

        const res = await fetch("/api/analyze-word", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            word: cleanedWord,
            contextSentence: contextSentence ?? "",
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || "Gagal memuatkan analisis perkataan.");
        }
        const data = json as AiWordAnalysis;
        if (cancelled) return;
        clientAnalysisCache.set(cacheKey, data);
        setAiData(data);
        setLoadingAi(false);
      } catch (err) {
        if (cancelled) return;
        setAiError(
          err instanceof Error
            ? err.message
            : "Tidak dapat memuatkan analisis Nahu & Saraf buat sementara waktu."
        );
        setLoadingAi(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [cleanedWord, contextSentence]);

  useEffect(() => {
    if (word === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [word, onClose]);

  const isOpen = word !== null;

  useEffect(() => {
    if (!isOpen) return;
    return acquireBodyScrollLock();
  }, [isOpen]);

  if (word === null || typeof document === "undefined") return null;

  const handleSubmitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = cleanArabicToken(queryInput);
    if (!cleaned) return;
    soundEffects.inspectWord();
    onInspectWord(cleaned, "");
    setQueryInput("");
  };

  const renderLoadingOrError = () => {
    if (loadingAi) {
      return (
        <div className="py-10 flex flex-col items-center justify-center gap-2.5 text-sm text-[#526058] bg-white rounded-2xl border border-[#E2E6DF]">
          <Loader2 className="w-5 h-5 animate-spin text-[#0D6E52]" />
          <span>Memuatkan analisis Sinonim, Antonim, Sorof &amp; I&apos;rab...</span>
        </div>
      );
    }
    if (aiError) {
      return (
        <div className="p-4 rounded-2xl bg-[#FCEEEC] border border-[#C83E37]/30 text-xs text-[#991B1B] flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{aiError}</span>
        </div>
      );
    }
    return null;
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#14261E]/50 backdrop-blur-[5px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Analisis Perkataan Arab"
    >
      {/* iPadOS-style Centered Sheet Popup */}
      <section
        className="animate-spotlight-in w-full max-w-4xl max-h-[min(90dvh,780px)] bg-[#F5F6F2] rounded-[28px] border border-white/80 shadow-[0_28px_70px_-14px_rgba(15,35,25,0.42)] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top iPad Sheet Grabber + Toolbar */}
        <div className="shrink-0 bg-white/95 backdrop-blur-md border-b border-[#E2E6DF] px-4 sm:px-6 pt-2.5 pb-3.5 space-y-3">
          <div
            aria-hidden="true"
            className="w-10 h-1 rounded-full bg-[#CBD3CC] mx-auto"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-[#526058]">
                Makmal Bahasa Arab · Nahu, Saraf &amp; Huruf
              </div>
              <h2 className="text-base sm:text-lg font-bold text-[#1B2420] leading-tight flex flex-wrap items-center gap-2">
                <span>Analisis Kata Arab</span>
                <span dir="rtl" className="font-arabic-display text-[#0D6E52] font-bold">
                  <ArabicHoverText text="تَحْلِيلُ الكَلِمَاتِ" />
                </span>
              </h2>
            </div>

            <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end min-w-[210px]">
              <form
                onSubmit={handleSubmitSearch}
                className="flex items-center gap-1.5 flex-1 sm:w-64"
              >
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-[#526058] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    dir="auto"
                    value={queryInput}
                    onChange={(e) => setQueryInput(e.target.value)}
                    placeholder="Cari perkataan Arab..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-full bg-[#EFF1EC] border border-transparent text-xs sm:text-sm text-[#1B2420] placeholder:text-[#526058] focus:outline-none focus:bg-white focus:border-[#0D6E52]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-full bg-[#E9F4EF] border border-[#0D6E52]/30 text-[#09523D] text-xs font-semibold hover:bg-[#DCEEE6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Cari
                </button>
              </form>

              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-[#E8ECE7] hover:bg-[#DCE2DA] flex items-center justify-center text-[#1B2420] cursor-pointer shrink-0 transition-colors"
                aria-label="Tutup popup analisis"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Empty / Starter Word Picker */}
        {!cleanedWord ? (
          <div className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6">
            <div className="bg-white border border-[#E2E6DF] rounded-2xl p-6 space-y-4">
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#1B2420]">
                  Pilih atau klik mana-mana perkataan Arab
                </h3>
                <p className="text-sm text-[#526058] leading-relaxed">
                  Anda boleh mengetik terus mana-mana perkataan Arab di dalam contoh
                  ayat, kaedah Nahu, peta minda atau latihan, ataupun pilih contoh di bawah
                  untuk melihat sinonim, antonim, kategori, sorof, i&apos;rab dan
                  pecahan huruf.
                </p>
              </div>
              <div dir="rtl" className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                {SAMPLE_WORDS.map((sw) => (
                  <button
                    key={sw.ar}
                    type="button"
                    onClick={() => {
                      soundEffects.inspectWord();
                      onInspectWord(sw.ar, "");
                    }}
                    className="p-3 rounded-2xl bg-[#FBFBF8] border border-[#E2E6DF] hover:border-[#0D6E52] text-right transition-colors cursor-pointer"
                  >
                    <div className="font-arabic-display text-2xl font-bold text-[#0D6E52]">
                      <ArabicHoverText text={sw.ar} />
                    </div>
                    <div
                      dir="ltr"
                      className="text-xs text-[#526058] text-left mt-0.5"
                    >
                      {sw.bm}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Persistent Hero Word Header + iPadOS Segmented Tab Bar */}
            <div className="shrink-0 bg-white border-b border-[#E2E6DF] px-4 sm:px-6 py-3.5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  {aiData?.meaningBm ? (
                    <div>
                      <div className="text-[11px] font-medium text-[#526058]">
                        Maksud Utama
                      </div>
                      <div className="text-base sm:text-lg font-bold text-[#1B2420]">
                        {aiData.meaningBm}
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs font-medium text-[#526058]">
                      Perkataan dipilih
                    </div>
                  )}
                </div>

                <div className="text-right ml-auto">
                  <div
                    dir="rtl"
                    className="font-arabic-display text-3xl sm:text-4xl font-bold text-[#1B2420] leading-snug"
                  >
                    <ColoredTashkeelText
                      text={aiData?.vocalizedAr || cleanedWord}
                      disableHoverTooltip
                    />
                  </div>
                  {aiData?.transliteration && (
                    <div className="text-xs font-semibold text-[#526058]">
                      Sebutan: {aiData.transliteration}
                    </div>
                  )}
                </div>
              </div>

              {/* iPadOS Segmented Control */}
              <div
                role="tablist"
                aria-label="Tab analisis perkataan Arab"
                className="bg-[#E8ECE6] p-1 rounded-[15px] flex items-center gap-1 overflow-x-auto"
              >
                {ANALYZER_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        soundEffects.tap();
                        setActiveTab(tab.id);
                      }}
                      className={`flex-1 min-w-max inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[11px] text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? "bg-white text-[#0D6E52] shadow-[0_1px_4px_rgba(0,0,0,0.1)]"
                          : "text-[#526058] hover:text-[#1B2420]"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Tab Content Area */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-4">
              {/* TAB 1: SINONIM & ANTONIM */}
              {activeTab === "relasi" && (
                <>
                  {renderLoadingOrError()}
                  {aiData && !loadingAi && (
                    <div className="space-y-4">
                      <div className="p-4 rounded-2xl bg-white border border-[#E2E6DF] space-y-1">
                        <div className="text-xs font-medium text-[#526058]">
                          Maksud Bahasa Melayu &amp; Konteks
                        </div>
                        <div className="text-lg font-bold text-[#1B2420]">
                          {aiData.meaningBm}
                        </div>
                        <p className="text-sm text-[#526058] leading-relaxed">
                          {aiData.contextMeaningBm}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {/* 1. Sinonim */}
                        <div className="p-4 rounded-2xl bg-white border border-[#E2E6DF] space-y-3">
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E6DF]">
                            <span className="text-xs font-bold text-[#09523D]">
                              1. Sinonim (Kata Seerti)
                            </span>
                            <span
                              dir="rtl"
                              className="font-arabic-display text-base font-bold text-[#09523D]"
                            >
                              <ColoredTashkeelText text="المُرَادِفُ" disableHoverTooltip />
                            </span>
                          </div>
                          {aiData.synonyms.length > 0 ? (
                            <div dir="rtl" className="flex flex-wrap gap-2">
                              {aiData.synonyms.map((syn, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => {
                                    soundEffects.inspectWord();
                                    onInspectWord(syn.ar, "");
                                  }}
                                  className="px-3 py-2 rounded-xl bg-[#E9F4EF]/60 border border-[#0D6E52]/20 hover:border-[#0D6E52] text-right cursor-pointer transition-colors"
                                >
                                  <div className="font-arabic text-lg font-bold text-[#1B2420]">
                                    <ColoredTashkeelText text={syn.ar} />
                                  </div>
                                  <div
                                    dir="ltr"
                                    className="text-[11px] text-[#526058]"
                                  >
                                    {syn.bm}
                                  </div>
                                </button>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-[#526058] leading-relaxed">
                              {aiData.synonymsNoteBm || "Tiada sinonim langsung."}
                            </p>
                          )}
                        </div>

                        {/* 2. Antonim */}
                        <div className="p-4 rounded-2xl bg-white border border-[#E2E6DF] space-y-3">
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E6DF]">
                            <span className="text-xs font-bold text-[#991B1B]">
                              2. Antonim (Lawan Kata)
                            </span>
                            <span
                              dir="rtl"
                              className="font-arabic-display text-base font-bold text-[#991B1B]"
                            >
                              <ColoredTashkeelText text="المُضَادُّ" disableHoverTooltip />
                            </span>
                          </div>
                          {aiData.antonyms.length > 0 ? (
                            <div dir="rtl" className="flex flex-wrap gap-2">
                              {aiData.antonyms.map((ant, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => {
                                    soundEffects.inspectWord();
                                    onInspectWord(ant.ar, "");
                                  }}
                                  className="px-3 py-2 rounded-xl bg-[#FCEEEC]/60 border border-[#C83E37]/20 hover:border-[#C83E37] text-right cursor-pointer transition-colors"
                                >
                                  <div className="font-arabic text-lg font-bold text-[#1B2420]">
                                    <ColoredTashkeelText text={ant.ar} />
                                  </div>
                                  <div
                                    dir="ltr"
                                    className="text-[11px] text-[#526058]"
                                  >
                                    {ant.bm}
                                  </div>
                                </button>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-[#526058] leading-relaxed">
                              {aiData.antonymsNoteBm || "Tiada antonim langsung."}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* TAB 2: KATEGORI & BAHAGIAN (IS A / PART OF) + CONTOH AYAT */}
              {activeTab === "kategori" && (
                <>
                  {renderLoadingOrError()}
                  {aiData && !loadingAi && (
                    <div className="space-y-4">
                      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E2E6DF] space-y-3.5">
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E6DF]">
                          <span className="text-xs font-bold text-[#1B2420]">
                            3. Kategori &amp; Bahagian (Is a / Part of)
                          </span>
                          <span
                            dir="rtl"
                            className="font-arabic-display text-base font-bold text-[#0D6E52]"
                          >
                            <ColoredTashkeelText
                              text="النَّوْعُ وَالجُزْءُ"
                              disableHoverTooltip
                            />
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="p-3.5 rounded-xl bg-[#FBFBF8] border border-[#E2E6DF] space-y-1.5">
                            <div className="text-[11px] font-semibold text-[#0D6E52]">
                              Adalah (Is a)
                            </div>
                            <div
                              dir="rtl"
                              className="font-arabic-display text-lg font-bold text-[#1B2420] text-right"
                            >
                              <ColoredTashkeelText text={aiData.isAPartOf.isAAr} />
                            </div>
                            <div className="text-xs text-[#526058] leading-relaxed">
                              {aiData.isAPartOf.isABm}
                            </div>
                          </div>
                          <div className="p-3.5 rounded-xl bg-[#FBFBF8] border border-[#E2E6DF] space-y-1.5">
                            <div className="text-[11px] font-semibold text-[#8A5A0F]">
                              Sebahagian daripada (Part of)
                            </div>
                            <div
                              dir="rtl"
                              className="font-arabic-display text-lg font-bold text-[#1B2420] text-right"
                            >
                              <ColoredTashkeelText text={aiData.isAPartOf.partOfAr} />
                            </div>
                            <div className="text-xs text-[#526058] leading-relaxed">
                              {aiData.isAPartOf.partOfBm}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="p-4 sm:p-5 rounded-2xl bg-[#FDF5E6] border border-[#E2E6DF] space-y-2.5">
                        <div className="text-xs font-bold text-[#8A5A0F]">
                          Contoh Penggunaan Dalam Ayat
                        </div>
                        <p
                          dir="rtl"
                          className="font-arabic text-xl font-bold text-[#1B2420] text-right"
                        >
                          <ColoredTashkeelText text={aiData.exampleSentenceAr} />
                        </p>
                        <p className="text-xs text-[#526058]">
                          {aiData.exampleSentenceBm}
                        </p>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* TAB 3: SOROF */}
              {activeTab === "sorof" && (
                <>
                  {renderLoadingOrError()}
                  {aiData && !loadingAi && (
                    <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E2E6DF] space-y-4">
                      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#E2E6DF]">
                        <span className="text-xs font-bold text-[#1B2420]">
                          4. Sorof (Morfologi Kata)
                        </span>
                        <span
                          dir="rtl"
                          className="font-arabic-display text-base font-bold text-[#C4841D]"
                        >
                          <ColoredTashkeelText text="الصَّرْفُ" disableHoverTooltip />
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="p-3 rounded-xl bg-[#FBFBF8] border border-[#E2E6DF]">
                          <div className="text-[11px] text-[#526058]">
                            Kata Akar (<ArabicHoverText text="الجذر" />)
                          </div>
                          <div
                            dir="rtl"
                            className="font-arabic-display text-xl font-bold text-[#C4841D] mt-1"
                          >
                            <ColoredTashkeelText text={aiData.sorof.rootAr} />
                          </div>
                        </div>
                        <div className="p-3 rounded-xl bg-[#FBFBF8] border border-[#E2E6DF]">
                          <div className="text-[11px] text-[#526058]">
                            Wazan (<ArabicHoverText text="الوزن" />)
                          </div>
                          <div
                            dir="rtl"
                            className="font-arabic-display text-xl font-bold text-[#1B2420] mt-1"
                          >
                            <ColoredTashkeelText text={aiData.sorof.patternAr} />
                          </div>
                        </div>
                        <div className="p-3 rounded-xl bg-[#FBFBF8] border border-[#E2E6DF]">
                          <div className="text-[11px] text-[#526058]">
                            Bentuk Kata
                          </div>
                          <div
                            dir="rtl"
                            className="font-arabic-display text-base font-bold text-[#1B2420] mt-1"
                          >
                            <ColoredTashkeelText text={aiData.sorof.formLabelAr} />
                          </div>
                          <div className="text-[11px] font-medium text-[#0D6E52]">
                            {aiData.sorof.formLabelBm}
                          </div>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-[#FBFBF8] border border-[#E2E6DF] space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-[#526058]">
                            Tasrif / Pecahan Bilangan:
                          </span>
                          <span
                            dir="rtl"
                            className="font-arabic text-lg font-bold text-[#1B2420]"
                          >
                            <ColoredTashkeelText text={aiData.sorof.tasrifAr} />
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[#526058] leading-relaxed pt-2 border-t border-[#E2E6DF]/70">
                          {aiData.sorof.noteBm}
                        </p>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* TAB 4: I'RAB (ORIGINAL) */}
              {activeTab === "irab" && (
                <>
                  {renderLoadingOrError()}
                  {aiData && !loadingAi && (
                    <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#0284C7]/25 space-y-4">
                      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#E2E6DF]">
                        <span className="text-xs font-bold text-[#0369A1]">
                          5. I&apos;rab (Tatabahasa Ayat)
                        </span>
                        <span
                          dir="rtl"
                          className="font-arabic-display text-base font-bold text-[#0369A1]"
                        >
                          <ColoredTashkeelText text="الإِعْرَابُ" disableHoverTooltip />
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-3.5 rounded-xl bg-[#EBF6FC]/55 border border-[#E2E6DF]">
                          <div className="text-[11px] text-[#526058]">
                            Kedudukan (<ArabicHoverText text="المَوْقِعُ" />)
                          </div>
                          <div
                            dir="rtl"
                            className="font-arabic-display text-lg font-bold text-[#1B2420] mt-1 text-right"
                          >
                            <ColoredTashkeelText text={aiData.irab.positionAr} />
                          </div>
                        </div>
                        <div className="p-3.5 rounded-xl bg-[#EBF6FC]/55 border border-[#E2E6DF]">
                          <div className="text-[11px] text-[#526058]">
                            Tanda Baris (<ArabicHoverText text="العَلَامَةُ" />)
                          </div>
                          <div
                            dir="rtl"
                            className="font-arabic-display text-lg font-bold text-[#1B2420] mt-1 text-right"
                          >
                            <ColoredTashkeelText text={aiData.irab.signAr} />
                          </div>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-[#FBFBF8] border border-[#E2E6DF] space-y-2">
                        <div
                          dir="rtl"
                          className="font-arabic text-xl font-bold text-[#1B2420] text-right leading-relaxed"
                        >
                          <ColoredTashkeelText text={aiData.irab.irabAr} />
                        </div>
                        <p className="text-xs sm:text-sm text-[#526058] leading-relaxed pt-2 border-t border-[#E2E6DF]/70">
                          {aiData.irab.irabBm}
                        </p>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* TAB 5: I'RAB INTERAKTIF (ARKAN I'RAB) */}
              {activeTab === "irab-interaktif" && (
                <>
                  {renderLoadingOrError()}
                  {aiData && !loadingAi && (
                    <InteractiveIrabPanel
                      cleanedWord={cleanedWord}
                      contextSentence={contextSentence}
                      aiData={aiData}
                      onInspectWord={onInspectWord}
                    />
                  )}
                </>
              )}

              {/* TAB 5: HURUF, TAJWID & RUJUKAN BUKU TEKS */}
              {activeTab === "huruf" && (
                <div className="space-y-4">
                  <div className="bg-white border border-[#E2E6DF] rounded-2xl p-4 sm:p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E6DF]">
                      <h3 className="text-xs sm:text-sm font-bold text-[#1B2420] inline-flex items-center gap-2">
                        <Layers className="w-4 h-4 text-[#0D6E52]" />
                        Pecahan Huruf &amp; Baris ({letters.length} Huruf)
                      </h3>
                      <span
                        dir="rtl"
                        className="font-arabic-display text-base font-bold text-[#C4841D]"
                      >
                        <ColoredTashkeelText
                          text="تَحْلِيلُ الحُرُوفِ"
                          disableHoverTooltip
                        />
                      </span>
                    </div>

                    <div dir="rtl" className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {letters.map((part, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl bg-[#FBFBF8] border border-[#E2E6DF] text-center space-y-1"
                        >
                          <div className="font-arabic-display text-3xl font-bold text-[#1B2420]">
                            <ColoredTashkeelText
                              text={part.combined}
                              disableHoverTooltip
                            />
                          </div>
                          <div className="text-xs font-semibold text-[#0D6E52]">
                            {part.letterNameBm} ({part.letterNameAr})
                          </div>
                          <div className="text-[11px] text-[#526058] leading-snug">
                            {part.harakatBm}
                          </div>
                        </div>
                      ))}
                    </div>

                    {alRule && (
                      <div className="p-3.5 rounded-xl bg-[#FDF5E6] border border-[#E2E6DF] space-y-1">
                        <div className="text-xs font-bold text-[#8A5A0F]">
                          Hukum Tajwid / Bacaan: {alRule.labelBm}
                        </div>
                        <p className="text-xs text-[#526058] leading-relaxed">
                          {alRule.explanationBm}
                        </p>
                      </div>
                    )}
                  </div>

                  {textbookMatches.length > 0 && (
                    <div className="bg-[#E9F4EF] border border-[#0D6E52]/30 rounded-2xl p-4 sm:p-5 space-y-3">
                      <h3 className="text-xs sm:text-sm font-bold text-[#09523D] inline-flex items-center gap-2">
                        <BookOpen className="w-4 h-4" />
                        Rujukan Terus Buku Teks YIK
                      </h3>
                      <div className="space-y-2.5">
                        {textbookMatches.map((m, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-xl bg-white border border-[#0D6E52]/20 space-y-1"
                          >
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="text-sm font-semibold text-[#1B2420]">
                                {m.meaningBm}
                              </span>
                              <span
                                dir="rtl"
                                className="font-arabic-display text-xl font-bold text-[#1B2420]"
                              >
                                <ColoredTashkeelText text={m.wordAr} />
                              </span>
                            </div>
                            {m.synonymAr && (
                              <div className="text-xs text-[#526058]">
                                Sinonim:{" "}
                                <span
                                  dir="rtl"
                                  className="font-arabic text-base font-bold text-[#1B2420]"
                                >
                                  <ColoredTashkeelText text={m.synonymAr} />
                                </span>
                              </div>
                            )}
                            {m.antonymAr && (
                              <div className="text-xs text-[#526058]">
                                Lawan kata:{" "}
                                <span
                                  dir="rtl"
                                  className="font-arabic text-base font-bold text-[#1B2420]"
                                >
                                  <ColoredTashkeelText text={m.antonymAr} />
                                </span>
                              </div>
                            )}
                            <div className="text-[11px] text-[#526058]">
                              {m.sourceBm}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </section>
    </div>,
    document.body
  );
}
