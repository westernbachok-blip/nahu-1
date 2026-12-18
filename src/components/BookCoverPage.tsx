import { useEffect, useState } from "react";
import { ArrowLeft, BookOpen } from "lucide-react";
import { soundEffects } from "../utils/soundEffects";
import { ensureWordMeaningsLoaded } from "../utils/precomputedWordLookup";
import { ArabicHoverText } from "./WordMeaningTooltip";

interface Props {
  onStart: () => void;
}

const ALL_HARAKAT_REGEX = /[\u064B-\u0652]/g;
const FATHA = "\u064E";
const DAMMA = "\u064F";
const KASRA = "\u0650";
const SHADDA = "\u0651";
const SUKUN = "\u0652";

function keepOnlyMarks(text: string, allowedMarks: Set<string>): string {
  let out = "";
  for (const ch of text) {
    if (ch >= "\u064B" && ch <= "\u0652") {
      if (allowedMarks.has(ch)) {
        out += ch;
      }
    } else {
      out += ch;
    }
  }
  return out;
}

function ColorCodedArabicTitle({
  text,
  baseColorClass,
  sizeClass,
}: {
  text: string;
  baseColorClass: string;
  sizeClass: string;
}) {
  const baseOnly = text.replace(ALL_HARAKAT_REGEX, "");
  const hasFatha = text.includes(FATHA);
  const hasKasra = text.includes(KASRA);
  const hasDamma = text.includes(DAMMA);
  const hasSukun = text.includes(SUKUN);
  const hasShadda = text.includes(SHADDA);

  const fathaLayer = hasFatha
    ? keepOnlyMarks(text, new Set([FATHA, SHADDA]))
    : null;
  const kasraLayer = hasKasra
    ? keepOnlyMarks(text, new Set([KASRA, SHADDA]))
    : null;
  const dammaLayer = hasDamma
    ? keepOnlyMarks(text, new Set([DAMMA, SHADDA]))
    : null;
  const sukunLayer = hasSukun ? keepOnlyMarks(text, new Set([SUKUN])) : null;
  const shaddaLayer = hasShadda ? keepOnlyMarks(text, new Set([SHADDA])) : null;

  return (
    <div
      dir="rtl"
      className={`relative w-full text-center font-arabic-cover font-extrabold ${sizeClass}`}
    >
      <span className="block text-transparent select-text">
        <ArabicHoverText text={text} subtleHighlight={false} plainColor />
      </span>

      {fathaLayer && (
        <span
          aria-hidden="true"
          className="absolute inset-0 block text-[#EF4444] pointer-events-none select-none"
        >
          {fathaLayer}
        </span>
      )}
      {kasraLayer && (
        <span
          aria-hidden="true"
          className="absolute inset-0 block text-[#3B82F6] pointer-events-none select-none"
        >
          {kasraLayer}
        </span>
      )}
      {dammaLayer && (
        <span
          aria-hidden="true"
          className="absolute inset-0 block text-[#14B8A6] pointer-events-none select-none"
        >
          {dammaLayer}
        </span>
      )}
      {sukunLayer && (
        <span
          aria-hidden="true"
          className="absolute inset-0 block text-[#9333EA] pointer-events-none select-none"
        >
          {sukunLayer}
        </span>
      )}
      {shaddaLayer && (
        <span
          aria-hidden="true"
          className="absolute inset-0 block text-[#F59E0B] pointer-events-none select-none"
        >
          {shaddaLayer}
        </span>
      )}

      <span
        aria-hidden="true"
        className={`absolute inset-0 block pointer-events-none select-none arabic-base-mask ${baseColorClass}`}
      >
        {baseOnly}
      </span>
    </div>
  );
}

function CornerArabesque({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      className={`w-10 h-10 text-[#C69320]/30 pointer-events-none ${className}`}
      fill="none"
    >
      <path
        d="M4 4H26C16 4 4 16 4 26V4Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M4 12C12 12 12 4 12 4M4 4L18 18"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle cx="19" cy="19" r="2" fill="currentColor" />
    </svg>
  );
}

export function BookCoverPage({ onStart }: Props) {
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void ensureWordMeaningsLoaded();
    }, 150);
    return () => window.clearTimeout(timer);
  }, []);

  const handleStart = () => {
    soundEffects.pageTurn();
    onStart();
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#F6F8F5] flex items-center justify-center p-4 sm:p-8 overflow-hidden">
      {/* Flat Hardcover Book Presentation with Layered Page Edges */}
      <div className="relative w-full max-w-[708px]">
        {/* Stacked book pages shadow edge (left side for RTL Arabic Kitab) */}
        <div
          aria-hidden="true"
          className="hidden sm:block absolute inset-y-3 -left-2.5 right-3 rounded-[24px] bg-[#EDEFE8] border border-[#DCE1D8] shadow-sm pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="hidden sm:block absolute inset-y-1.5 -left-1 right-1.5 rounded-[25px] bg-[#F7F8F3] border border-[#E2E6DD] pointer-events-none"
        />

        <article className="relative w-full bg-white rounded-[26px] border border-[#E6EAE4] shadow-[0_22px_54px_-18px_rgba(11,107,70,0.22),0_4px_14px_-4px_rgba(27,36,32,0.06)] overflow-hidden">
          {/* Arabic Book Right-Spine Binding Groove */}
          <div
            aria-hidden="true"
            className="hidden sm:block absolute inset-y-0 right-0 w-4 bg-gradient-to-l from-[#0B6B46]/12 via-[#0B6B46]/4 to-transparent pointer-events-none"
          />

          {/* Top Olive-Emerald to Gold Trim */}
          <div
            aria-hidden="true"
            className="h-2.5 w-full bg-gradient-to-r from-[#3B6A37] via-[#C69320] to-[#3B6A37]"
          />

          {/* Inner Framed Book Cover Surface */}
          <div className="relative m-4 sm:m-6 rounded-[20px] border border-[#ECEFE9] px-5 sm:px-10 py-9 sm:py-11 flex flex-col items-center text-center">
            <CornerArabesque className="absolute top-3 left-3" />
            <CornerArabesque className="absolute top-3 right-3 -scale-x-100" />
            <CornerArabesque className="absolute bottom-3 left-3 -scale-y-100" />
            <CornerArabesque className="absolute bottom-3 right-3 scale-[-1]" />

            {/* Official YIK Emblem */}
            {!logoFailed ? (
              <img
                src="/assets/yik-logo.png"
                alt="Logo Yayasan Islam Kelantan"
                loading="eager"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="w-24 h-24 sm:w-[106px] sm:h-[106px] object-contain"
              />
            ) : (
              <div className="w-24 h-24 rounded-2xl bg-[#E9F4EF] border border-[#0D6E52]/20 flex items-center justify-center text-[#0D6E52]">
                <BookOpen className="w-10 h-10" />
              </div>
            )}

            {/* Institution Header */}
            <p
              dir="rtl"
              className="mt-3 font-arabic-cover text-lg sm:text-[21px] font-bold text-[#14261E] leading-snug"
            >
              <ArabicHoverText text="المؤسسة الإسلامية بكلنتان" />
            </p>
            <p className="mt-0.5 text-sm font-medium text-[#526058]">
              Yayasan Islam Kelantan
            </p>

            {/* Gold Star Ornamental Divider */}
            <div
              aria-hidden="true"
              className="w-full max-w-[320px] my-6 sm:my-7 flex items-center gap-3.5"
            >
              <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#D5B56E]/80 to-[#D5B56E]" />
              <svg
                viewBox="0 0 16 16"
                className="w-3.5 h-3.5 text-[#C69320] shrink-0"
                fill="currentColor"
              >
                <path d="M8 0.5L9.8 6.2L15.5 8L9.8 9.8L8 15.5L6.2 9.8L0.5 8L6.2 6.2L8 0.5Z" />
              </svg>
              <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#D5B56E]/80 to-[#D5B56E]" />
            </div>

            {/* Color-Coded Vocalized Arabic Book Title */}
            <div className="w-full space-y-2 sm:space-y-3">
              <ColorCodedArabicTitle
                text="التَّيْسِيرُ فِي النَّحْوِ"
                baseColorClass="text-[#0A6B47]"
                sizeClass="text-[36px] sm:text-[48px] md:text-[54px] leading-[1.65]"
              />

              <ColorCodedArabicTitle
                text="( لِلسَّنَةِ الْأُولَى )"
                baseColorClass="text-[#1C2621]"
                sizeClass="text-2xl sm:text-[31px] leading-[1.6]"
              />
            </div>

            {/* Malay / Transliterated Book Title */}
            <h1 className="mt-6 text-xl sm:text-[24px] font-bold tracking-tight text-[#141E19] text-balance">
              At-Taysir fi al-Nahwi
            </h1>
            <p className="mt-1.5 text-sm sm:text-[15px] text-[#5C6A62]">
              Tatabahasa Arab (Ilmu Nahu) · Tingkatan 1
            </p>

            {/* Primary Start CTA Button */}
            <button
              type="button"
              onClick={handleStart}
              className="mt-8 inline-flex items-center justify-center gap-3 px-11 sm:px-14 py-3.5 rounded-2xl bg-[#E9F4EF] border border-[#0B6B46]/30 hover:bg-[#DCEEE6] active:scale-[0.98] text-[#09523D] font-semibold shadow-[0_10px_22px_-10px_rgba(11,107,70,0.28)] transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B6B46]"
            >
              <ArrowLeft className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span
                dir="rtl"
                className="font-arabic-cover text-xl sm:text-[22px] font-bold leading-none"
              >
                <ArabicHoverText text="ابدأ" plainColor />
              </span>
              <span aria-hidden="true" className="opacity-60 text-base">
                ·
              </span>
              <span className="text-base sm:text-[17px] font-semibold">Mula</span>
            </button>

            {/* Bottom Textbook Committee Credit */}
            <div className="w-full max-w-[92%] mt-9 sm:mt-10 pt-5 border-t border-[#ECEFE9]">
              <p
                dir="rtl"
                className="font-arabic-cover text-xs sm:text-sm font-medium text-[#738078] leading-relaxed"
              >
                <ArabicHoverText text="راجعها وصحّحها لجنة الكتب المدرسية للمؤسسة الإسلامية بكلنتان" />
              </p>
            </div>
          </div>

          {/* Bottom Olive-Emerald to Gold Trim */}
          <div
            aria-hidden="true"
            className="h-2.5 w-full bg-gradient-to-r from-[#3B6A37] via-[#C69320] to-[#3B6A37]"
          />
        </article>
      </div>
    </div>
  );
}
