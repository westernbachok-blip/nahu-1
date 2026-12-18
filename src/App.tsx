import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { AlertCircle, Loader2, X } from "lucide-react";
import { LESSONS } from "./data";
import { useArabicAudio } from "./hooks/useArabicAudio";
import { useProgress } from "./hooks/useProgress";
import { isSfxEnabled, setSfxEnabled, soundEffects } from "./utils/soundEffects";
import { BookCoverPage } from "./components/BookCoverPage";
import type { LessonInitialStage } from "./components/TableOfContents";
import { CelebrationBurst } from "./components/CelebrationBurst";
import { WordMeaningTooltipHost } from "./components/WordMeaningTooltip";

const StorybookHub = lazy(() =>
  import("./components/StorybookHub").then((m) => ({ default: m.StorybookHub }))
);
const TableOfContents = lazy(() =>
  import("./components/TableOfContents").then((m) => ({
    default: m.TableOfContents,
  }))
);
const LessonWorkspace = lazy(() =>
  import("./components/LessonWorkspace").then((m) => ({
    default: m.LessonWorkspace,
  }))
);
const AchievementsView = lazy(() =>
  import("./components/AchievementsView").then((m) => ({
    default: m.AchievementsView,
  }))
);
const ArabicWordAnalyzer = lazy(() =>
  import("./components/ArabicWordAnalyzer").then((m) => ({
    default: m.ArabicWordAnalyzer,
  }))
);
const QuickJumpModal = lazy(() =>
  import("./components/QuickJumpModal").then((m) => ({
    default: m.QuickJumpModal,
  }))
);

type AppView = "cover" | "home" | "toc" | "lesson" | "achievements";

function getInitialView(): AppView {
  if (typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search);
    if (params.get("autostart") === "1") {
      return "home";
    }
  }
  return "cover";
}

export default function App() {
  const {
    progress,
    stats,
    markReadingComplete,
    markTermExplored,
    recordExerciseScore,
    setLastLocation,
    resetProgress,
  } = useProgress();

  const {
    playingId,
    loadingId,
    sequenceActiveId,
    sequenceItemId,
    sequencePauseSeconds,
    error: audioError,
    playbackRate,
    setPlaybackRate,
    isLooping,
    setIsLooping,
    currentTime: audioCurrentTime,
    duration: audioDuration,
    playArabic,
    playSequence,
    stop: stopAudio,
    clearError,
  } = useArabicAudio();

  const [view, setView] = useState<AppView>(getInitialView);
  const [activeLessonId, setActiveLessonId] = useState<number>(
    progress.lastLessonId || 1
  );
  const [lessonInitialStage, setLessonInitialStage] =
    useState<LessonInitialStage>("read");

  const [sfxOn, setSfxOn] = useState<boolean>(() => isSfxEnabled());
  const [celebrationMsg, setCelebrationMsg] = useState<string | null>(null);

  const [analyzedWord, setAnalyzedWord] = useState<string | null>(null);
  const [analyzedContext, setAnalyzedContext] = useState<string>("");
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);

  useEffect(() => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const prefetch = () => {
      void import("./components/StorybookHub");
    };
    if (win.requestIdleCallback) {
      const id = win.requestIdleCallback(prefetch, { timeout: 1200 });
      return () => win.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(prefetch, 400);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuickSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const activeLesson =
    LESSONS.find((l) => l.id === activeLessonId) ?? LESSONS[0];

  const handleToggleSfx = () => {
    const next = !sfxOn;
    setSfxOn(next);
    setSfxEnabled(next);
    if (next) soundEffects.tap();
  };

  const handleInspectWord = useCallback((word: string, contextSentence = "") => {
    setAnalyzedWord(word);
    setAnalyzedContext(contextSentence);
  }, []);

  const handleCelebrate = useCallback((message: string) => {
    setCelebrationMsg(message);
  }, []);

  const navigateCover = () => {
    soundEffects.tap();
    stopAudio();
    setAnalyzedWord(null);
    setView("cover");
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const navigateHome = () => {
    soundEffects.tap();
    stopAudio();
    setAnalyzedWord(null);
    setView("home");
    setLastLocation("home");
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const navigateToc = () => {
    soundEffects.tap();
    stopAudio();
    setAnalyzedWord(null);
    setView("toc");
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const navigateLesson = (
    lessonId: number,
    stage: LessonInitialStage = "read"
  ) => {
    stopAudio();
    setAnalyzedWord(null);
    setActiveLessonId(lessonId);
    setLessonInitialStage(stage);
    setView("lesson");
    setLastLocation("lesson", lessonId);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const navigateAchievements = () => {
    soundEffects.tap();
    stopAudio();
    setAnalyzedWord(null);
    setView("achievements");
    setLastLocation("achievements");
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const handleResume = () => {
    soundEffects.pageTurn();
    navigateLesson(progress.lastLessonId || 1, "read");
  };

  if (view === "cover") {
    return (
      <>
        <BookCoverPage
          onStart={() => {
            setAnalyzedWord(null);
            setView("home");
            setLastLocation("home");
            window.scrollTo({ top: 0, behavior: "auto" });
          }}
        />
        <WordMeaningTooltipHost />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBFBF8] text-[#1B2420] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#FBFBF8]/95 backdrop-blur-sm border-b border-[#E2E6DF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Wordmark */}
          <button
            type="button"
            onClick={navigateCover}
            className="text-lg font-bold tracking-tight text-[#0D6E52] whitespace-nowrap shrink-0 cursor-pointer"
          >
            At-Taysir fi al-Nahwi
          </button>

          {/* Zone 2: 4 clean single-line text nav links */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            <button
              type="button"
              onClick={navigateHome}
              className={`py-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                view === "home"
                  ? "text-[#0D6E52] font-semibold border-b-2 border-[#0D6E52]"
                  : "text-[#526058] hover:text-[#1B2420]"
              }`}
            >
              Utama
            </button>
            <button
              type="button"
              onClick={navigateToc}
              className={`py-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                view === "toc"
                  ? "text-[#0D6E52] font-semibold border-b-2 border-[#0D6E52]"
                  : "text-[#526058] hover:text-[#1B2420]"
              }`}
            >
              Isi Kandungan
            </button>
            <button
              type="button"
              onClick={() => navigateLesson(activeLessonId, "read")}
              className={`py-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                view === "lesson"
                  ? "text-[#0D6E52] font-semibold border-b-2 border-[#0D6E52]"
                  : "text-[#526058] hover:text-[#1B2420]"
              }`}
            >
              Pelajaran Nahu
            </button>
            <button
              type="button"
              onClick={navigateAchievements}
              className={`py-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                view === "achievements"
                  ? "text-[#0D6E52] font-semibold border-b-2 border-[#0D6E52]"
                  : "text-[#526058] hover:text-[#1B2420]"
              }`}
            >
              Pencapaian
            </button>
          </nav>

          {/* Zone 3: 1 Primary CTA Button */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleResume}
              className="px-4 py-2 rounded-xl bg-[#E9F4EF] border border-[#0D6E52]/30 text-[#09523D] text-xs sm:text-sm font-semibold hover:bg-[#DCEEE6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Sambung Belajar
            </button>
          </div>
        </div>

        {/* Mobile Compact Nav Row */}
        <div className="md:hidden border-t border-[#E2E6DF] px-3 py-2 flex items-center justify-around text-xs font-semibold">
          <button
            type="button"
            onClick={navigateHome}
            className={`px-1.5 py-1 cursor-pointer whitespace-nowrap ${
              view === "home" ? "text-[#0D6E52]" : "text-[#526058]"
            }`}
          >
            Utama
          </button>
          <button
            type="button"
            onClick={navigateToc}
            className={`px-1.5 py-1 cursor-pointer whitespace-nowrap ${
              view === "toc" ? "text-[#0D6E52]" : "text-[#526058]"
            }`}
          >
            Kandungan
          </button>
          <button
            type="button"
            onClick={() => navigateLesson(activeLessonId, "read")}
            className={`px-1.5 py-1 cursor-pointer whitespace-nowrap ${
              view === "lesson" ? "text-[#0D6E52]" : "text-[#526058]"
            }`}
          >
            Pelajaran
          </button>
          <button
            type="button"
            onClick={navigateAchievements}
            className={`px-1.5 py-1 cursor-pointer whitespace-nowrap ${
              view === "achievements" ? "text-[#0D6E52]" : "text-[#526058]"
            }`}
          >
            Pencapaian
          </button>
        </div>
      </header>

      {/* Audio Error Toast Banner */}
      {audioError && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="p-3.5 rounded-xl bg-[#FCEEEC] border border-[#C83E37]/40 text-sm text-[#991B1B] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{audioError}</span>
            </div>
            <button
              type="button"
              onClick={clearError}
              className="p-1 rounded-lg hover:bg-white/60 cursor-pointer"
              aria-label="Tutup amaran"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <Suspense
          fallback={
            <div className="py-20 flex items-center justify-center gap-2 text-sm text-[#526058]">
              <Loader2 className="w-5 h-5 animate-spin text-[#0D6E52]" />
              <span>Memuatkan halaman...</span>
            </div>
          }
        >
          {view === "home" && (
            <StorybookHub
              progress={progress}
              stats={stats}
              sfxEnabled={sfxOn}
              onToggleSfx={handleToggleSfx}
              onOpenLesson={(id) => navigateLesson(id, "read")}
              onOpenToc={navigateToc}
              onOpenQuickSearch={() => setQuickSearchOpen(true)}
              onInspectWord={handleInspectWord}
              playingId={playingId}
              onPlayArabic={playArabic}
            />
          )}

          {view === "toc" && (
            <TableOfContents
              progress={progress}
              onOpenLesson={navigateLesson}
              onOpenCover={navigateCover}
              onOpenQuickSearch={() => setQuickSearchOpen(true)}
              onOpenAnalyzer={(w) => handleInspectWord(w ?? "", "")}
              playingId={playingId}
              onPlayArabic={playArabic}
            />
          )}

          {view === "lesson" && (
            <LessonWorkspace
              key={activeLesson.id}
              lesson={activeLesson}
              initialStage={lessonInitialStage}
              lessonProgress={progress.lessons[activeLesson.id]}
              onSelectLesson={(id) => navigateLesson(id, "read")}
              onOpenQuickSearch={() => setQuickSearchOpen(true)}
              onMarkReadingComplete={markReadingComplete}
              onMarkTermExplored={markTermExplored}
              onRecordExerciseScore={recordExerciseScore}
              playingId={playingId}
              loadingId={loadingId}
              sequenceActiveId={sequenceActiveId}
              sequenceItemId={sequenceItemId}
              sequencePauseSeconds={sequencePauseSeconds}
              playbackRate={playbackRate}
              isLooping={isLooping}
              audioCurrentTime={audioCurrentTime}
              audioDuration={audioDuration}
              onSetPlaybackRate={setPlaybackRate}
              onToggleLoop={() => setIsLooping((l) => !l)}
              onPlayArabic={playArabic}
              onPlaySequence={playSequence}
              onStopAudio={stopAudio}
              onInspectWord={handleInspectWord}
              onCelebrate={handleCelebrate}
            />
          )}

          {view === "achievements" && (
            <AchievementsView
              progress={progress}
              stats={stats}
              onOpenLesson={(id) => navigateLesson(id, "read")}
              onResetProgress={resetProgress}
            />
          )}
        </Suspense>
      </main>

      <footer className="border-t border-[#E2E6DF] bg-white py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#526058]">
          <span>
            Adaptasi interaktif buku teks At-Taysir fi al-Nahwi Tahun 1 (YIK)
          </span>
          <span>
            Kemajuan pembelajaran disimpan secara automatik pada peranti ini.
          </span>
        </div>
      </footer>

      {analyzedWord !== null && (
        <Suspense fallback={null}>
          <ArabicWordAnalyzer
            word={analyzedWord}
            contextSentence={analyzedContext}
            onClose={() => setAnalyzedWord(null)}
            onInspectWord={handleInspectWord}
          />
        </Suspense>
      )}

      {quickSearchOpen && (
        <Suspense fallback={null}>
          <QuickJumpModal
            isOpen={quickSearchOpen}
            onClose={() => setQuickSearchOpen(false)}
            onOpenLesson={navigateLesson}
            onInspectWord={handleInspectWord}
          />
        </Suspense>
      )}

      {celebrationMsg && (
        <CelebrationBurst
          active={Boolean(celebrationMsg)}
          message={celebrationMsg}
          onDone={() => setCelebrationMsg(null)}
        />
      )}

      <WordMeaningTooltipHost />
    </div>
  );
}
