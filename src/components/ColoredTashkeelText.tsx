import { Fragment, useSyncExternalStore } from "react";
import { tokenizeArabicSentence } from "../utils/arabicMorphology";
import {
  isMeaningsDatasetReady,
  lookupPrecomputedWordMeaningSync,
  subscribeMeaningsReady,
} from "../utils/precomputedWordLookup";
import { hideWordTooltip, showWordTooltip } from "./WordMeaningTooltip";

const ALL_TASHKEEL_RE = /[\u064B-\u065F\u0670]/g;
const HAS_TASHKEEL_RE = /[\u064B-\u065F\u0670]/;

const FATHAH = "\u064E";
const TANWIN_FATH = "\u064B";
const KASRAH = "\u0650";
const TANWIN_KASR = "\u064D";
const DAMMAH = "\u064F";
const TANWIN_DAMM = "\u064C";
const SUKUN = "\u0652";
const SHADDAH = "\u0651";
const SUPERSCRIPT_ALIF = "\u0670";
const MADDAH = "\u0653";

const FATHAH_SET = new Set([FATHAH, TANWIN_FATH, SHADDAH]);
const KASRAH_SET = new Set([KASRAH, TANWIN_KASR, SHADDAH]);
const DAMMAH_SET = new Set([DAMMAH, TANWIN_DAMM, SHADDAH]);
const SUKUN_SET = new Set([SUKUN]);
const MADDAH_SET = new Set([SUPERSCRIPT_ALIF, MADDAH, SHADDAH]);
const SHADDAH_SET = new Set([SHADDAH]);

function keepOnlyMarks(text: string, allowedMarks: Set<string>): string {
  let out = "";
  for (const ch of text) {
    if (HAS_TASHKEEL_RE.test(ch)) {
      if (allowedMarks.has(ch)) {
        out += ch;
      }
    } else {
      out += ch;
    }
  }
  return out;
}

/**
 * Renders a single Arabic word/segment using stacked HarfBuzz-aligned OpenType
 * layers (same technique as BookCoverPage) so every vowel, sukun, and shaddah
 * stays at its true GPOS coordinate with vivid color and unbroken cursive joins
 * across Chrome, Safari, Edge, and Firefox.
 */
function StackedTashkeelSegment({ segment }: { segment: string }) {
  if (!HAS_TASHKEEL_RE.test(segment)) {
    return <>{segment}</>;
  }

  const baseOnly = segment.replace(ALL_TASHKEEL_RE, "");

  const hasFathah =
    segment.includes(FATHAH) || segment.includes(TANWIN_FATH);
  const hasKasrah =
    segment.includes(KASRAH) || segment.includes(TANWIN_KASR);
  const hasDammah =
    segment.includes(DAMMAH) || segment.includes(TANWIN_DAMM);
  const hasSukun = segment.includes(SUKUN);
  const hasMaddah =
    segment.includes(SUPERSCRIPT_ALIF) || segment.includes(MADDAH);
  const hasShaddah = segment.includes(SHADDAH);

  const fathaLayer = hasFathah ? keepOnlyMarks(segment, FATHAH_SET) : null;
  const kasraLayer = hasKasrah ? keepOnlyMarks(segment, KASRAH_SET) : null;
  const dammaLayer = hasDammah ? keepOnlyMarks(segment, DAMMAH_SET) : null;
  const sukunLayer = hasSukun ? keepOnlyMarks(segment, SUKUN_SET) : null;
  const maddahLayer = hasMaddah ? keepOnlyMarks(segment, MADDAH_SET) : null;
  const shaddaLayer = hasShaddah ? keepOnlyMarks(segment, SHADDAH_SET) : null;

  return (
    <span className="relative inline-block whitespace-nowrap tashkeel-stack" dir="rtl">
      <span className="text-transparent select-text">{segment}</span>
      {fathaLayer && (
        <span
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none select-none tashkeel-fathah"
        >
          {fathaLayer}
        </span>
      )}
      {kasraLayer && (
        <span
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none select-none tashkeel-kasrah"
        >
          {kasraLayer}
        </span>
      )}
      {dammaLayer && (
        <span
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none select-none tashkeel-dammah"
        >
          {dammaLayer}
        </span>
      )}
      {sukunLayer && (
        <span
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none select-none tashkeel-sukun"
        >
          {sukunLayer}
        </span>
      )}
      {maddahLayer && (
        <span
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none select-none tashkeel-maddah"
        >
          {maddahLayer}
        </span>
      )}
      {shaddaLayer && (
        <span
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none select-none tashkeel-shaddah"
        >
          {shaddaLayer}
        </span>
      )}
      <span
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none select-none arabic-base-mask"
      >
        {baseOnly}
      </span>
    </span>
  );
}

interface ColoredTashkeelTextProps {
  text: string;
  disableHoverTooltip?: boolean;
  hoverContext?: string;
}

/**
 * Renders Arabic text with color-coded tashkeel (harakat) marks while keeping
 * base letters in the inherited ink color and preserving cursive ligatures.
 * Also displays each word's precomputed meaning on mouseOver unless disabled.
 */
export function ColoredTashkeelText({
  text,
  disableHoverTooltip = false,
  hoverContext,
}: ColoredTashkeelTextProps) {
  const meaningsReady = useSyncExternalStore(
    subscribeMeaningsReady,
    isMeaningsDatasetReady,
    () => false
  );

  if (!text) return null;

  const ctx = hoverContext ?? text;
  const tokens = tokenizeArabicSentence(text);

  return (
    <>
      {tokens.map((tok, idx) => {
        if (!tok.isArabicWord) {
          return (
            <Fragment key={idx}>
              <StackedTashkeelSegment segment={tok.text} />
            </Fragment>
          );
        }

        const hasMeaning =
          !disableHoverTooltip &&
          meaningsReady &&
          Boolean(lookupPrecomputedWordMeaningSync(tok.cleanWord, ctx));

        if (!hasMeaning) {
          return <StackedTashkeelSegment key={idx} segment={tok.text} />;
        }

        return (
          <span
            key={idx}
            onMouseOver={(e) => {
              e.stopPropagation();
              showWordTooltip(e.currentTarget, tok.cleanWord, ctx);
            }}
            onMouseLeave={(e) => hideWordTooltip(e.currentTarget)}
            className="word-hover-meaning"
          >
            <StackedTashkeelSegment segment={tok.text} />
          </span>
        );
      })}
    </>
  );
}

const LEGEND_ITEMS = [
  { sample: "ـَ", label: "Fathah / Tanwin", className: "tashkeel-fathah" },
  { sample: "ـِ", label: "Kasrah / Tanwin", className: "tashkeel-kasrah" },
  { sample: "ـُ", label: "Dammah / Tanwin", className: "tashkeel-dammah" },
  { sample: "ـْ", label: "Sukun", className: "tashkeel-sukun" },
  { sample: "ـّ", label: "Sabdu (Syaddah)", className: "tashkeel-shaddah" },
] as const;

export function TashkeelLegend({ className = "" }: { className?: string }) {
  return (
    <div
      className={`flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[11px] font-medium text-[#526058] ${className}`}
      aria-label="Panduan warna baris bacaan (Tashkeel)"
    >
      <span className="font-semibold text-[#1B2420]">Warna Baris:</span>
      {LEGEND_ITEMS.map((item) => (
        <span
          key={item.label}
          className="inline-flex items-center gap-1 whitespace-nowrap"
        >
          <span
            dir="rtl"
            className="font-arabic text-base font-bold leading-none text-[#1B2420]"
          >
            <ColoredTashkeelText text={item.sample} disableHoverTooltip />
          </span>
          <span className={item.className}>{item.label}</span>
        </span>
      ))}
    </div>
  );
}
