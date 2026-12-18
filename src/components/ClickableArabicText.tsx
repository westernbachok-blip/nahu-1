import { tokenizeArabicSentence } from "../utils/arabicMorphology";
import { lookupPrecomputedWordMeaningSync } from "../utils/precomputedWordLookup";
import { soundEffects } from "../utils/soundEffects";
import type { WordTimestamp } from "../data/lessonWordTimings";
import { ColoredTashkeelText } from "./ColoredTashkeelText";
import { hideWordTooltip, showWordTooltip } from "./WordMeaningTooltip";

interface Props {
  text: string;
  contextSentence?: string;
  onInspectWord: (word: string, contextSentence?: string) => void;
  className?: string;
  wordTimings?: WordTimestamp[];
  activeTime?: number | null;
}

/**
 * Renders an Arabic sentence where every word shows its precomputed meaning on
 * mouseOver, is clickable for full Nahu & Sarf inspection, and highlights
 * word-by-word (karaoke) during audio playback.
 */
export function ClickableArabicText({
  text,
  contextSentence,
  onInspectWord,
  className = "",
  wordTimings,
  activeTime = null,
}: Props) {
  const tokens = tokenizeArabicSentence(text);
  const ctx = contextSentence ?? text;

  // Subtle 40ms perceptual lead-in so visual highlight locks instantaneously to audio onset
  const effectiveTime = activeTime !== null ? activeTime + 0.04 : null;

  let arabicWordCounter = 0;

  return (
    <span dir="rtl" className={className}>
      {tokens.map((tok, idx) => {
        if (!tok.isArabicWord) {
          return <span key={idx}>{tok.text}</span>;
        }

        const wordIdx = arabicWordCounter++;
        const timing = wordTimings?.[wordIdx];
        const hasMeaning = Boolean(
          lookupPrecomputedWordMeaningSync(tok.cleanWord, ctx)
        );

        let karaokeClass = "";
        if (effectiveTime !== null && timing) {
          if (effectiveTime >= timing.start && effectiveTime <= timing.end) {
            karaokeClass = " word-karaoke-active";
          } else if (effectiveTime > timing.end) {
            karaokeClass = " word-karaoke-spoken";
          }
        }

        return (
          <button
            key={idx}
            type="button"
            onMouseOver={(e) => {
              e.stopPropagation();
              showWordTooltip(e.currentTarget, tok.cleanWord, ctx, {
                clickable: true,
              });
            }}
            onMouseLeave={(e) => hideWordTooltip(e.currentTarget)}
            onFocus={(e) =>
              showWordTooltip(e.currentTarget, tok.cleanWord, ctx, {
                clickable: true,
              })
            }
            onBlur={(e) => hideWordTooltip(e.currentTarget)}
            onClick={(e) => {
              e.stopPropagation();
              hideWordTooltip();
              soundEffects.inspectWord();
              onInspectWord(tok.cleanWord, ctx);
            }}
            title={
              !hasMeaning
                ? timing
                  ? `${timing.start.toFixed(2)}s – ${timing.end.toFixed(2)}s · Ketik untuk analisis kata`
                  : "Ketik untuk analisis huruf, maksud & tatabahasa"
                : undefined
            }
            className={`word-token-interactive${karaokeClass}`}
          >
            <ColoredTashkeelText text={tok.text} disableHoverTooltip />
          </button>
        );
      })}
    </span>
  );
}
