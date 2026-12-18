import { useState } from "react";
import { Award, CheckCircle2, RotateCcw, Star } from "lucide-react";
import { LESSONS } from "../data";
import { getLessonStars, type StudentBadge } from "../hooks/useProgress";
import type { ProgressState } from "../types/curriculum";
import { ArabicHoverText } from "./WordMeaningTooltip";

interface Props {
  progress: ProgressState;
  stats: {
    totalStars: number;
    totalPossibleStars: number;
    completedLessons: number;
    totalTermsExplored: number;
    totalTerms: number;
    totalExercisesDone: number;
    totalExercises: number;
    badges: StudentBadge[];
  };
  onOpenLesson: (lessonId: number) => void;
  onResetProgress: () => void;
}

export function AchievementsView({
  progress,
  stats,
  onOpenLesson,
  onResetProgress,
}: Props) {
  const [confirmingReset, setConfirmingReset] = useState(false);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-white border border-[#E2E6DF] rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#526058]">
            Rekod Pembelajaran Tempatan
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1B2420] mt-1">
            Pencapaian &amp; Lencana Pelajar
          </h1>
          <p className="text-sm text-[#526058] mt-1">
            Kumpul bintang daripada setiap pelajaran Nahu dan selesaikan bengkel
            latihan untuk membuka semua lencana penguasaan.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {!confirmingReset ? (
            <button
              type="button"
              onClick={() => setConfirmingReset(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E6DF] text-xs font-semibold text-[#526058] hover:text-[#C83E37] hover:border-[#C83E37]/40 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Tetapkan Semula Rekod
            </button>
          ) : (
            <div className="flex items-center gap-2 p-2 rounded-xl bg-[#FCEEEC] border border-[#C83E37]/40">
              <span className="text-xs font-medium text-[#991B1B] px-1">
                Padam semua rekod?
              </span>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmingReset(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#C83E37] text-white text-xs font-semibold cursor-pointer"
              >
                Ya, Padam
              </button>
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className="px-3 py-1.5 rounded-lg bg-white text-[#1B2420] text-xs font-semibold cursor-pointer"
              >
                Batal
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Overall KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E6DF] rounded-xl p-5">
          <div className="text-xs text-[#526058]">Jumlah Bintang</div>
          <div className="mt-1 text-2xl font-bold text-[#C4841D] tabular-nums">
            {stats.totalStars} / {stats.totalPossibleStars}
          </div>
        </div>
        <div className="bg-white border border-[#E2E6DF] rounded-xl p-5">
          <div className="text-xs text-[#526058]">Pelajaran Nahu Selesai</div>
          <div className="mt-1 text-2xl font-bold text-[#0D6E52] tabular-nums">
            {stats.completedLessons} / {LESSONS.length}
          </div>
        </div>
        <div className="bg-white border border-[#E2E6DF] rounded-xl p-5">
          <div className="text-xs text-[#526058]">Aktiviti Latihan</div>
          <div className="mt-1 text-2xl font-bold text-[#0D6E52] tabular-nums">
            {stats.totalExercisesDone} / {stats.totalExercises}
          </div>
        </div>
        <div className="bg-white border border-[#E2E6DF] rounded-xl p-5">
          <div className="text-xs text-[#526058]">Istilah Nahu Diterokai</div>
          <div className="mt-1 text-2xl font-bold text-[#1B2420] tabular-nums">
            {stats.totalTermsExplored} / {stats.totalTerms}
          </div>
        </div>
      </div>

      {/* Badges Shelf */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[#1B2420]">
          Lencana Kecemerlangan (
          {stats.badges.filter((b) => b.unlocked).length} /{" "}
          {stats.badges.length})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {stats.badges.map((badge) => (
            <div
              key={badge.id}
              className={`p-5 rounded-2xl border flex items-start gap-4 ${
                badge.unlocked
                  ? "bg-[#FDF5E6] border-[#C4841D]"
                  : "bg-white border-[#E2E6DF] opacity-85"
              }`}
            >
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                  badge.unlocked
                    ? "bg-[#C4841D] text-white"
                    : "bg-[#F3F4EE] text-[#526058]"
                }`}
              >
                <Award className="w-6 h-6" />
              </div>
              <div className="space-y-1 min-w-0">
                <div
                  dir="rtl"
                  className="font-arabic-display text-lg font-bold text-[#0D6E52]"
                >
                  <ArabicHoverText text={badge.titleAr} />
                </div>
                <div className="text-sm font-bold text-[#1B2420]">
                  {badge.titleBm}
                </div>
                <p className="text-xs text-[#526058] leading-relaxed">
                  {badge.descriptionBm}
                </p>
                <div className="pt-1 text-xs font-semibold tabular-nums text-[#8A5A0F] inline-flex items-center gap-1">
                  {badge.unlocked && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0D6E52]" />
                  )}
                  {badge.unlocked ? "Dibuka" : badge.progressLabel}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Per-Lesson Mastery Table */}
      <section className="bg-white border border-[#E2E6DF] rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-[#E2E6DF]">
          <h2 className="text-lg font-bold text-[#1B2420]">
            Kemajuan Setiap Pelajaran Nahu
          </h2>
        </div>
        <div className="divide-y divide-[#E2E6DF]">
          {LESSONS.map((lesson) => {
            const lp = progress.lessons[lesson.id];
            const stars = getLessonStars(lesson.id, lp);
            const exDone = lp
              ? Object.values(lp.exerciseScores).filter((s) => s.correct > 0)
                  .length
              : 0;
            return (
              <div
                key={lesson.id}
                className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-baseline gap-3">
                  <span className="text-xs font-semibold text-[#526058] tabular-nums w-6">
                    {lesson.id}.
                  </span>
                  <div>
                    <div className="text-sm font-bold text-[#1B2420]">
                      {lesson.titleBm}{" "}
                      <span
                        dir="rtl"
                        className="font-arabic text-lg text-[#0D6E52] mr-2"
                      >
                        (<ArabicHoverText text={lesson.titleAr} />)
                      </span>
                    </div>
                    <div className="text-xs text-[#526058] tabular-nums">
                      Kaedah: {lp?.readingCompleted ? "Selesai" : "Belum"} ·
                      Latihan: {exDone}/{lesson.exercises.length} · Istilah:{" "}
                      {lp?.termsExploredIds.length ?? 0}/{lesson.terms.length}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${
                          s <= stars
                            ? "fill-[#C4841D] text-[#C4841D]"
                            : "text-[#D4DBD5]"
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenLesson(lesson.id)}
                    className="px-3 py-1.5 rounded-lg bg-[#E9F4EF] border border-[#0D6E52]/25 text-[#09523D] text-xs font-semibold hover:bg-[#DCEEE6] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Buka Bab
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
