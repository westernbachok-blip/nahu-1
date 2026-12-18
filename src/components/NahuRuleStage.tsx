import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, Maximize2, RotateCcw, Sparkles, Volume2, VolumeX, X } from "lucide-react";
import type { NahuLesson, NahuRule } from "../types/curriculum";
import type { TtsMode } from "../hooks/useArabicAudio";
import { acquireBodyScrollLock } from "../utils/scrollLock";
import { soundEffects } from "../utils/soundEffects";
import { ClickableArabicText } from "./ClickableArabicText";
import { ColoredTashkeelText } from "./ColoredTashkeelText";
import { RuleVisualInfographic } from "./RuleVisualInfographic";
import { ArabicHoverText } from "./WordMeaningTooltip";

interface Props {
  lesson: NahuLesson;
  playingId: string | null;
  loadingId: string | null;
  onPlayArabic: (id: string, text: string, mode?: TtsMode) => void;
  onInspectWord: (word: string, contextSentence?: string) => void;
}

const RULE_TONE_CLASSES: Record<
  "emerald" | "gold" | "sky" | "neutral",
  { badge: string; border: string; bg: string; patternBg: string }
> = {
  emerald: {
    badge: "bg-[#0D6E52] text-white",
    border: "border-[#0D6E52]/25",
    bg: "bg-[#F7FBF9]",
    patternBg: "bg-[#E9F4EF] text-[#09523D] border-[#0D6E52]/25",
  },
  gold: {
    badge: "bg-[#C4841D] text-white",
    border: "border-[#C4841D]/30",
    bg: "bg-[#FFFDF7]",
    patternBg: "bg-[#FDF5E6] text-[#8A5A0F] border-[#C4841D]/30",
  },
  sky: {
    badge: "bg-[#0284C7] text-white",
    border: "border-[#0284C7]/25",
    bg: "bg-[#F5FAFE]",
    patternBg: "bg-[#EBF6FC] text-[#0369A1] border-[#0284C7]/25",
  },
  neutral: {
    badge: "bg-[#526058] text-white",
    border: "border-[#E2E6DF]",
    bg: "bg-[#FBFBF8]",
    patternBg: "bg-[#F3F4EE] text-[#1B2420] border-[#E2E6DF]",
  },
};

export function NahuHeroBanner({ lesson }: { lesson: NahuLesson }) {
  return (
    <div className="bg-gradient-to-l from-[#E9F4EF] via-[#F4F8F2] to-[#FDF5E6] border border-[#0D6E52]/20 rounded-2xl px-5 py-4 sm:px-6 sm:py-5 text-[#1B2420] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-6">
      <div className="space-y-1 min-w-0">
        <div className="text-[11px] font-semibold text-[#09523D] uppercase tracking-wider">
          Rumus Utama Nahu · {lesson.pageRange}
        </div>
        <p className="text-xs sm:text-sm text-[#42524A] leading-snug">
          {lesson.focusFormulaBm}
        </p>
      </div>
      <div
        dir="rtl"
        className="font-arabic-display text-xl sm:text-2xl lg:text-[28px] font-bold text-[#0D6E52] leading-snug text-right shrink-0"
      >
        <ArabicHoverText text={lesson.focusFormulaAr} />
      </div>
    </div>
  );
}

export function NahuRuleStage({
  lesson,
  playingId,
  loadingId,
  onPlayArabic,
  onInspectWord,
}: Props) {
  const [enlargedRule, setEnlargedRule] = useState<NahuRule | null>(null);

  useEffect(() => {
    setEnlargedRule(null);
  }, [lesson.id]);

  useEffect(() => {
    if (!enlargedRule) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setEnlargedRule(null);
    };
    window.addEventListener("keydown", onKey);
    const release = acquireBodyScrollLock();
    return () => {
      window.removeEventListener("keydown", onKey);
      release();
    };
  }, [enlargedRule]);

  const enlargedRuleId = enlargedRule ? `rule-${enlargedRule.id}` : null;
  const isEnlargedPlaying = enlargedRuleId !== null && playingId === enlargedRuleId;
  const isEnlargedLoading = enlargedRuleId !== null && loadingId === enlargedRuleId;
  const enlargedTone = enlargedRule
    ? RULE_TONE_CLASSES[enlargedRule.tone ?? "emerald"]
    : RULE_TONE_CLASSES.emerald;

  return (
    <div className="space-y-5">
      {/* Kaedah Nahu (القواعد) Card */}
      <div className="bg-white border border-[#E2E6DF] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E6DF]">
          <div>
            <div className="text-xs font-medium text-[#526058]">
              Ketik mana-mana kad kaedah atau pembesar suara untuk paparan besar
            </div>
            <h2 className="text-lg font-bold text-[#1B2420] mt-0.5">
              Kaedah Tatabahasa (Al-Qawaid)
            </h2>
          </div>
          <span
            dir="rtl"
            className="font-arabic-display text-2xl font-bold text-[#0D6E52]"
          >
            <ArabicHoverText text="الْقَوَاعِدُ" />
          </span>
        </div>

        <div className="space-y-3.5">
          {lesson.rules.map((rule) => {
            const tone = RULE_TONE_CLASSES[rule.tone ?? "emerald"];
            const rId = `rule-${rule.id}`;
            const isPlaying = playingId === rId;
            const isLoading = loadingId === rId;

            return (
              <article
                key={rule.id}
                onClick={() => {
                  soundEffects.tap();
                  setEnlargedRule(rule);
                }}
                className={`p-4 rounded-xl border ${tone.border} ${tone.bg} space-y-3 cursor-pointer transition-shadow hover:shadow-sm`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        soundEffects.tap();
                        setEnlargedRule(rule);
                        onPlayArabic(rId, rule.definitionAr, "passage");
                      }}
                      disabled={isLoading}
                      aria-label={`Dengar dan besarkan kaedah ${rule.titleBm}`}
                      className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                        isPlaying
                          ? "bg-[#EBF6FC] border-[#0284C7]/40 text-[#0284C7]"
                          : "bg-white border-[#E2E6DF] text-[#0D6E52] hover:bg-[#E9F4EF]"
                      }`}
                    >
                      {isLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        soundEffects.tap();
                        setEnlargedRule(rule);
                      }}
                      aria-label={`Besarkan kaedah ${rule.titleBm}`}
                      className="w-8 h-8 rounded-lg bg-white border border-[#E2E6DF] flex items-center justify-center text-[#526058] hover:text-[#0D6E52] hover:bg-[#E9F4EF] shrink-0 cursor-pointer transition-colors"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#1B2420]">
                        {rule.titleBm}
                      </span>
                      <span
                        dir="rtl"
                        className="font-arabic-display text-lg font-bold text-[#0D6E52]"
                      >
                        <ArabicHoverText text={rule.titleAr} />
                      </span>
                    </div>

                    <p
                      dir="rtl"
                      className="mt-2 font-arabic text-xl text-[#1B2420] text-right leading-[1.9]"
                    >
                      <ClickableArabicText
                        text={rule.definitionAr}
                        contextSentence={rule.definitionAr}
                        onInspectWord={onInspectWord}
                      />
                    </p>
                    <p className="mt-1 text-xs sm:text-sm text-[#526058] leading-relaxed">
                      {rule.definitionBm}
                    </p>
                  </div>
                </div>

                <RuleVisualInfographic rule={rule} variant="compact" />

                {rule.examplesAr.length > 0 && (
                  <div dir="rtl" className="flex flex-wrap gap-2 pt-1">
                    {rule.examplesAr.map((exAr, idx) => {
                      const exChipId = `rule-ex-${rule.id}-${idx}`;
                      const chipPlaying = playingId === exChipId;
                      return (
                        <button
                          key={exChipId}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onPlayArabic(exChipId, exAr, "word");
                          }}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border text-base font-arabic font-bold cursor-pointer transition-colors ${
                            chipPlaying
                              ? "border-[#0284C7] bg-[#EBF6FC] text-[#0369A1]"
                              : "border-[#E2E6DF] text-[#1B2420] hover:border-[#0D6E52]"
                          }`}
                        >
                          <ColoredTashkeelText text={exAr} />
                          <Volume2 className="w-3 h-3 text-[#0D6E52]" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>

      {/* Enlarged Rule Spotlight Modal */}
      {enlargedRule &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Paparan besar kaedah ${enlargedRule.titleBm}`}
            className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-[#1B2420]/60 backdrop-blur-[3px]"
            onClick={() => setEnlargedRule(null)}
          >
            <div
              className="w-full max-w-3xl max-h-[calc(100dvh-2rem)] flex flex-col bg-white border-2 border-[#0D6E52]/30 rounded-3xl shadow-2xl overflow-hidden animate-spotlight-in"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Top Bar */}
              <div className="shrink-0 px-5 sm:px-6 py-4 bg-[#FBFBF8] border-b border-[#E2E6DF] flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#526058]">
                    Kaedah Tatabahasa · Pelajaran {lesson.id}
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-[#1B2420] truncate">
                    {enlargedRule.titleBm}
                  </h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (!enlargedRuleId) return;
                      soundEffects.tap();
                      onPlayArabic(
                        enlargedRuleId,
                        enlargedRule.definitionAr,
                        "passage"
                      );
                    }}
                    disabled={isEnlargedLoading}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      isEnlargedPlaying
                        ? "bg-[#EBF6FC] border-[#0284C7]/35 text-[#0369A1] hover:bg-[#DCF0FA]"
                        : "bg-[#E9F4EF] border-[#0D6E52]/25 text-[#09523D] hover:bg-[#DCEEE6]"
                    }`}
                  >
                    {isEnlargedLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : isEnlargedPlaying ? (
                      <>
                        <VolumeX className="w-4 h-4" />
                        Hentikan
                      </>
                    ) : (
                      <>
                        <RotateCcw className="w-4 h-4" />
                        Dengar Kaedah
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEnlargedRule(null)}
                    aria-label="Tutup paparan kaedah"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E6DF] bg-white text-[#1B2420] hover:bg-[#F3F4EE] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    Tutup
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-8 py-6 sm:py-8 space-y-6">
                <div className="text-right" dir="rtl">
                  <span className="font-arabic-display text-2xl sm:text-3xl font-bold text-[#0D6E52]">
                    <ArabicHoverText text={enlargedRule.titleAr} />
                  </span>
                </div>

                <p
                  dir="rtl"
                  className="font-arabic text-3xl sm:text-4xl text-[#1B2420] text-right leading-[2.05]"
                >
                  <ClickableArabicText
                    text={enlargedRule.definitionAr}
                    contextSentence={enlargedRule.definitionAr}
                    onInspectWord={onInspectWord}
                  />
                </p>

                <div className="pt-4 border-t border-[#E2E6DF]">
                  <p className="text-base sm:text-lg text-[#42524A] leading-relaxed">
                    {enlargedRule.definitionBm}
                  </p>
                </div>

                <RuleVisualInfographic rule={enlargedRule} variant="expanded" />

                {enlargedRule.patternAr && (
                  <div
                    dir="rtl"
                    className={`px-4 py-3 rounded-xl border text-right font-arabic text-xl sm:text-2xl font-bold ${enlargedTone.patternBg}`}
                  >
                    <ArabicHoverText text={enlargedRule.patternAr} plainColor />
                  </div>
                )}

                {enlargedRule.examplesAr.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold text-[#526058]">
                      Contoh Perkataan (ketik untuk dengar sebutan):
                    </div>
                    <div dir="rtl" className="flex flex-wrap gap-2.5">
                      {enlargedRule.examplesAr.map((exAr, idx) => {
                        const exChipId = `modal-rule-ex-${enlargedRule.id}-${idx}`;
                        const chipPlaying = playingId === exChipId;
                        return (
                          <button
                            key={exChipId}
                            type="button"
                            onClick={() => onPlayArabic(exChipId, exAr, "word")}
                            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border text-xl sm:text-2xl font-arabic font-bold cursor-pointer transition-colors ${
                              chipPlaying
                                ? "border-[#0284C7] bg-[#EBF6FC] text-[#0369A1]"
                                : "border-[#E2E6DF] text-[#1B2420] hover:border-[#0D6E52]"
                            }`}
                          >
                            <ColoredTashkeelText text={exAr} />
                            <Volume2 className="w-4 h-4 text-[#0D6E52]" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Hint */}
              <div className="shrink-0 px-5 sm:px-6 py-3 bg-[#FBFBF8] border-t border-[#E2E6DF] text-xs text-[#526058] flex flex-wrap items-center justify-between gap-2">
                <span>Ketik mana-mana perkataan Arab untuk analisis huruf &amp; Nahu</span>
                <span className="font-medium text-[#0D6E52]">Tekan Tutup atau Esc apabila selesai</span>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Optional Comparison / Reference Table (e.g. Lesson 3 تأمل ثم ردد or Lesson 11 حروف الجر) */}
      {lesson.comparisonTable && (
        <div className="bg-[#FDF5E6] border border-[#C4841D]/30 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#C4841D]/20">
            <div>
              <div className="text-xs font-bold text-[#8A5A0F] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Jadual Perhatian Khas (Buku Teks)
              </div>
              <h3 className="text-sm font-bold text-[#1B2420] mt-0.5">
                {lesson.comparisonTable.titleBm}
              </h3>
            </div>
            <span
              dir="rtl"
              className="font-arabic-display text-lg font-bold text-[#8A5A0F]"
            >
              <ArabicHoverText text={lesson.comparisonTable.titleAr} />
            </span>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#C4841D]/25 bg-white">
            <div
              dir="rtl"
              className="grid grid-cols-12 bg-[#FAF1DE] border-b border-[#C4841D]/20 px-3 py-2 text-xs font-bold text-[#8A5A0F]"
            >
              <div className="col-span-5 text-right">
                <ArabicHoverText text={lesson.comparisonTable.rightHeaderAr} />
              </div>
              <div className="col-span-6 text-right">
                <ArabicHoverText text={lesson.comparisonTable.leftHeaderAr} />
              </div>
              <div className="col-span-1 text-center">د</div>
            </div>
            <div className="divide-y divide-[#E2E6DF]">
              {lesson.comparisonTable.rows.map((row) => {
                const rowId = `comp-${row.id}`;
                const isRowPlaying = playingId === rowId;
                return (
                  <div key={row.id} className="px-3 py-2.5 space-y-1">
                    <div
                      dir="rtl"
                      className="grid grid-cols-12 items-center gap-2"
                    >
                      <div className="col-span-5 font-arabic text-lg font-bold text-[#0D6E52] text-right">
                        <ClickableArabicText
                          text={row.rightAr}
                          contextSentence={`${row.rightAr} ${row.leftAr}`}
                          onInspectWord={onInspectWord}
                        />
                      </div>
                      <div className="col-span-6 font-arabic text-lg font-semibold text-[#1B2420] text-right">
                        <ClickableArabicText
                          text={row.leftAr}
                          contextSentence={row.leftAr}
                          onInspectWord={onInspectWord}
                        />
                      </div>
                      <div className="col-span-1 flex justify-center">
                        <button
                          type="button"
                          onClick={() =>
                            onPlayArabic(
                              rowId,
                              `${row.rightAr}، ${row.leftAr}`,
                              "passage"
                            )
                          }
                          aria-label={`Dengar ${row.bm}`}
                          className={`w-7 h-7 rounded-md border flex items-center justify-center cursor-pointer ${
                            isRowPlaying
                              ? "bg-[#EBF6FC] border-[#0284C7] text-[#0369A1]"
                              : "bg-[#FBFBF8] border-[#E2E6DF] text-[#0D6E52] hover:bg-[#E9F4EF]"
                          }`}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="text-xs text-[#526058]">{row.bm}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
