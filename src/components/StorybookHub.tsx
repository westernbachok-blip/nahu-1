import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  ListOrdered,
  Network,
  Search,
  Shuffle,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from "lucide-react";
import { LESSONS } from "../data";
import { LESSON_ILLUSTRATION_MAP } from "../data/lessonIllustrations";
import { getLessonStars } from "../hooks/useProgress";
import type { ProgressState } from "../types/curriculum";
import type { TtsMode } from "../hooks/useArabicAudio";
import { soundEffects } from "../utils/soundEffects";
import { ClickableArabicText } from "./ClickableArabicText";
import { OverviewMentalMap } from "./OverviewMentalMap";
import { ArabicHoverText } from "./WordMeaningTooltip";

interface Props {
  progress: ProgressState;
  stats: {
    totalStars: number;
    totalPossibleStars: number;
    completedLessons: number;
    basicsCompleted: number;
    syntaxCompleted: number;
    totalExercisesDone: number;
    totalExercises: number;
  };
  sfxEnabled: boolean;
  onToggleSfx: () => void;
  onOpenLesson: (lessonId: number) => void;
  onOpenToc: () => void;
  onOpenQuickSearch?: () => void;
  onInspectWord: (word: string, context?: string) => void;
  playingId: string | null;
  onPlayArabic: (id: string, text: string, mode?: TtsMode) => void;
}

export function StorybookHub({
  progress,
  stats,
  sfxEnabled,
  onToggleSfx,
  onOpenLesson,
  onOpenToc,
  onOpenQuickSearch,
  onInspectWord,
  playingId,
  onPlayArabic,
}: Props) {
  const resumeLesson =
    LESSONS.find((l) => l.id === progress.lastLessonId) ?? LESSONS[0];
  const [formulaIdx, setFormulaIdx] = useState(0);
  const featuredLesson = LESSONS[formulaIdx % LESSONS.length];
  const featuredExample = featuredLesson.examples[0];
  const featuredAudioId = `hub-nahu-${featuredExample.id}`;
  const isFeaturedPlaying = playingId === featuredAudioId;

  return (
    <div className="space-y-12 animate-page-enter">
      {/* Hero Spread */}
      <section className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between bg-white border border-[#E2E6DF] rounded-2xl p-6 sm:p-8">
            <div className="space-y-4">
              <div className="text-xs font-medium text-[#526058]">
                Yayasan Islam Kelantan · Tingkatan 1 · Edisi Interaktif
              </div>
              <div
                dir="rtl"
                className="font-arabic-display text-3xl sm:text-4xl font-bold text-[#0D6E52]"
              >
                <ArabicHoverText text="التَّيْسِيرُ فِي النَّحْوِ" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1B2420] text-balance leading-tight">
                Kuasai Tatabahasa Arab melalui contoh, peta minda Al-Khulasah dan
                latihan interaktif.
              </h1>
              <p className="text-sm sm:text-base text-[#526058] leading-relaxed">
                Adaptasi lengkap 12 pelajaran buku teks rasmi YIK Tingkatan 1 —
                daripada pembahagian kalimat dan jenis kata kerja hingga
                Mubtada-Khabar, Fa&apos;il, Maf&apos;ul Bih, Harf Jar dan Zharaf.
              </p>
            </div>

            <div className="pt-6 mt-6 border-t border-[#E2E6DF] space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    soundEffects.pageTurn();
                    onOpenLesson(resumeLesson.id);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#E9F4EF] border border-[#0D6E52]/30 text-[#09523D] text-sm font-semibold hover:bg-[#DCEEE6] transition-colors cursor-pointer"
                >
                  <span>
                    Pelajaran {resumeLesson.id}: {resumeLesson.titleBm}
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEffects.tap();
                    onOpenToc();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-[#F3F4EE] text-[#1B2420] text-sm font-semibold hover:bg-[#E9F4EF] hover:text-[#0D6E52] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ListOrdered className="w-4 h-4" />
                  Isi Kandungan
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs font-semibold">
                {onOpenQuickSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEffects.tap();
                      onOpenQuickSearch();
                    }}
                    className="inline-flex items-center gap-1.5 text-[#0D6E52] hover:underline cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5" />
                    Cari Bab &amp; Kaedah (Ctrl+K)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    soundEffects.inspectWord();
                    onInspectWord("");
                  }}
                  className="inline-flex items-center gap-1.5 text-[#8A5A0F] hover:underline cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Makmal Analisis Kata &amp; I&apos;rab
                </button>
                <button
                  type="button"
                  onClick={onToggleSfx}
                  className="inline-flex items-center gap-1.5 text-[#526058] hover:text-[#1B2420] cursor-pointer"
                >
                  {sfxEnabled ? (
                    <Volume2 className="w-3.5 h-3.5 text-[#0D6E52]" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" />
                  )}
                  Kesan Bunyi: {sfxEnabled ? "Aktif" : "Senyap"}
                </button>
              </div>
            </div>
          </div>

          <OverviewMentalMap onOpenLesson={onOpenLesson} />
        </div>

        {/* 4-Column Progress Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E2E6DF] rounded-xl p-4 sm:p-5">
            <div className="text-xs text-[#526058]">Bintang Terkumpul</div>
            <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
              <span className="text-2xl font-bold text-[#C4841D]">
                {stats.totalStars}
              </span>
              <span className="text-sm text-[#526058]">
                / {stats.totalPossibleStars} bintang
              </span>
            </div>
          </div>
          <div className="bg-white border border-[#E2E6DF] rounded-xl p-4 sm:p-5">
            <div className="text-xs text-[#526058]">Pelajaran Nahu</div>
            <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
              <span className="text-2xl font-bold text-[#0D6E52]">
                {stats.completedLessons}
              </span>
              <span className="text-sm text-[#526058]">
                / {LESSONS.length} bab
              </span>
            </div>
          </div>
          <div className="bg-white border border-[#E2E6DF] rounded-xl p-4 sm:p-5">
            <div className="text-xs text-[#526058]">Latihan Interaktif</div>
            <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
              <span className="text-2xl font-bold text-[#1B2420]">
                {stats.totalExercisesDone}
              </span>
              <span className="text-sm text-[#526058]">
                / {stats.totalExercises} aktiviti
              </span>
            </div>
          </div>
          <div className="bg-white border border-[#E2E6DF] rounded-xl p-4 sm:p-5">
            <div className="text-xs text-[#526058]">Asas &amp; Ayat I&apos;rab</div>
            <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
              <span className="text-2xl font-bold text-[#0284C7]">
                {stats.basicsCompleted + stats.syntaxCompleted}
              </span>
              <span className="text-sm text-[#526058]">
                ({stats.basicsCompleted}/6 · {stats.syntaxCompleted}/6)
              </span>
            </div>
          </div>
        </div>

        {/* Interactive Featured Nahu Sentence Strip */}
        <div className="bg-[#FDF5E6] border border-[#E2E6DF] rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1.5 min-w-0">
            <div className="text-xs font-semibold text-[#8A5A0F] flex items-center gap-2">
              <BookOpen className="w-3.5 h-3.5" />
              Contoh Nahu Pilihan · Bab {featuredLesson.id}: {featuredLesson.titleBm}
            </div>
            <div dir="rtl" className="font-arabic-display text-2xl sm:text-3xl font-bold text-[#1B2420] text-right">
              <ClickableArabicText
                text={featuredExample.ar}
                contextSentence={featuredExample.ar}
                onInspectWord={onInspectWord}
              />
            </div>
            <p className="text-sm text-[#526058]">
              {featuredExample.bm}
              {featuredExample.grammarNoteBm && (
                <span className="ml-2 text-xs font-medium text-[#8A5A0F]">
                  · {featuredExample.grammarNoteBm}
                </span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                onPlayArabic(featuredAudioId, featuredExample.ar, "passage")
              }
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                isFeaturedPlaying
                  ? "bg-[#EBF6FC] border-[#0284C7]/35 text-[#0369A1] hover:bg-[#DCF0FA]"
                  : "bg-[#E9F4EF] border-[#0D6E52]/25 text-[#09523D] hover:bg-[#DCEEE6]"
              }`}
            >
              <Volume2 className="w-4 h-4" />
              {isFeaturedPlaying ? "Hentikan Bacaan" : "Dengar Contoh"}
            </button>
            <button
              type="button"
              onClick={() => {
                soundEffects.tap();
                setFormulaIdx((i) => (i + 1) % LESSONS.length);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-[#E2E6DF] text-xs font-semibold text-[#1B2420] hover:border-[#C4841D] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Shuffle className="w-3.5 h-3.5 text-[#C4841D]" />
              Tukar
            </button>
          </div>
        </div>
      </section>

      {/* All 12 Nahu Lessons Gallery */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-[#E2E6DF]">
          <div>
            <div className="text-xs font-medium text-[#526058]">
              Kurikulum Nahu Lengkap · 12 Pelajaran (ms. 1–54)
            </div>
            <h2 className="text-2xl font-bold text-[#1B2420] mt-1">
              Senarai 12 Pelajaran At-Taysir fi al-Nahwi
            </h2>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => {
                soundEffects.tap();
                onOpenToc();
              }}
              className="text-xs font-semibold text-[#0D6E52] hover:underline cursor-pointer"
            >
              Lihat Indeks Penuh →
            </button>
            <span
              dir="rtl"
              className="font-arabic-display text-2xl font-bold text-[#0D6E52]"
            >
              <ArabicHoverText text="فِهْرِسُ الدُّرُوسِ" />
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {LESSONS.map((lesson) => {
            const stars = getLessonStars(
              lesson.id,
              progress.lessons[lesson.id]
            );
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => {
                  soundEffects.pageTurn();
                  onOpenLesson(lesson.id);
                }}
                className="storybook-card text-left bg-white border border-[#E2E6DF] hover:border-[#0D6E52]/60 rounded-2xl overflow-hidden flex flex-col cursor-pointer group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D6E52]"
              >
                <div
                  className={`px-5 py-3.5 border-b border-[#E2E6DF] flex items-center justify-between gap-2 ${
                    lesson.section === "basics"
                      ? "bg-[#E9F4EF]/75"
                      : "bg-[#EBF6FC]/80"
                  }`}
                >
                  <span
                    className={`text-xs font-bold tabular-nums ${
                      lesson.section === "basics"
                        ? "text-[#09523D]"
                        : "text-[#0369A1]"
                    }`}
                  >
                    Pelajaran {lesson.id} · {lesson.pageRange}
                  </span>
                  <div
                    className="flex items-center gap-0.5 shrink-0"
                    aria-label={`${stars} daripada 3 bintang`}
                  >
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= stars
                            ? "fill-[#C4841D] text-[#C4841D]"
                            : "text-[#CBD5E1]"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {LESSON_ILLUSTRATION_MAP[lesson.id] && (
                  <div className="w-full aspect-[4/3] max-h-44 overflow-hidden bg-[#F3F4EE] border-b border-[#E2E6DF]">
                    <img
                      src={LESSON_ILLUSTRATION_MAP[lesson.id].src}
                      alt={LESSON_ILLUSTRATION_MAP[lesson.id].alt}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                )}

                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div
                      dir="rtl"
                      className="font-arabic-display text-2xl font-bold text-[#0D6E52] text-right leading-snug"
                    >
                      <ArabicHoverText text={lesson.titleAr} />
                    </div>
                    <h3 className="text-base font-bold text-[#1B2420] mt-1">
                      {lesson.id}. {lesson.titleBm}
                    </h3>
                    <p className="text-xs text-[#526058] mt-1 leading-relaxed">
                      {lesson.subtitleBm}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E2E6DF] flex items-center justify-between text-xs text-[#526058]">
                    <span className="inline-flex items-center gap-1.5">
                      <Network className="w-3.5 h-3.5 text-[#0D6E52]" />
                      {lesson.rules.length} kaedah · {lesson.exercises.length} latihan
                    </span>
                    <span className="font-semibold text-[#0D6E52] inline-flex items-center gap-1">
                      Belajar
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
