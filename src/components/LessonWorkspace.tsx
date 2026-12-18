import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Languages,
  Loader2,
  Network,
  Puzzle,
  Repeat,
  ScrollText,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from "lucide-react";
import { LESSONS } from "../data";
import { getSentenceWordTimings } from "../data/lessonWordTimings";
import type { LessonProgress, NahuLesson } from "../types/curriculum";
import type {
  PlaySequenceOptions,
  SequenceAudioItem,
  TtsMode,
} from "../hooks/useArabicAudio";
import { getLessonStars } from "../hooks/useProgress";
import { soundEffects } from "../utils/soundEffects";
import { ClickableArabicText } from "./ClickableArabicText";
import { TashkeelLegend } from "./ColoredTashkeelText";
import { NahuHeroBanner, NahuRuleStage } from "./NahuRuleStage";
import { NahuMindMapStage } from "./NahuMindMapStage";
import { ExerciseWorkbench } from "./ExerciseWorkbench";
import {
  ReadingSpotlightModal,
  type ReadingSpotlightData,
} from "./ReadingSpotlightModal";
import { SentenceIllustration } from "./SentenceIllustration";
import type { LessonInitialStage } from "./TableOfContents";
import { ArabicHoverText } from "./WordMeaningTooltip";

interface Props {
  lesson: NahuLesson;
  initialStage?: LessonInitialStage;
  lessonProgress?: LessonProgress;
  onSelectLesson: (lessonId: number) => void;
  onOpenQuickSearch?: () => void;
  onMarkReadingComplete: (lessonId: number) => void;
  onMarkTermExplored: (lessonId: number, termId: string) => void;
  onRecordExerciseScore: (
    lessonId: number,
    exerciseId: string,
    correct: number,
    total: number
  ) => void;
  playingId: string | null;
  loadingId: string | null;
  sequenceActiveId: string | null;
  sequenceItemId: string | null;
  sequencePauseSeconds: number;
  playbackRate: number;
  isLooping: boolean;
  audioCurrentTime: number;
  audioDuration: number;
  onSetPlaybackRate: (rate: number) => void;
  onToggleLoop: () => void;
  onPlayArabic: (id: string, text: string, mode?: TtsMode) => void;
  onPlaySequence: (
    groupId: string,
    items: SequenceAudioItem[],
    options?: PlaySequenceOptions
  ) => void;
  onStopAudio: () => void;
  onInspectWord: (word: string, contextSentence?: string) => void;
  onCelebrate: (message: string) => void;
}

export function LessonWorkspace({
  lesson,
  initialStage = "read",
  lessonProgress,
  onSelectLesson,
  onMarkReadingComplete,
  onMarkTermExplored,
  onRecordExerciseScore,
  playingId,
  loadingId,
  sequenceActiveId,
  sequenceItemId,
  sequencePauseSeconds,
  playbackRate,
  isLooping,
  audioCurrentTime,
  audioDuration,
  onSetPlaybackRate,
  onToggleLoop,
  onPlayArabic,
  onPlaySequence,
  onStopAudio,
  onInspectWord,
  onCelebrate,
}: Props) {
  const [stage, setStage] = useState<LessonInitialStage>(initialStage);
  const [stageMenuOpen, setStageMenuOpen] = useState(false);
  const stageMenuRef = useRef<HTMLDivElement>(null);
  const [showTranslation, setShowTranslation] = useState(true);
  const [manualSpotlightExId, setManualSpotlightExId] = useState<string | null>(
    null
  );

  useEffect(() => {
    setStage(initialStage);
    setStageMenuOpen(false);
    setManualSpotlightExId(null);
  }, [initialStage, lesson.id]);

  useEffect(() => {
    if (!stageMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        stageMenuRef.current &&
        !stageMenuRef.current.contains(e.target as Node)
      ) {
        setStageMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setStageMenuOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [stageMenuOpen]);

  const stageOptions: {
    id: LessonInitialStage;
    label: string;
    shortLabel: string;
    icon: typeof BookOpen;
  }[] = [
    {
      id: "read",
      label: `1. Contoh (اقرأ · ${lesson.examples.length})`,
      shortLabel: "Contoh",
      icon: BookOpen,
    },
    {
      id: "rules",
      label: `2. Kaedah (القواعد · ${lesson.rules.length})`,
      shortLabel: "Kaedah",
      icon: ScrollText,
    },
    {
      id: "mindmap",
      label: "3. Peta Minda (الخلاصة)",
      shortLabel: "Peta Minda",
      icon: Network,
    },
    {
      id: "terms",
      label: `4. Istilah (${lesson.terms.length})`,
      shortLabel: "Istilah",
      icon: Sparkles,
    },
    {
      id: "exercises",
      label: `5. Bengkel Latihan (${lesson.exercises.length})`,
      shortLabel: "Latihan",
      icon: Puzzle,
    },
  ];
  const activeStageOption =
    stageOptions.find((opt) => opt.id === stage) ?? stageOptions[0];
  const ActiveStageIcon = activeStageOption.icon;

  const stars = getLessonStars(lesson.id, lessonProgress);
  const karaokeGroupId = `lesson-karaoke-${lesson.id}`;
  const isKaraokePlaying = sequenceActiveId === karaokeGroupId;

  const prevLesson = LESSONS.find((l) => l.id === lesson.id - 1);
  const nextLesson = LESSONS.find((l) => l.id === lesson.id + 1);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.altKey && e.key === "ArrowLeft" && prevLesson) {
        soundEffects.pageTurn();
        onStopAudio();
        onSelectLesson(prevLesson.id);
      } else if (e.altKey && e.key === "ArrowRight" && nextLesson) {
        soundEffects.pageTurn();
        onStopAudio();
        onSelectLesson(nextLesson.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prevLesson, nextLesson, onSelectLesson, onStopAudio]);

  const handlePlayKaraoke = () => {
    setManualSpotlightExId(null);
    const items: SequenceAudioItem[] = lesson.examples.map((ex) => ({
      id: `sent-${ex.id}`,
      text: ex.ar,
      mode: "passage",
    }));
    onPlaySequence(karaokeGroupId, items, { pauseBetweenMs: 3500 });
  };

  const handleManualPlayExample = (exId: string, exAr: string) => {
    setManualSpotlightExId(exId);
    onPlayArabic(`sent-${exId}`, exAr, "passage");
  };

  const activeSequenceItemId = sequenceItemId ?? playingId;
  const sequenceExIdx = isKaraokePlaying
    ? lesson.examples.findIndex((ex) => activeSequenceItemId === `sent-${ex.id}`)
    : -1;
  const manualExIdx =
    !isKaraokePlaying && manualSpotlightExId
      ? lesson.examples.findIndex((ex) => ex.id === manualSpotlightExId)
      : -1;

  const activeSpotlightIdx = sequenceExIdx >= 0 ? sequenceExIdx : manualExIdx;
  const activeSpotlightEx =
    activeSpotlightIdx >= 0 ? lesson.examples[activeSpotlightIdx] : null;
  const spotlightMode: "manual" | "sequence" =
    sequenceExIdx >= 0 ? "sequence" : "manual";

  const spotlightData: ReadingSpotlightData | null = activeSpotlightEx
    ? {
        id: `sent-${activeSpotlightEx.id}`,
        badgeLabel: `Pelajaran ${lesson.id} · Contoh ${activeSpotlightIdx + 1} daripada ${lesson.examples.length}`,
        titleAr: lesson.titleAr,
        arabicText: activeSpotlightEx.ar,
        translationBm: showTranslation ? activeSpotlightEx.bm : undefined,
        wordTimings: getSentenceWordTimings(activeSpotlightEx.id),
        illustrationId: activeSpotlightEx.id,
        illustrationAlt: activeSpotlightEx.bm,
      }
    : null;

  return (
    <div className="space-y-6 animate-page-enter">
      {/* Lesson Header Card */}
      <div className="bg-white border border-[#E2E6DF] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-3">
              <h1 className="text-xl sm:text-2xl font-bold text-[#1B2420]">
                Pelajaran {lesson.id}: {lesson.titleBm}
              </h1>
              <span
                dir="rtl"
                className="font-arabic-display text-2xl sm:text-3xl font-bold text-[#0D6E52]"
              >
                <ArabicHoverText text={lesson.titleAr} />
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#FBFBF8] border border-[#E2E6DF]"
              aria-label={`${stars} daripada 3 bintang`}
            >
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

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!prevLesson}
                onClick={() => {
                  if (!prevLesson) return;
                  soundEffects.pageTurn();
                  onStopAudio();
                  onSelectLesson(prevLesson.id);
                }}
                aria-label="Pelajaran sebelumnya"
                className="w-9 h-9 rounded-xl border border-[#E2E6DF] bg-white flex items-center justify-center text-[#1B2420] hover:border-[#0D6E52] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={!nextLesson}
                onClick={() => {
                  if (!nextLesson) return;
                  soundEffects.pageTurn();
                  onStopAudio();
                  onSelectLesson(nextLesson.id);
                }}
                aria-label="Pelajaran seterusnya"
                className="w-9 h-9 rounded-xl border border-[#E2E6DF] bg-white flex items-center justify-center text-[#1B2420] hover:border-[#0D6E52] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Stage Switcher + Quick Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E2E6DF]">
          {/* Stage Tabs + Compact Dropdown */}
          <div className="flex flex-wrap items-center gap-2">
            <div ref={stageMenuRef} className="relative sm:hidden">
              <button
                type="button"
                onClick={() => setStageMenuOpen((o) => !o)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#E9F4EF] border border-[#0D6E52]/30 text-[#09523D] text-xs font-semibold cursor-pointer"
              >
                <ActiveStageIcon className="w-4 h-4" />
                <span>{activeStageOption.label}</span>
                <ChevronDown className="w-4 h-4" />
              </button>
              {stageMenuOpen && (
                <div className="absolute left-0 top-full mt-1.5 w-72 bg-white border border-[#E2E6DF] rounded-xl shadow-lg p-1.5 z-20 space-y-1">
                  {stageOptions.map((opt) => {
                    const Icon = opt.icon;
                    const active = stage === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          soundEffects.tap();
                          setStage(opt.id);
                          setStageMenuOpen(false);
                        }}
                        className={`w-full px-3 py-2 rounded-lg text-left text-xs font-semibold flex items-center gap-2 cursor-pointer ${
                          active
                            ? "bg-[#E9F4EF] text-[#09523D]"
                            : "text-[#1B2420] hover:bg-[#F3F4EE]"
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="hidden sm:flex flex-wrap items-center gap-1.5 p-1 bg-[#F3F4EE] rounded-xl border border-[#E2E6DF]">
              {stageOptions.map((opt) => {
                const Icon = opt.icon;
                const active = stage === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      soundEffects.tap();
                      setStage(opt.id);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? "bg-[#E9F4EF] border border-[#0D6E52]/30 text-[#09523D] shadow-xs"
                        : "text-[#526058] hover:text-[#1B2420]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* STAGE 1: Contoh (اقرأ) */}
      {stage === "read" && (
        <div className="space-y-6">
          <NahuHeroBanner lesson={lesson} />
          <div className="bg-white border border-[#E2E6DF] rounded-2xl p-5 sm:p-6 space-y-5">
                {/* Audio & Translation Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2E6DF]">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handlePlayKaraoke}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isKaraokePlaying
                          ? "bg-[#EBF6FC] border-[#0284C7]/35 text-[#0369A1] hover:bg-[#DCF0FA]"
                          : "bg-[#E9F4EF] border-[#0D6E52]/25 text-[#09523D] hover:bg-[#DCEEE6]"
                      }`}
                    >
                      {isKaraokePlaying ? (
                        <VolumeX className="w-4 h-4" />
                      ) : (
                        <Volume2 className="w-4 h-4" />
                      )}
                      <span>
                        {isKaraokePlaying
                          ? sequencePauseSeconds > 0
                            ? `Hentikan (Seterusnya ${sequencePauseSeconds}s)`
                            : "Hentikan Bacaan"
                          : "Bacaan Contoh Berpandu"}
                      </span>
                    </button>

                    <div className="inline-flex items-center p-1 rounded-xl bg-[#F3F4EE] border border-[#E2E6DF]">
                      {(
                        [
                          { rate: 0.75, label: "0.75x" },
                          { rate: 0.85, label: "Perlahan" },
                          { rate: 1.0, label: "Normal" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.rate}
                          type="button"
                          onClick={() => {
                            soundEffects.tap();
                            onSetPlaybackRate(opt.rate);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer tabular-nums ${
                            playbackRate === opt.rate
                              ? "bg-white text-[#1B2420] shadow-xs"
                              : "text-[#526058]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        soundEffects.tap();
                        onToggleLoop();
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                        isLooping
                          ? "bg-[#FDF5E6] border-[#C4841D] text-[#8A5A0F]"
                          : "bg-white border-[#E2E6DF] text-[#526058] hover:text-[#1B2420]"
                      }`}
                    >
                      <Repeat className="w-3.5 h-3.5" />
                      {isLooping ? "Ulang: Aktif" : "Ulang"}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      soundEffects.tap();
                      setShowTranslation((v) => !v);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                      showTranslation
                        ? "bg-[#E9F4EF] border-[#0D6E52]/40 text-[#09523D]"
                        : "bg-white border-[#E2E6DF] text-[#526058]"
                    }`}
                  >
                    <Languages className="w-3.5 h-3.5" />
                    {showTranslation ? "Terjemahan: Buka" : "Terjemahan: Tutup"}
                  </button>
                </div>

                {/* Examples Header */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-[#526058]">
                      Ketik ikon audio untuk mendengar contoh atau ketik perkataan Arab untuk melihat I&apos;rab
                    </span>
                    <span
                      dir="rtl"
                      className="font-arabic-display text-lg font-bold text-[#1B2420]"
                    >
                      <ArabicHoverText text="اِقْرَأِ الْأَمْثِلَةَ:" />
                    </span>
                  </div>
                  <TashkeelLegend className="px-3 py-2 rounded-xl bg-[#FBFBF8] border border-[#E2E6DF]" />
                </div>

                {/* Example Sentences */}
                <div className="space-y-3.5">
                  {lesson.examples.map((ex, idx) => {
                    const sId = `sent-${ex.id}`;
                    const isPlaying = playingId === sId;
                    const isLoading = loadingId === sId;
                    const wordTimings = getSentenceWordTimings(ex.id);

                    return (
                      <div
                        key={ex.id}
                        className={`p-4 rounded-xl border transition-all ${
                          isPlaying
                            ? "bg-[#EBF6FC] border-[#0284C7] shadow-xs"
                            : "bg-[#FBFBF8] border-[#E2E6DF] hover:border-[#0D6E52]/50"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex flex-col items-center gap-1 shrink-0 pt-1">
                            <button
                              type="button"
                              onClick={() => handleManualPlayExample(ex.id, ex.ar)}
                              disabled={isLoading}
                              aria-label={`Dengar contoh ${idx + 1}`}
                              className={`w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                                isPlaying
                                  ? "bg-[#EBF6FC] border-[#0284C7]/40 text-[#0369A1]"
                                  : "bg-white border-[#E2E6DF] text-[#0D6E52] hover:bg-[#E9F4EF]"
                              }`}
                            >
                              {isLoading ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Volume2 className="w-4 h-4" />
                              )}
                            </button>
                            <span className="text-[10px] font-bold text-[#526058] tabular-nums">
                              #{idx + 1}
                            </span>
                          </div>

                          <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center gap-3">
                            <SentenceIllustration
                              exampleId={ex.id}
                              titleBm={ex.bm}
                              className="w-[128px] h-[96px] order-last sm:order-first self-start sm:self-center shadow-xs"
                            />

                            <div className="flex-1 min-w-0 space-y-1.5">
                              <p
                                dir="rtl"
                                className="font-arabic-display text-2xl sm:text-[26px] font-bold text-[#1B2420] text-right leading-[1.9]"
                              >
                                <ClickableArabicText
                                  text={ex.ar}
                                  contextSentence={ex.ar}
                                  onInspectWord={onInspectWord}
                                  wordTimings={wordTimings}
                                  activeTime={isPlaying ? audioCurrentTime : null}
                                />
                              </p>

                              {showTranslation && (
                                <p className="text-xs sm:text-sm text-[#526058]">
                                  {ex.bm}
                                </p>
                              )}

                              {ex.grammarNoteBm && (
                                <div className="text-[11px] font-semibold text-[#0D6E52]">
                                  {ex.grammarNoteBm}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Mark Contoh Complete + Next Stage CTA */}
                <div className="pt-4 border-t border-[#E2E6DF] flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      soundEffects.correct();
                      onMarkReadingComplete(lesson.id);
                      onCelebrate(`Tahniah! Pelajaran ${lesson.id} selesai dipelajari.`);
                    }}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                      lessonProgress?.readingCompleted
                        ? "bg-[#E9F4EF] border-[#0D6E52] text-[#09523D]"
                        : "bg-white border-[#0D6E52]/35 text-[#09523D] hover:bg-[#E9F4EF]"
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {lessonProgress?.readingCompleted
                      ? "Bacaan Selesai (+1 Bintang)"
                      : "Tandakan Bacaan Selesai"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEffects.tap();
                      setStage("rules");
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E9F4EF] border border-[#0D6E52]/30 text-[#09523D] text-xs sm:text-sm font-semibold hover:bg-[#DCEEE6] transition-colors cursor-pointer"
                  >
                    Pelajari Kaedah (القواعد) →
                  </button>
                </div>
              </div>
            </div>
          )}

      {/* STAGE 2: Kaedah (القواعد) */}
      {stage === "rules" && (
        <div className="space-y-6">
          <NahuHeroBanner lesson={lesson} />
          <NahuRuleStage
            lesson={lesson}
            playingId={playingId}
            loadingId={loadingId}
            onPlayArabic={onPlayArabic}
            onInspectWord={onInspectWord}
          />
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                soundEffects.tap();
                setStage("read");
              }}
              className="text-sm font-medium text-[#526058] hover:text-[#1B2420] cursor-pointer"
            >
              ← Kembali ke Contoh
            </button>
            <button
              type="button"
              onClick={() => {
                soundEffects.tap();
                setStage("mindmap");
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E9F4EF] border border-[#0D6E52]/30 text-[#09523D] text-xs sm:text-sm font-semibold hover:bg-[#DCEEE6] transition-colors cursor-pointer"
            >
              Lihat Peta Minda Al-Khulasah →
            </button>
          </div>
        </div>
      )}

      {/* STAGE 3: Peta Minda (الخلاصة) */}
      {stage === "mindmap" && (
        <NahuMindMapStage
          lesson={lesson}
          lessonProgress={lessonProgress}
          playingId={playingId}
          section="mindmap"
          onPlayArabic={onPlayArabic}
          onInspectWord={onInspectWord}
          onMarkTermExplored={onMarkTermExplored}
          onGoToRead={() => setStage("read")}
          onGoToRules={() => setStage("rules")}
          onGoToMindMap={() => setStage("mindmap")}
          onGoToTerms={() => setStage("terms")}
          onGoToExercises={() => setStage("exercises")}
        />
      )}

      {/* STAGE 4: Istilah & Kosa Kata */}
      {stage === "terms" && (
        <NahuMindMapStage
          lesson={lesson}
          lessonProgress={lessonProgress}
          playingId={playingId}
          section="terms"
          onPlayArabic={onPlayArabic}
          onInspectWord={onInspectWord}
          onMarkTermExplored={onMarkTermExplored}
          onGoToRead={() => setStage("read")}
          onGoToRules={() => setStage("rules")}
          onGoToMindMap={() => setStage("mindmap")}
          onGoToTerms={() => setStage("terms")}
          onGoToExercises={() => setStage("exercises")}
        />
      )}

      {/* STAGE 5: Bengkel Latihan Nahu */}
      {stage === "exercises" && (
        <ExerciseWorkbench
          lesson={lesson}
          savedScores={lessonProgress?.exerciseScores ?? {}}
          onRecordScore={(exId, correct, total) =>
            onRecordExerciseScore(lesson.id, exId, correct, total)
          }
          playingId={playingId}
          loadingId={loadingId}
          onPlayArabic={onPlayArabic}
        />
      )}

      {/* Reading Spotlight Modal */}
      {spotlightData && (
        <ReadingSpotlightModal
          item={spotlightData}
          triggerMode={spotlightMode}
          isPlaying={playingId === spotlightData.id}
          isLoading={loadingId === spotlightData.id}
          currentTime={playingId === spotlightData.id ? audioCurrentTime : 0}
          duration={playingId === spotlightData.id ? audioDuration : 0}
          pauseSeconds={sequencePauseSeconds}
          onReplay={() =>
            onPlayArabic(spotlightData.id, spotlightData.arabicText, "passage")
          }
          onStopSequence={() => {
            setManualSpotlightExId(null);
            onStopAudio();
          }}
          onClose={() => {
            setManualSpotlightExId(null);
            onStopAudio();
          }}
          onInspectWord={onInspectWord}
        />
      )}
    </div>
  );
}
