import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { tokenizeArabicSentence } from "../utils/arabicMorphology";
import {
  ensureWordMeaningsLoaded,
  isMeaningsDatasetReady,
  lookupPrecomputedWordMeaningSync,
  subscribeMeaningsReady,
  type CompactWordMeaning,
} from "../utils/precomputedWordLookup";
import { ColoredTashkeelText } from "./ColoredTashkeelText";

interface TooltipPayload {
  anchor: HTMLElement;
  rect: DOMRect;
  meaning: CompactWordMeaning;
  clickable: boolean;
}

type Listener = (payload: TooltipPayload | null) => void;

let currentTooltip: TooltipPayload | null = null;
const listeners = new Set<Listener>();

function emitTooltip() {
  for (const fn of listeners) {
    fn(currentTooltip);
  }
}

export function showWordTooltip(
  anchor: HTMLElement,
  word: string,
  contextSentence?: string,
  options?: { clickable?: boolean }
) {
  const meaning = lookupPrecomputedWordMeaningSync(word, contextSentence);
  if (!meaning) {
    if (currentTooltip) {
      currentTooltip = null;
      emitTooltip();
    }
    return;
  }

  // Avoid re-emitting if hovering within the exact same word element
  if (currentTooltip && currentTooltip.anchor === anchor) {
    return;
  }

  currentTooltip = {
    anchor,
    rect: anchor.getBoundingClientRect(),
    meaning,
    clickable: Boolean(options?.clickable),
  };
  emitTooltip();
}

export function hideWordTooltip(anchor?: HTMLElement) {
  if (!currentTooltip) return;
  if (anchor && currentTooltip.anchor !== anchor) return;
  currentTooltip = null;
  emitTooltip();
}

/**
 * Global portal host rendered once at App root to show instant precomputed
 * word meanings on mouseOver anywhere in the application without clipping.
 */
export function WordMeaningTooltipHost() {
  const [tooltip, setTooltip] = useState<TooltipPayload | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{
    left: number;
    top: number;
    placeBelow: boolean;
    arrowOffset: number;
  } | null>(null);

  useEffect(() => {
    listeners.add(setTooltip);
    const hide = () => hideWordTooltip();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") hide();
    };
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    window.addEventListener("keydown", onKeyDown);

    // Preload compact meanings dictionary silently after first paint
    const idleWin = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let idleHandle: number | null = null;
    let timerHandle: number | null = null;
    if (typeof idleWin.requestIdleCallback === "function") {
      idleHandle = idleWin.requestIdleCallback(
        () => {
          void ensureWordMeaningsLoaded();
        },
        { timeout: 1200 }
      );
    } else {
      timerHandle = window.setTimeout(() => {
        void ensureWordMeaningsLoaded();
      }, 250);
    }

    return () => {
      listeners.delete(setTooltip);
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
      window.removeEventListener("keydown", onKeyDown);
      if (idleHandle !== null && typeof idleWin.cancelIdleCallback === "function") {
        idleWin.cancelIdleCallback(idleHandle);
      }
      if (timerHandle !== null) {
        window.clearTimeout(timerHandle);
      }
    };
  }, []);

  useLayoutEffect(() => {
    if (!tooltip) {
      setCoords(null);
      return;
    }

    const { rect } = tooltip;
    const cardEl = cardRef.current;
    const cardWidth = cardEl?.offsetWidth ?? 220;
    const cardHeight = cardEl?.offsetHeight ?? 72;
    const margin = 10;

    const anchorCenterX = rect.left + rect.width / 2;
    const halfW = cardWidth / 2;
    const clampedCenterX = Math.max(
      margin + halfW,
      Math.min(window.innerWidth - margin - halfW, anchorCenterX)
    );
    const arrowOffset = Math.max(
      14,
      Math.min(cardWidth - 14, halfW + (anchorCenterX - clampedCenterX))
    );

    const placeBelow = rect.top < cardHeight + 18;
    const top = placeBelow ? rect.bottom + 10 : rect.top - 10;

    setCoords({
      left: clampedCenterX,
      top,
      placeBelow,
      arrowOffset,
    });
  }, [tooltip]);

  if (!tooltip || typeof document === "undefined") return null;

  const { meaning, clickable } = tooltip;
  const primaryMeaning = meaning.c || meaning.m;
  const hasSecondaryBaseMeaning =
    Boolean(meaning.c) &&
    meaning.m.trim().toLowerCase() !== meaning.c!.trim().toLowerCase();

  return createPortal(
    <div
      ref={cardRef}
      role="tooltip"
      style={{
        position: "fixed",
        left: coords
          ? `${coords.left}px`
          : `${tooltip.rect.left + tooltip.rect.width / 2}px`,
        top: coords ? `${coords.top}px` : `${tooltip.rect.top - 10}px`,
        transform: coords?.placeBelow
          ? "translate(-50%, 0)"
          : "translate(-50%, -100%)",
        visibility: coords ? "visible" : "hidden",
      }}
      className="z-[80] pointer-events-none max-w-[min(88vw,300px)] w-max bg-white border border-[#0D6E52]/35 rounded-xl shadow-[0_14px_30px_-8px_rgba(20,38,30,0.28)] px-3.5 py-2.5 text-left"
    >
      <div className="flex items-baseline justify-between gap-3">
        <span
          dir="rtl"
          className="font-arabic text-xl font-bold text-[#1B2420] leading-snug"
        >
          <ColoredTashkeelText text={meaning.v} disableHoverTooltip />
        </span>
        {meaning.t && (
          <span className="text-[11px] font-medium italic text-[#526058] shrink-0">
            {meaning.t}
          </span>
        )}
      </div>

      <div className="text-xs sm:text-[13px] font-bold text-[#0D6E52] leading-snug mt-0.5">
        {primaryMeaning}
      </div>

      {hasSecondaryBaseMeaning && (
        <div className="text-[11px] text-[#526058] leading-snug mt-0.5">
          Asal: {meaning.m}
        </div>
      )}

      {clickable && (
        <div className="text-[10px] font-medium text-[#8A5A0F] mt-1 pt-1 border-t border-[#E2E6DF]">
          Ketik untuk analisis lengkap
        </div>
      )}

      {coords && (
        <span
          aria-hidden="true"
          style={{ left: `${coords.arrowOffset}px` }}
          className={`absolute -translate-x-1/2 w-2.5 h-2.5 rotate-45 bg-white border-[#0D6E52]/35 ${
            coords.placeBelow
              ? "-top-[6px] border-l border-t"
              : "-bottom-[6px] border-r border-b"
          }`}
        />
      )}
    </div>,
    document.body
  );
}

/**
 * Renders an Arabic phrase with precomputed word meanings on mouseOver
 * and color-coded tashkeel on light surfaces (set plainColor for dark/transparent layers).
 */
export function ArabicHoverText({
  text,
  contextSentence,
  subtleHighlight = true,
  plainColor = false,
}: {
  text: string;
  contextSentence?: string;
  subtleHighlight?: boolean;
  plainColor?: boolean;
}) {
  const meaningsReady = useSyncExternalStore(
    subscribeMeaningsReady,
    isMeaningsDatasetReady,
    () => false
  );

  if (!text) return null;

  if (!plainColor) {
    return (
      <ColoredTashkeelText
        text={text}
        hoverContext={contextSentence ?? text}
      />
    );
  }

  const tokens = tokenizeArabicSentence(text);
  const ctx = contextSentence ?? text;

  return (
    <>
      {tokens.map((tok, idx) => {
        if (!tok.isArabicWord) {
          return <Fragment key={idx}>{tok.text}</Fragment>;
        }
        const hasMeaning =
          meaningsReady &&
          Boolean(lookupPrecomputedWordMeaningSync(tok.cleanWord, ctx));
        if (!hasMeaning) {
          return <Fragment key={idx}>{tok.text}</Fragment>;
        }
        return (
          <span
            key={idx}
            onMouseOver={(e) => {
              e.stopPropagation();
              showWordTooltip(e.currentTarget, tok.cleanWord, ctx);
            }}
            onMouseLeave={(e) => hideWordTooltip(e.currentTarget)}
            className={subtleHighlight ? "word-hover-meaning" : undefined}
          >
            {tok.text}
          </span>
        );
      })}
    </>
  );
}
