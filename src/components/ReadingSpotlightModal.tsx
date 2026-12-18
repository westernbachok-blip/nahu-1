import { useEffect } from "react";
import { createPortal } from "react-dom";
import { Loader2, RotateCcw, Volume2, VolumeX, X } from "lucide-react";
import type { WordTimestamp } from "../data/lessonWordTimings";
import { ClickableArabicText } from "./ClickableArabicText";
import { ColoredTashkeelText } from "./ColoredTashkeelText";
import { SentenceIllustration } from "./SentenceIllustration";
import { ArabicHoverText } from "./WordMeaningTooltip";
import { acquireBodyScrollLock } from "../utils/scrollLock";

export interface ReadingSpotlightData {
  id: string;
  badgeLabel: string;
  titleAr?: string;
  arabicText: string;
  /** Optional two-hemistich layout for Mahfuzat poems */
  poemHalves?: { firstHalfAr: string; secondHalfAr: string };
  /** Wrap proverb in Arabic guillemets « ... » */
  isProverb?: boolean;
  translationBm?: string;
  explanationAr?: string;
  wordTimings?: WordTimestamp[];
  illustrationId?: string;
  illustrationAlt?: string;
}

interface Props {
  item: ReadingSpotlightData | null;
  /** "manual" stays open until user clicks Close; "sequence" auto-closes when reading ends */
  triggerMode: "manual" | "sequence";
  isPlaying: boolean;
  isLoading: boolean;
  pauseSeconds?: number;
  hasNextInSequence?: boolean;
  currentTime: number;
  duration: number;
  onReplay: () => void;
  onStopSequence?: () => void;
  onClose: () => void;
  onInspectWord: (word: string, contextSentence?: string) => void;
}

export function ReadingSpotlightModal({
  item,
  triggerMode,
  isPlaying,
  isLoading,
  pauseSeconds = 0,
  hasNextInSequence = false,
  currentTime,
  onReplay,
  onStopSequence,
  onClose,
  onInspectWord,
}: Props) {
  // Allow Escape key to close manual spotlight cleanly
  useEffect(() => {
    if (!item || triggerMode !== "manual") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, triggerMode, onClose]);

  const isOpen = Boolean(item);

  // Lock background scroll cleanly via ref-counted lock while spotlight is open
  useEffect(() => {
    if (!isOpen) return;
    return acquireBodyScrollLock();
  }, [isOpen]);

  if (!item || typeof document === "undefined") return null;

  // Adapt Arabic font size smoothly so even long multi-clause sentences fit completely visible on screen
  const isVeryLong = item.arabicText.length > 160;
  const isMediumLong = item.arabicText.length > 95;
  const arabicSizeClass = isVeryLong
    ? "text-2xl sm:text-3xl lg:text-[34px] leading-[1.95]"
    : isMediumLong
    ? "text-2xl sm:text-3xl lg:text-[38px] leading-[2.05]"
    : "text-3xl sm:text-4xl lg:text-[44px] leading-[2.15]";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.badgeLabel}
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-[#1B2420]/60 backdrop-blur-[3px]"
      onClick={() => {
        if (triggerMode === "manual") onClose();
      }}
    >
      <div
        key={item.id}
        className="w-full max-w-4xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-3rem)] flex flex-col bg-white border-2 border-[#0D6E52]/30 rounded-3xl shadow-2xl overflow-hidden animate-spotlight-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Control Bar (always visible, never scrolled out) */}
        <div className="shrink-0 px-5 sm:px-6 py-3.5 bg-[#FBFBF8] border-b border-[#E2E6DF] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                isPlaying
                  ? "bg-[#EBF6FC] border-[#0284C7]/35 text-[#0369A1]"
                  : "bg-[#E9F4EF] border-[#0D6E52]/20 text-[#0D6E52]"
              }`}
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : isPlaying ? (
                <span className="flex items-end gap-0.5 h-4">
                  <span className="w-0.5 h-full bg-[#0369A1] audio-wave-bar" />
                  <span
                    className="w-0.5 h-full bg-[#0369A1] audio-wave-bar"
                    style={{ animationDelay: "0.2s" }}
                  />
                  <span
                    className="w-0.5 h-full bg-[#0369A1] audio-wave-bar"
                    style={{ animationDelay: "0.4s" }}
                  />
                </span>
              ) : (
                <Volume2 className="w-5 h-5" />
              )}
            </span>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-semibold text-[#526058] truncate">
                {item.badgeLabel}
              </div>
              {item.titleAr && (
                <div
                  dir="rtl"
                  className="font-arabic-display text-base sm:text-lg font-bold text-[#0D6E52] text-right leading-snug"
                >
                  <ArabicHoverText text={item.titleAr} />
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {triggerMode === "manual" ? (
              <>
                <button
                  type="button"
                  onClick={onReplay}
                  disabled={isLoading}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    isPlaying
                      ? "bg-[#EBF6FC] border-[#0284C7]/35 text-[#0369A1] hover:bg-[#DCF0FA]"
                      : "bg-[#E9F4EF] border-[#0D6E52]/25 text-[#09523D] hover:bg-[#DCEEE6]"
                  }`}
                >
                  {isPlaying ? (
                    <>
                      <VolumeX className="w-4 h-4" />
                      Hentikan
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-4 h-4" />
                      Dengar Semula
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup paparan besar"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E6DF] bg-white text-[#1B2420] hover:bg-[#F3F4EE] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  Tutup
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onStopSequence ?? onClose}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FDF1EF] border border-[#C83E37]/25 text-[#991B1B] hover:bg-[#FAE4E0] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <VolumeX className="w-4 h-4" />
                Hentikan Bacaan Semua
              </button>
            )}
          </div>
        </div>

        {/* Enlarged Reading Stage (fits cleanly in viewport center) */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-8 py-5 sm:py-7 space-y-4 sm:space-y-5">
          {item.poemHalves ? (
            <div
              dir="rtl"
              className="grid grid-cols-1 md:grid-cols-11 gap-3 items-center text-center py-2"
            >
              <div className="md:col-span-5 font-arabic-display text-3xl sm:text-4xl lg:text-[40px] font-bold text-[#1B2420] leading-[2.0]">
                <ClickableArabicText
                  text={item.poemHalves.firstHalfAr}
                  contextSentence={item.arabicText}
                  onInspectWord={onInspectWord}
                />
              </div>
              <span
                className="md:col-span-1 text-[#C4841D] font-bold text-2xl"
                aria-hidden="true"
              >
                ✦
              </span>
              <div className="md:col-span-5 font-arabic-display text-3xl sm:text-4xl lg:text-[40px] font-bold text-[#1B2420] leading-[2.0]">
                <ClickableArabicText
                  text={item.poemHalves.secondHalfAr}
                  contextSentence={item.arabicText}
                  onInspectWord={onInspectWord}
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
              {item.illustrationId && (
                <SentenceIllustration
                  exampleId={item.illustrationId}
                  titleBm={item.illustrationAlt ?? item.arabicText}
                  animated
                  className="w-40 h-[120px] sm:w-52 sm:h-[156px] order-last sm:order-first self-center sm:self-center shadow-xs"
                />
              )}
              <p
                dir="rtl"
                className={`flex-1 font-arabic ${arabicSizeClass} text-[#1B2420] ${
                  item.isProverb ? "text-center font-bold py-1" : "text-right"
                }`}
              >
                {item.isProverb && (
                  <span className="text-[#C4841D] ml-2">«</span>
                )}
                <ClickableArabicText
                  text={item.arabicText}
                  contextSentence={item.arabicText}
                  onInspectWord={onInspectWord}
                  wordTimings={item.wordTimings}
                  activeTime={isPlaying ? currentTime : null}
                />
                {item.isProverb && (
                  <span className="text-[#C4841D] mr-2">»</span>
                )}
              </p>
            </div>
          )}

          {/* Bahasa Melayu Translation & Arabic Explanation */}
          {item.translationBm && (
            <div className="pt-3.5 border-t border-[#E2E6DF] space-y-2">
              <p
                className={`text-sm sm:text-base lg:text-lg leading-relaxed ${
                  item.isProverb
                    ? "text-[#09523D] font-semibold text-center"
                    : "text-[#526058]"
                }`}
              >
                {item.translationBm}
              </p>
              {item.explanationAr && (
                <p
                  dir="rtl"
                  className="font-arabic text-lg sm:text-xl text-[#526058] text-center pt-1"
                >
                  <ColoredTashkeelText text={item.explanationAr} />
                </p>
              )}
            </div>
          )}
        </div>

        {/* Bottom Hint Bar (always visible, never hidden) */}
        <div className="shrink-0 px-5 sm:px-6 py-3 bg-[#FBFBF8] border-t border-[#E2E6DF] text-xs text-[#526058] flex flex-wrap items-center justify-between gap-2">
          <span>
            Ketik mana-mana perkataan Arab di atas untuk analisis huruf &amp; Nahu
          </span>
          {triggerMode === "sequence" ? (
            pauseSeconds > 0 ? (
              <span className="font-semibold text-[#0D6E52] tabular-nums">
                {hasNextInSequence
                  ? `Selesai dibaca · Teks seterusnya dalam ${pauseSeconds} saat`
                  : `Selesai dibaca · Menutup dalam ${pauseSeconds} saat`}
              </span>
            ) : (
              <span className="font-semibold text-[#0284C7]">
                Mod Bacaan Semua · Dipapar 4 saat selepas bacaan
              </span>
            )
          ) : (
            <span className="font-medium text-[#0D6E52]">
              Tekan Tutup apabila selesai membaca
            </span>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
