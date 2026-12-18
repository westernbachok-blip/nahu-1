import { useState } from "react";
import { CheckCircle2, Network, Sparkles, Volume2 } from "lucide-react";
import type { LessonProgress, NahuLesson } from "../types/curriculum";
import type { TtsMode } from "../hooks/useArabicAudio";
import { extractUnderlinedSegments, stripHighlightMarkers } from "../utils/nahuScoring";
import { soundEffects } from "../utils/soundEffects";
import { ColoredTashkeelText } from "./ColoredTashkeelText";
import { ArabicHoverText } from "./WordMeaningTooltip";

interface Props {
  lesson: NahuLesson;
  lessonProgress?: LessonProgress;
  playingId: string | null;
  section?: "mindmap" | "terms" | "both";
  onPlayArabic: (id: string, text: string, mode?: TtsMode) => void;
  onInspectWord: (word: string, contextSentence?: string) => void;
  onMarkTermExplored: (lessonId: number, termId: string) => void;
  onGoToRead: () => void;
  onGoToRules?: () => void;
  onGoToMindMap?: () => void;
  onGoToTerms?: () => void;
  onGoToExercises: () => void;
}

const BRANCH_STYLES: Record<
  "emerald" | "gold" | "sky" | "purple",
  { border: string; headerBg: string; headerText: string; underlineColor: string }
> = {
  emerald: {
    border: "border-[#0D6E52]/35",
    headerBg: "bg-[#E9F4EF]",
    headerText: "text-[#09523D]",
    underlineColor: "decoration-[#0D6E52] bg-[#E9F4EF]/80 text-[#09523D]",
  },
  gold: {
    border: "border-[#C4841D]/40",
    headerBg: "bg-[#FDF5E6]",
    headerText: "text-[#8A5A0F]",
    underlineColor: "decoration-[#C4841D] bg-[#FDF5E6] text-[#8A5A0F]",
  },
  sky: {
    border: "border-[#0284C7]/35",
    headerBg: "bg-[#EBF6FC]",
    headerText: "text-[#0369A1]",
    underlineColor: "decoration-[#0284C7] bg-[#EBF6FC] text-[#0369A1]",
  },
  purple: {
    border: "border-[#7C3AED]/35",
    headerBg: "bg-[#F3E8FF]",
    headerText: "text-[#5B21B6]",
    underlineColor: "decoration-[#7C3AED] bg-[#F3E8FF] text-[#5B21B6]",
  },
};

export function NahuMindMapStage({
  lesson,
  lessonProgress,
  playingId,
  section = "both",
  onPlayArabic,
  onInspectWord,
  onMarkTermExplored,
  onGoToRead,
  onGoToRules,
  onGoToMindMap,
  onGoToTerms,
  onGoToExercises,
}: Props) {
  const [flippedTerms, setFlippedTerms] = useState<Record<string, boolean>>({});

  const showMindMap = section === "both" || section === "mindmap";
  const showTerms = section === "both" || section === "terms";

  const toggleTerm = (termId: string, termAr: string) => {
    soundEffects.tap();
    setFlippedTerms((prev) => ({ ...prev, [termId]: !prev[termId] }));
    onMarkTermExplored(lesson.id, termId);
    onPlayArabic(`term-${termId}`, termAr, "word");
  };

  return (
    <div className="space-y-6">
      {/* 1. Interactive Mind Map Diagram (الخلاصة) */}
      {showMindMap && (
      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-5 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2E6DF]">
          <div>
            <div className="text-xs font-medium text-[#526058] flex items-center gap-1.5">
              <Network className="w-3.5 h-3.5 text-[#0D6E52]" />
              Carta Peta Minda Ringkasan Bab · Ketik setiap cabang untuk dengar contoh
            </div>
            <h2 className="text-xl font-bold text-[#1B2420] mt-1">
              Ringkasan Pelajaran (Al-Khulasah)
            </h2>
          </div>
          <span
            dir="rtl"
            className="font-arabic-display text-2xl font-bold text-[#0D6E52]"
          >
            <ArabicHoverText text="الْخُلَاصَةُ" />
          </span>
        </div>

        {/* Mind Map Tree Layout */}
        <div className="flex flex-col items-center">
          {/* Root Node */}
          <div className="px-7 py-3.5 rounded-2xl bg-[#0D6E52] text-white shadow-sm text-center">
            <div dir="rtl" className="font-arabic-display text-2xl sm:text-3xl font-bold">
              <ArabicHoverText text={lesson.summaryRootAr} plainColor />
            </div>
            <div className="text-xs font-medium text-white/90 mt-0.5">
              {lesson.summaryRootBm}
            </div>
          </div>

          {/* Stem Connector */}
          <div className="w-0.5 h-6 bg-[#0D6E52]/35" aria-hidden="true" />
          <div
            className="hidden sm:block w-3/4 h-0.5 bg-[#0D6E52]/30"
            aria-hidden="true"
          />

          {/* Branch Cards */}
          <div
            dir="rtl"
            className={`w-full grid grid-cols-1 gap-4 pt-3 ${
              lesson.summaryBranches.length === 2
                ? "sm:grid-cols-2 max-w-4xl"
                : "sm:grid-cols-3"
            }`}
          >
            {lesson.summaryBranches.map((branch) => {
              const st = BRANCH_STYLES[branch.tone ?? "emerald"];
              const branchAudioId = `branch-${branch.id}`;
              const isPlaying = playingId === branchAudioId;
              const cleanExample = stripHighlightMarkers(branch.exampleAr);
              const segments = extractUnderlinedSegments(branch.exampleAr);

              return (
                <div
                  key={branch.id}
                  className={`rounded-2xl border ${st.border} bg-[#FBFBF8] overflow-hidden flex flex-col justify-between transition-shadow hover:shadow-sm`}
                >
                  {/* Branch Header */}
                  <div
                    className={`px-4 py-3 ${st.headerBg} border-b ${st.border} flex items-center justify-between gap-2`}
                  >
                    <div className="text-right">
                      <div
                        className={`font-arabic-display text-xl font-bold ${st.headerText}`}
                      >
                        <ArabicHoverText text={branch.labelAr} plainColor />
                      </div>
                      <div dir="ltr" className="text-xs font-semibold text-[#526058]">
                        {branch.labelBm}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onPlayArabic(branchAudioId, cleanExample, "passage")
                      }
                      aria-label={`Dengar contoh ${branch.labelBm}`}
                      className={`w-8 h-8 rounded-lg bg-white border flex items-center justify-center cursor-pointer shrink-0 ${
                        isPlaying
                          ? "border-[#0284C7] text-[#0284C7]"
                          : "border-[#E2E6DF] text-[#0D6E52] hover:bg-[#E9F4EF]"
                      }`}
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Branch Underlined Example Sentence */}
                  <div className="p-4 text-center space-y-2">
                    <div className="font-arabic text-2xl font-bold text-[#1B2420] leading-[1.9]">
                      {segments.map((seg, sIdx) =>
                        seg.underlined ? (
                          <button
                            key={sIdx}
                            type="button"
                            onClick={() => {
                              soundEffects.inspectWord();
                              onInspectWord(seg.text, cleanExample);
                            }}
                            className={`inline-block mx-0.5 px-1.5 py-0.5 rounded-md underline decoration-2 underline-offset-4 cursor-pointer ${st.underlineColor}`}
                            title="Ketik untuk analisis kata & I'rab"
                          >
                            {seg.text}
                          </button>
                        ) : (
                          <span key={sIdx}>{seg.text}</span>
                        )
                      )}
                    </div>
                    {branch.exampleBm && (
                      <p dir="ltr" className="text-xs text-[#526058]">
                        {branch.exampleBm}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {section === "mindmap" && (
          <div className="pt-4 border-t border-[#E2E6DF] flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                soundEffects.tap();
                (onGoToRules ?? onGoToRead)();
              }}
              className="text-sm font-medium text-[#526058] hover:text-[#1B2420] cursor-pointer"
            >
              ← Kembali ke Kaedah
            </button>
            <button
              type="button"
              onClick={() => {
                soundEffects.tap();
                (onGoToTerms ?? onGoToExercises)();
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E9F4EF] border border-[#0D6E52]/30 text-[#09523D] text-sm font-semibold hover:bg-[#DCEEE6] transition-colors cursor-pointer"
            >
              Lihat Istilah &amp; Kosa Kata →
            </button>
          </div>
        )}
      </section>
      )}

      {/* 2. Grammar Terms & Key Vocabulary Flip Cards (المصطلحات والمفردات) */}
      {showTerms && (
      <section className="bg-white border border-[#E2E6DF] rounded-2xl p-5 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2E6DF]">
          <div>
            <div className="text-xs font-medium text-[#526058]">
              Ketik setiap kad untuk melihat contoh ayat, huraian tatabahasa dan sebutan audio
            </div>
            <h2 className="text-xl font-bold text-[#1B2420] mt-1">
              Istilah Nahu &amp; Kosa Kata Penting
            </h2>
          </div>
          <span
            dir="rtl"
            className="font-arabic-display text-2xl font-bold text-[#0D6E52]"
          >
            <ArabicHoverText text="المُصْطَلَحَاتُ وَالمُفْرَدَاتُ" />
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {lesson.terms.map((term, idx) => {
            const isFlipped = !!flippedTerms[term.id];
            const explored =
              lessonProgress?.termsExploredIds.includes(term.id) ?? false;
            const isPlaying = playingId === `term-${term.id}`;

            return (
              <article
                key={term.id}
                className={`min-h-52 rounded-2xl border flex flex-col justify-between shadow-xs transition-colors ${
                  isFlipped
                    ? "border-[#0D6E52]/50 bg-[#E9F4EF]"
                    : "border-[#E2E6DF] hover:border-[#0D6E52]/60 bg-[#FBFBF8]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleTerm(term.id, term.termAr)}
                  aria-expanded={isFlipped}
                  className="flex-1 w-full p-5 pb-3 text-left flex flex-col justify-between cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D6E52] rounded-t-2xl"
                >
                  {!isFlipped ? (
                    <>
                      <div className="flex items-center justify-between text-xs text-[#526058] w-full">
                        <span className="tabular-nums font-medium">
                          Istilah {idx + 1}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[#0D6E52]">
                          {explored && <CheckCircle2 className="w-3.5 h-3.5" />}
                          <Volume2
                            className={`w-4 h-4 ${
                              isPlaying ? "text-[#0284C7]" : ""
                            }`}
                          />
                        </span>
                      </div>

                      <div className="my-2 w-full flex flex-col items-center text-center gap-1.5">
                        <div
                          dir="rtl"
                          className="font-arabic-display text-3xl font-bold text-[#1B2420]"
                        >
                          <ColoredTashkeelText text={term.termAr} />
                        </div>
                        <div className="text-sm font-bold text-[#0D6E52]">
                          {term.meaningBm}
                        </div>
                        <div className="text-xs text-[#526058]">
                          Ketik kad untuk lihat contoh &amp; penerangan
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center justify-between text-xs text-[#09523D] w-full">
                        <span className="tabular-nums font-semibold">
                          Huraian &amp; Contoh #{idx + 1}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          {explored && <CheckCircle2 className="w-3.5 h-3.5" />}
                          <Volume2
                            className={`w-4 h-4 ${
                              isPlaying ? "text-[#0284C7]" : ""
                            }`}
                          />
                        </span>
                      </div>

                      <div className="my-2 w-full text-center space-y-2">
                        <div
                          dir="rtl"
                          className="font-arabic text-xl font-bold text-[#1B2420]"
                        >
                          <ColoredTashkeelText text={term.exampleAr} />
                        </div>
                        <div className="text-xs sm:text-sm font-medium text-[#09523D]">
                          {term.explanationBm}
                        </div>
                      </div>
                    </>
                  )}
                </button>

                <div
                  className={`px-5 py-2.5 border-t flex items-center justify-between ${
                    isFlipped ? "border-[#0D6E52]/20" : "border-[#E2E6DF]/70"
                  }`}
                >
                  <span className="text-[11px] text-[#526058]">
                    {isFlipped ? "Ketik kad untuk tutup" : "Dengar & huraian"}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEffects.inspectWord();
                      onInspectWord(term.termAr, term.exampleAr);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#8A5A0F] hover:underline cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    Analisis Huruf &amp; I&apos;rab
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <div className="pt-4 border-t border-[#E2E6DF] flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              soundEffects.tap();
              if (section === "terms" && onGoToMindMap) {
                onGoToMindMap();
              } else {
                onGoToRead();
              }
            }}
            className="text-sm font-medium text-[#526058] hover:text-[#1B2420] cursor-pointer"
          >
            {section === "terms"
              ? "← Kembali ke Peta Minda"
              : "← Kembali ke Contoh & Kaedah"}
          </button>
          <button
            type="button"
            onClick={() => {
              soundEffects.tap();
              onGoToExercises();
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E9F4EF] border border-[#0D6E52]/30 text-[#09523D] text-sm font-semibold hover:bg-[#DCEEE6] transition-colors cursor-pointer"
          >
            Mula Bengkel Latihan →
          </button>
        </div>
      </section>
      )}
    </div>
  );
}
