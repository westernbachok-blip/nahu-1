import { useCallback, useEffect, useMemo, useState } from "react";
import { LESSONS } from "../data";
import type { LessonProgress, ProgressState } from "../types/curriculum";
import { computeLessonStars } from "../utils/nahuScoring";

const STORAGE_KEY = "nahu_taysir_t1_progress_v1";

const DEFAULT_PROGRESS: ProgressState = {
  lessons: {},
  lastView: "home",
  lastLessonId: 1,
};

function loadProgress(): ProgressState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    const normalizedLessons: Record<number, LessonProgress> = {};
    if (parsed.lessons && typeof parsed.lessons === "object") {
      for (const [k, v] of Object.entries(parsed.lessons)) {
        const id = Number(k);
        if (!Number.isFinite(id) || !v || typeof v !== "object") continue;
        normalizedLessons[id] = {
          readingCompleted: Boolean((v as Partial<LessonProgress>).readingCompleted),
          termsExploredIds: Array.isArray((v as Partial<LessonProgress>).termsExploredIds)
            ? ((v as Partial<LessonProgress>).termsExploredIds as string[])
            : [],
          exerciseScores:
            (v as Partial<LessonProgress>).exerciseScores &&
            typeof (v as Partial<LessonProgress>).exerciseScores === "object"
              ? ((v as Partial<LessonProgress>).exerciseScores as Record<
                  string,
                  { correct: number; total: number }
                >)
              : {},
        };
      }
    }
    return {
      lessons: normalizedLessons,
      lastView: parsed.lastView ?? "home",
      lastLessonId:
        typeof parsed.lastLessonId === "number" ? parsed.lastLessonId : 1,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function getLessonStars(
  lessonId: number,
  lessonProgress?: LessonProgress
): number {
  const lesson = LESSONS.find((l) => l.id === lessonId);
  return computeLessonStars(lesson, lessonProgress);
}

export interface StudentBadge {
  id: string;
  titleBm: string;
  titleAr: string;
  descriptionBm: string;
  unlocked: boolean;
  progressLabel: string;
}

export function useProgress() {
  const [progress, setProgress] = useState<ProgressState>(loadProgress);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore quota errors in restricted sandboxes
    }
  }, [progress]);

  const markReadingComplete = useCallback((lessonId: number) => {
    setProgress((prev) => {
      const existing = prev.lessons[lessonId] ?? {
        readingCompleted: false,
        termsExploredIds: [],
        exerciseScores: {},
      };
      if (existing.readingCompleted) return prev;
      return {
        ...prev,
        lessons: {
          ...prev.lessons,
          [lessonId]: { ...existing, readingCompleted: true },
        },
      };
    });
  }, []);

  const markTermExplored = useCallback((lessonId: number, termId: string) => {
    setProgress((prev) => {
      const existing = prev.lessons[lessonId] ?? {
        readingCompleted: false,
        termsExploredIds: [],
        exerciseScores: {},
      };
      if (existing.termsExploredIds.includes(termId)) return prev;
      return {
        ...prev,
        lessons: {
          ...prev.lessons,
          [lessonId]: {
            ...existing,
            termsExploredIds: [...existing.termsExploredIds, termId],
          },
        },
      };
    });
  }, []);

  const recordExerciseScore = useCallback(
    (lessonId: number, exerciseId: string, correct: number, total: number) => {
      setProgress((prev) => {
        const existing = prev.lessons[lessonId] ?? {
          readingCompleted: false,
          termsExploredIds: [],
          exerciseScores: {},
        };
        const prevScore = existing.exerciseScores[exerciseId];
        const bestCorrect = prevScore
          ? Math.max(prevScore.correct, correct)
          : correct;
        return {
          ...prev,
          lessons: {
            ...prev.lessons,
            [lessonId]: {
              ...existing,
              exerciseScores: {
                ...existing.exerciseScores,
                [exerciseId]: { correct: bestCorrect, total },
              },
            },
          },
        };
      });
    },
    []
  );

  const setLastLocation = useCallback(
    (view: ProgressState["lastView"], lessonId?: number) => {
      setProgress((prev) => ({
        ...prev,
        lastView: view,
        lastLessonId: lessonId ?? prev.lastLessonId,
      }));
    },
    []
  );

  const resetProgress = useCallback(() => {
    setProgress(DEFAULT_PROGRESS);
  }, []);

  const stats = useMemo(() => {
    let totalStars = 0;
    let completedLessons = 0;
    let basicsCompleted = 0;
    let syntaxCompleted = 0;
    let totalTermsExplored = 0;
    let totalExercisesDone = 0;

    for (const lesson of LESSONS) {
      const lp = progress.lessons[lesson.id];
      totalStars += getLessonStars(lesson.id, lp);
      if (lp?.readingCompleted) {
        completedLessons += 1;
        if (lesson.section === "basics") basicsCompleted += 1;
        else syntaxCompleted += 1;
      }
      if (lp) {
        totalTermsExplored += lp.termsExploredIds.length;
        totalExercisesDone += Object.values(lp.exerciseScores).filter(
          (s) => s.correct > 0
        ).length;
      }
    }

    const totalPossibleStars = LESSONS.length * 3;
    const totalTerms = LESSONS.reduce((s, l) => s + l.terms.length, 0);
    const totalExercises = LESSONS.reduce((s, l) => s + l.exercises.length, 0);

    const badges: StudentBadge[] = [
      {
        id: "first-nahu",
        titleBm: "Langkah Pertama Nahu",
        titleAr: "البِدَايَةُ النَّحْوِيَّةُ",
        descriptionBm: "Lengkapkan kaedah dan contoh pertama dalam At-Taysir fi al-Nahwi.",
        unlocked: completedLessons >= 1,
        progressLabel: `${Math.min(completedLessons, 1)} / 1 bab`,
      },
      {
        id: "basics-master",
        titleBm: "Asas Kalimah & Isim",
        titleAr: "فَقِيهُ الْأَسَاسِيَّاتِ",
        descriptionBm: "Selesaikan keenam-enam pelajaran Bahagian 1 (Kalimah, Fi'il, Muzakkar, Dhamir & Bilangan).",
        unlocked: basicsCompleted >= 6,
        progressLabel: `${basicsCompleted} / 6 bab`,
      },
      {
        id: "syntax-master",
        titleBm: "Pakar Jumlah & I'rab",
        titleAr: "مَاهِرُ الْجُمْلَةِ وَالإِعْرَابِ",
        descriptionBm: "Selesaikan keenam-enam pelajaran Bahagian 2 (Jumlah, Mubtada, Fa'il, Maf'ul, Majrur & Zharaf).",
        unlocked: syntaxCompleted >= 6,
        progressLabel: `${syntaxCompleted} / 6 bab`,
      },
      {
        id: "term-explorer",
        titleBm: "Peneroka Istilah Nahu",
        titleAr: "مُتْقِنُ المُصْطَلَحَاتِ",
        descriptionBm: "Terokai sekurang-kurangnya 25 kad istilah tatabahasa dan kosa kata Arab.",
        unlocked: totalTermsExplored >= 25,
        progressLabel: `${Math.min(totalTermsExplored, 25)} / 25 istilah`,
      },
      {
        id: "exercise-champion",
        titleBm: "Juara Bengkel Latihan",
        titleAr: "بَطَلُ التَّمْرِينَاتِ",
        descriptionBm: "Selesaikan sekurang-kurangnya 20 aktiviti latihan tatabahasa interaktif.",
        unlocked: totalExercisesDone >= 20,
        progressLabel: `${Math.min(totalExercisesDone, 20)} / 20 latihan`,
      },
      {
        id: "taysir-scholar",
        titleBm: "Cendekiawan At-Taysir",
        titleAr: "عَالِمُ التَّيْسِيرِ",
        descriptionBm: "Kumpul sekurang-kurangnya 24 bintang merentasi semua 12 bab buku teks Nahu.",
        unlocked: totalStars >= 24,
        progressLabel: `${Math.min(totalStars, 24)} / 24 bintang`,
      },
    ];

    return {
      totalStars,
      totalPossibleStars,
      completedLessons,
      basicsCompleted,
      syntaxCompleted,
      totalTermsExplored,
      totalTerms,
      totalExercisesDone,
      totalExercises,
      badges,
    };
  }, [progress]);

  return {
    progress,
    stats,
    markReadingComplete,
    markTermExplored,
    recordExerciseScore,
    setLastLocation,
    resetProgress,
  };
}
