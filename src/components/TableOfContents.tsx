import { useMemo, useState } from "react";
import { ArrowLeft, Check, Search } from "lucide-react";
import { LESSONS } from "../data";
import { LESSON_ILLUSTRATION_MAP } from "../data/lessonIllustrations";
import type { ProgressState } from "../types/curriculum";
import type { TtsMode } from "../hooks/useArabicAudio";
import { soundEffects } from "../utils/soundEffects";
import { ArabicHoverText } from "./WordMeaningTooltip";

export type LessonInitialStage = "read" | "rules" | "mindmap" | "terms" | "exercises";

interface Props {
  progress: ProgressState;
  onOpenLesson: (lessonId: number, stage?: LessonInitialStage) => void;
  onOpenCover?: () => void;
  onOpenQuickSearch?: () => void;
  onOpenAnalyzer?: (word?: string) => void;
  playingId?: string | null;
  onPlayArabic?: (id: string, text: string, mode?: TtsMode) => void;
}

type TocFilter = "all" | "basics" | "syntax";

interface CardTheme {
  border: string;
  badgeBg: string;
  kickerText: string;
}

const CARD_THEMES: CardTheme[] = [
  { border: "border-[#6EE7B7] hover:border-[#059669]", badgeBg: "bg-[#059669]", kickerText: "text-[#047857]" },
  { border: "border-[#FCD34D] hover:border-[#D97706]", badgeBg: "bg-[#EA580C]", kickerText: "text-[#C2410C]" },
  { border: "border-[#7DD3FC] hover:border-[#0284C7]", badgeBg: "bg-[#0284C7]", kickerText: "text-[#0369A1]" },
  { border: "border-[#93C5FD] hover:border-[#4F46E5]", badgeBg: "bg-[#4F46E5]", kickerText: "text-[#4338CA]" },
  { border: "border-[#5EEAD4] hover:border-[#0D9488]", badgeBg: "bg-[#0D9488]", kickerText: "text-[#0F766E]" },
  { border: "border-[#FDBA74] hover:border-[#EA580C]", badgeBg: "bg-[#EA580C]", kickerText: "text-[#C2410C]" },
  { border: "border-[#86EFAC] hover:border-[#16A34A]", badgeBg: "bg-[#16A34A]", kickerText: "text-[#15803D]" },
  { border: "border-[#C4B5FD] hover:border-[#7C3AED]", badgeBg: "bg-[#7C3AED]", kickerText: "text-[#6D28D9]" },
  { border: "border-[#6EE7B7] hover:border-[#059669]", badgeBg: "bg-[#059669]", kickerText: "text-[#047857]" },
  { border: "border-[#93C5FD] hover:border-[#2563EB]", badgeBg: "bg-[#2563EB]", kickerText: "text-[#1D4ED8]" },
  { border: "border-[#5EEAD4] hover:border-[#0D9488]", badgeBg: "bg-[#0D9488]", kickerText: "text-[#0F766E]" },
  { border: "border-[#FCD34D] hover:border-[#D97706]", badgeBg: "bg-[#EA580C]", kickerText: "text-[#C2410C]" },
];

const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

function toArabicDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] ?? d);
}

export function TableOfContents({
  progress,
  onOpenLesson,
  onOpenCover,
  onOpenQuickSearch,
}: Props) {
  const [filter, setFilter] = useState<TocFilter>("all");
  const [showBm, setShowBm] = useState(true);

  const allItems = useMemo(() => {
    return LESSONS.map((lesson, idx) => {
      const lp = progress.lessons[lesson.id];
      const startPage = lesson.pageRange.replace("ms. ", "").split("–")[0];
      const exCompleted = Object.values(lp?.exerciseScores ?? {}).filter(
        (s) => s.total > 0 && s.correct > 0
      ).length;
      const exPassed = Object.values(lp?.exerciseScores ?? {}).filter(
        (s) => s.total > 0 && s.correct / s.total >= 0.7
      ).length;

      let stepsDone = 0;
      if (lp?.readingCompleted) stepsDone += 1;
      if ((lp?.termsExploredIds.length ?? 0) > 0) stepsDone += 1;
      if (exCompleted >= 1) stepsDone += 1;
      if (exPassed >= Math.min(2, lesson.exercises.length)) stepsDone += 1;

      return {
        key: `lesson-${lesson.id}`,
        order: lesson.id,
        lessonId: lesson.id,
        category: lesson.section,
        kickerAr: `الدَّرْسُ ${toArabicDigits(lesson.id)} · ص ${toArabicDigits(startPage)}`,
        titleAr: lesson.titleAr,
        titleBm: lesson.titleBm,
        doneCount: stepsDone,
        totalCount: 4,
        isComplete: stepsDone === 4,
        theme: CARD_THEMES[idx % CARD_THEMES.length],
        onOpen: () => {
          soundEffects.pageTurn();
          onOpenLesson(lesson.id, "read");
        },
      };
    });
  }, [onOpenLesson, progress]);

  const filteredItems = useMemo(() => {
    if (filter === "all") return allItems;
    return allItems.filter((item) => item.category === filter);
  }, [allItems, filter]);

  const completedTotal = useMemo(
    () => allItems.filter((item) => item.isComplete).length,
    [allItems]
  );

  const filterTabs: {
    id: TocFilter;
    label: string;
    dotColor: string;
  }[] = [
    { id: "all", label: `الكُلُّ (${toArabicDigits(1)}–${toArabicDigits(12)})`, dotColor: "bg-[#10B981]" },
    { id: "basics", label: `القِسْمُ ١: الأَسَاسِيَّاتُ (${toArabicDigits(1)}–${toArabicDigits(6)})`, dotColor: "bg-[#059669]" },
    { id: "syntax", label: `القِسْمُ ٢: الجُمْلَةُ وَالإِعْرَابُ (${toArabicDigits(7)}–${toArabicDigits(12)})`, dotColor: "bg-[#0284C7]" },
  ];

  return (
    <div className="space-y-6 animate-page-enter">
      {/* Banner */}
      <section className="rounded-2xl bg-gradient-to-l from-[#047857] via-[#0E7490] to-[#1D4ED8] px-5 py-5 sm:px-8 sm:py-6 text-white shadow-sm">
        <div className="flex flex-col-reverse sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3.5 shrink-0">
            {onOpenQuickSearch && (
              <button
                type="button"
                onClick={() => {
                  soundEffects.tap();
                  onOpenQuickSearch();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Search className="w-3.5 h-3.5" />
                Cari Bab / Istilah
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                soundEffects.tap();
                setShowBm((prev) => !prev);
              }}
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Terjemahan: {showBm ? "BM" : "Off"}
            </button>
            <span className="text-xs sm:text-sm font-medium text-white/95 tabular-nums whitespace-nowrap">
              Selesai: {completedTotal}/{allItems.length} Bab
            </span>
          </div>

          <div dir="rtl" className="text-right w-full sm:w-auto space-y-1">
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-1 sm:gap-2 text-xs sm:text-sm text-white/90 font-medium">
              {onOpenCover && (
                <button
                  type="button"
                  onClick={() => {
                    soundEffects.tap();
                    onOpenCover();
                  }}
                  className="inline-flex items-center gap-1 hover:text-white transition-colors cursor-pointer whitespace-nowrap self-start"
                >
                  <span aria-hidden="true">→</span>
                  <span>
                    <ArabicHoverText text="الغلاف" plainColor />
                  </span>
                </button>
              )}
              <span dir="ltr" className="text-white/85">
                Kandungan Lengkap ({allItems.length} Pelajaran Nahu)
              </span>
            </div>
            <h1 className="font-arabic-cover text-2xl sm:text-4xl font-extrabold tracking-tight">
              <ArabicHoverText text="فِهْرِسُ التَّيْسِيرِ فِي النَّحْوِ" plainColor />
            </h1>
          </div>
        </div>
      </section>

      {/* Filter Row */}
      <div className="flex flex-col-reverse md:flex-row md:items-center justify-between gap-3">
        <div
          dir="rtl"
          className="text-xs sm:text-sm font-semibold text-[#526058] tabular-nums whitespace-nowrap"
        >
          {filteredItems.length} / {allItems.length}{" "}
          <ArabicHoverText text="دَرْسٍ" />
        </div>

        <div
          dir="rtl"
          role="tablist"
          aria-label="Penapis pelajaran Nahu"
          className="flex flex-wrap items-center gap-2"
        >
          {filterTabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  soundEffects.tap();
                  setFilter(tab.id);
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? "bg-[#E9F4EF] border-[#059669]/45 text-[#047857] shadow-xs"
                    : "bg-white border-[#D1D5DB] text-[#1B2420] hover:border-[#059669]/50"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    active ? "bg-[#059669]" : tab.dotColor
                  }`}
                />
                <span>
                  <ArabicHoverText text={tab.label} />
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 12-Lesson Grid */}
      <div
        dir="rtl"
        className="grid grid-cols-1 lg:grid-cols-2 gap-4"
      >
        {filteredItems.map((item) => (
          <article
            key={item.key}
            className={`group w-full text-right bg-white rounded-2xl border-[1.5px] ${item.theme.border} p-3.5 flex flex-col sm:flex-row sm:items-center gap-3 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md`}
          >
            <button
              type="button"
              onClick={item.onOpen}
              className="flex items-center gap-3.5 flex-1 min-w-0 w-full text-right cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D6E52] rounded-xl"
            >
              {(() => {
                const ill = LESSON_ILLUSTRATION_MAP[item.lessonId];
                return (
                  <div className="relative w-24 h-[72px] sm:w-28 sm:h-[84px] rounded-xl overflow-hidden shrink-0 border border-[#E2E6DF] bg-[#F3F4EE] shadow-xs transition-transform duration-200 group-hover:scale-[1.03]">
                    {ill ? (
                      <img
                        src={ill.src}
                        alt={ill.alt}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className={`w-full h-full ${item.theme.badgeBg} text-white flex items-center justify-center`}>
                        <span className="font-arabic-cover text-2xl font-extrabold leading-none tabular-nums">
                          {toArabicDigits(item.order)}
                        </span>
                      </div>
                    )}
                    <span
                      className={`absolute top-1.5 right-1.5 w-6 h-6 rounded-md ${item.theme.badgeBg} text-white flex items-center justify-center font-arabic-cover text-xs font-extrabold shadow-xs tabular-nums`}
                    >
                      {toArabicDigits(item.order)}
                    </span>
                  </div>
                );
              })()}

              <div className="flex-1 min-w-0">
                <div className={`text-[11px] font-bold ${item.theme.kickerText}`}>
                  <ArabicHoverText text={item.kickerAr} />
                </div>
                <div className="font-arabic-cover text-lg sm:text-xl font-bold text-[#1B2420] leading-snug mt-0.5">
                  <ArabicHoverText text={item.titleAr} />
                </div>
                {showBm && (
                  <div dir="ltr" className="text-xs text-[#526058] text-right mt-0.5 line-clamp-1">
                    {item.titleBm}
                  </div>
                )}
              </div>
            </button>

            <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 sm:self-stretch shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E2E6DF]/70">
              <div className="pt-0.5">
                {item.doneCount > 0 ? (
                  <span
                    dir="ltr"
                    className={`inline-flex items-center gap-0.5 text-xs font-bold tabular-nums ${
                      item.isComplete ? "text-[#059669]" : "text-[#0D6E52]"
                    }`}
                  >
                    {item.isComplete && <Check className="w-3.5 h-3.5 shrink-0" />}
                    {item.doneCount}/{item.totalCount}
                  </span>
                ) : (
                  <ArrowLeft className="w-4 h-4 text-[#0D6E52] transition-transform duration-150 group-hover:-translate-x-0.5" />
                )}
              </div>

              <div dir="ltr" className="flex items-center gap-1">
                {(
                  [
                    { stage: "read", label: "Contoh" },
                    { stage: "rules", label: "Kaedah" },
                    { stage: "mindmap", label: "Peta Minda" },
                    { stage: "terms", label: "Istilah" },
                    { stage: "exercises", label: "Latihan" },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.stage}
                    type="button"
                    onClick={() => {
                      soundEffects.pageTurn();
                      onOpenLesson(item.lessonId, st.stage);
                    }}
                    className="px-2 py-1 rounded-md bg-[#F3F4EE] hover:bg-[#E9F4EF] text-[10px] font-semibold text-[#09523D] cursor-pointer transition-colors"
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
