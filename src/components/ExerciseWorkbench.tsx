import { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  RotateCcw,
  Volume2,
} from "lucide-react";
import type { LessonExercise, NahuLesson } from "../types/curriculum";
import type { TtsMode } from "../hooks/useArabicAudio";
import { ColoredTashkeelText } from "./ColoredTashkeelText";
import { ArabicHoverText } from "./WordMeaningTooltip";
import { soundEffects } from "../utils/soundEffects";
import {
  gradeSentenceOrder,
  gradeTableExtractRow,
  gradeTransformAnswer,
  normalizeNahuArabic,
  splitSentenceForExtraction,
} from "../utils/nahuScoring";

interface WorkbenchProps {
  lesson: NahuLesson;
  savedScores: Record<string, { correct: number; total: number }>;
  onRecordScore: (exerciseId: string, correct: number, total: number) => void;
  playingId: string | null;
  loadingId: string | null;
  onPlayArabic: (id: string, text: string, mode?: TtsMode) => void;
}

function deterministicShuffle<T>(arr: T[], seed: number): T[] {
  const copy = [...arr];
  let s = seed + 17;
  for (let i = copy.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = s % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

type QuestionStepStatus = "unanswered" | "attempted" | "correct" | "wrong";

function QuestionStepperBar({
  total,
  activeIdx,
  statuses,
  onSelect,
}: {
  total: number;
  activeIdx: number;
  statuses: QuestionStepStatus[];
  onSelect: (idx: number) => void;
}) {
  if (total <= 1) return null;
  const doneCount = statuses.filter((s) => s === "correct").length;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#FBFBF8] border border-[#E2E6DF]">
      <div className="flex items-center gap-2 text-xs font-semibold text-[#1B2420] tabular-nums">
        <span>
          Soalan {activeIdx + 1} daripada {total}
        </span>
        {doneCount > 0 && (
          <span className="text-[#0D6E52]">· {doneCount} betul</span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1">
        {Array.from({ length: total }, (_, idx) => {
          const st = statuses[idx] ?? "unanswered";
          const isCurrent = idx === activeIdx;
          let cls =
            "bg-white border-[#E2E6DF] text-[#526058] hover:border-[#0D6E52]/50";
          if (st === "correct") {
            cls = "bg-[#E9F4EF] border-[#0D6E52]/40 text-[#09523D]";
          } else if (st === "wrong") {
            cls = "bg-[#FCEEEC] border-[#C83E37]/40 text-[#991B1B]";
          } else if (st === "attempted") {
            cls = "bg-[#FDF5E6] border-[#C4841D]/45 text-[#8A5A0F]";
          }
          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                soundEffects.tap();
                onSelect(idx);
              }}
              aria-label={`Soalan ${idx + 1}`}
              aria-current={isCurrent ? "step" : undefined}
              className={`w-7 h-7 rounded-lg border text-xs font-bold tabular-nums transition-colors cursor-pointer ${cls} ${
                isCurrent ? "ring-2 ring-[#0D6E52] ring-offset-1" : ""
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function QuestionNavButtons({
  activeIdx,
  total,
  onPrev,
  onNext,
}: {
  activeIdx: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
}) {
  if (total <= 1) return null;
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={activeIdx === 0}
        onClick={() => {
          soundEffects.tap();
          onPrev();
        }}
        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#E2E6DF] bg-white text-xs font-semibold text-[#1B2420] hover:border-[#0D6E52] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
      >
        <ChevronLeft className="w-3.5 h-3.5" />
        Sebelumnya
      </button>
      <button
        type="button"
        disabled={activeIdx >= total - 1}
        onClick={() => {
          soundEffects.tap();
          onNext();
        }}
        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#E2E6DF] bg-white text-xs font-semibold text-[#1B2420] hover:border-[#0D6E52] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
      >
        Seterusnya
        <ChevronRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export function ExerciseWorkbench({
  lesson,
  savedScores,
  onRecordScore,
  onPlayArabic,
}: WorkbenchProps) {
  const [activeExIdx, setActiveExIdx] = useState(0);
  const safeIdx = activeExIdx < lesson.exercises.length ? activeExIdx : 0;
  const activeExercise = lesson.exercises[safeIdx];

  if (!activeExercise) return null;

  return (
    <div className="space-y-6">
      {/* Exercise Selector Tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-[#F3F4EE] rounded-xl border border-[#E2E6DF]">
        {lesson.exercises.map((ex, idx) => {
          const score = savedScores[ex.id];
          const isComplete =
            score && score.total > 0 && score.correct === score.total;
          const isActive = idx === safeIdx;
          return (
            <button
              key={ex.id}
              type="button"
              onClick={() => {
                soundEffects.tap();
                setActiveExIdx(idx);
              }}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
                isActive
                  ? "bg-white text-[#1B2420] shadow-xs"
                  : "text-[#526058] hover:text-[#1B2420]"
              }`}
            >
              <span className="font-arabic-display text-base font-bold text-[#0D6E52]">
                ({ex.code})
              </span>
              <span>Latihan {idx + 1}</span>
              {isComplete && (
                <CheckCircle2
                  className="w-4 h-4 text-[#0D6E52]"
                  aria-label="Selesai"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Active Exercise Surface */}
      <div
        key={activeExercise.id}
        className="bg-white border border-[#E2E6DF] rounded-2xl p-5 sm:p-7 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#E2E6DF]">
          <div>
            <div className="text-xs font-medium text-[#526058]">
              {activeExercise.code} · {lesson.titleBm}
            </div>
            <h3
              dir="rtl"
              className="font-arabic-display text-2xl font-bold text-[#1B2420] mt-1 text-right sm:text-left"
            >
              <ArabicHoverText text={activeExercise.titleAr} />
            </h3>
            <p className="text-sm text-[#526058] mt-1">
              {activeExercise.titleBm}
            </p>
          </div>
          {savedScores[activeExercise.id] && (
            <div className="text-sm font-semibold text-[#0D6E52] tabular-nums whitespace-nowrap shrink-0">
              Skor terbaik: {savedScores[activeExercise.id].correct} /{" "}
              {savedScores[activeExercise.id].total}
            </div>
          )}
        </div>

        <ExerciseRenderer
          exercise={activeExercise}
          onRecordScore={(c, t) => onRecordScore(activeExercise.id, c, t)}
          onPlayArabic={onPlayArabic}
        />
      </div>
    </div>
  );
}

function ExerciseRenderer({
  exercise,
  onRecordScore,
  onPlayArabic,
}: {
  exercise: LessonExercise;
  onRecordScore: (correct: number, total: number) => void;
  onPlayArabic: (id: string, text: string, mode?: TtsMode) => void;
}) {
  switch (exercise.type) {
    case "table_extract":
      return (
        <TableExtractActivity
          exercise={exercise}
          onRecordScore={onRecordScore}
          onPlayArabic={onPlayArabic}
        />
      );
    case "transform_sentence":
      return (
        <TransformSentenceActivity
          exercise={exercise}
          onRecordScore={onRecordScore}
          onPlayArabic={onPlayArabic}
        />
      );
    case "fill_blank":
      return (
        <FillBlankActivity
          exercise={exercise}
          onRecordScore={onRecordScore}
          onPlayArabic={onPlayArabic}
        />
      );
    case "match_pairs":
      return (
        <MatchPairsActivity
          exercise={exercise}
          onRecordScore={onRecordScore}
          onPlayArabic={onPlayArabic}
        />
      );
    case "reorder_sentence":
      return (
        <ReorderSentenceActivity
          exercise={exercise}
          onRecordScore={onRecordScore}
          onPlayArabic={onPlayArabic}
        />
      );
    case "compose_sentence":
      return (
        <ComposeSentenceActivity
          exercise={exercise}
          onRecordScore={onRecordScore}
          onPlayArabic={onPlayArabic}
        />
      );
  }
}

/* ================= 1. TABLE EXTRACT (أَخْرِجْ وَضَعْ فِي الْجَدْوَلِ) ================= */
function TableExtractActivity({
  exercise,
  onRecordScore,
  onPlayArabic,
}: {
  exercise: Extract<LessonExercise, { type: "table_extract" }>;
  onRecordScore: (c: number, t: number) => void;
  onPlayArabic: (id: string, text: string, mode?: TtsMode) => void;
}) {
  const [activeCols, setActiveCols] = useState<Record<string, number>>({});
  const [placements, setPlacements] = useState<Record<string, string[][]>>({});
  const [checkedRows, setCheckedRows] = useState<Record<string, boolean>>({});
  const [activeIdx, setActiveIdx] = useState(0);

  const interactiveRows = useMemo(
    () => exercise.rows.filter((r) => !r.isExample),
    [exercise.rows]
  );

  const safeIdx = Math.min(activeIdx, Math.max(0, interactiveRows.length - 1));
  const activeRow = interactiveRows[safeIdx];
  const exampleRow = exercise.rows.find((r) => r.isExample);

  const handleAssignToken = (rowId: string, token: string) => {
    const colIdx = activeCols[rowId] ?? 0;
    const rowCols =
      placements[rowId] ?? exercise.columns.map(() => [] as string[]);
    const nextCols = rowCols.map((arr, idx) => {
      const filtered = arr.filter((t) => t !== token);
      if (idx === colIdx && !arr.includes(token)) {
        return [...filtered, token];
      }
      return filtered;
    });
    soundEffects.tap();
    setPlacements((prev) => ({ ...prev, [rowId]: nextCols }));
    setCheckedRows((prev) => {
      const copy = { ...prev };
      delete copy[rowId];
      return copy;
    });
  };

  const handleRemoveToken = (rowId: string, colIdx: number, token: string) => {
    const rowCols =
      placements[rowId] ?? exercise.columns.map(() => [] as string[]);
    const nextCols = rowCols.map((arr, idx) =>
      idx === colIdx ? arr.filter((t) => t !== token) : arr
    );
    soundEffects.tap();
    setPlacements((prev) => ({ ...prev, [rowId]: nextCols }));
    setCheckedRows((prev) => {
      const copy = { ...prev };
      delete copy[rowId];
      return copy;
    });
  };

  const checkCurrentRow = () => {
    if (!activeRow) return;
    const rowCols =
      placements[activeRow.id] ?? exercise.columns.map(() => [] as string[]);
    const ok = gradeTableExtractRow(activeRow, rowCols);
    const nextChecked = { ...checkedRows, [activeRow.id]: ok };
    setCheckedRows(nextChecked);
    if (ok) soundEffects.correct();
    else soundEffects.wrong();
    const correctCount = interactiveRows.filter((r) => nextChecked[r.id] === true).length;
    onRecordScore(correctCount, interactiveRows.length);
  };

  const resetAll = () => {
    setPlacements({});
    setCheckedRows({});
    setActiveIdx(0);
  };

  const statuses: QuestionStepStatus[] = interactiveRows.map((r) => {
    if (checkedRows[r.id] === true) return "correct";
    if (checkedRows[r.id] === false) return "wrong";
    const hasAny = (placements[r.id] ?? []).some((c) => c.length > 0);
    return hasAny ? "attempted" : "unanswered";
  });

  const colHeaderText = exercise.columns.map((c) => c.labelAr).join(" / ");

  return (
    <div className="space-y-4">
      <div className="p-3.5 rounded-xl bg-[#FBFBF8] border border-[#E2E6DF] text-xs text-[#526058]">
        Cara menjawab: Pilih satu lajur jawapan (contoh:{" "}
        <span dir="rtl" className="font-arabic font-bold text-[#1B2420]">
          {colHeaderText}
        </span>
        ), kemudian ketik perkataan dalam ayat untuk memasukkannya ke dalam lajur itu.
      </div>

      {exampleRow && (
        <div className="p-4 rounded-xl bg-[#FDF5E6] border border-[#C4841D]/30 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#8A5A0F]">Contoh</span>
              <button
                type="button"
                onClick={() =>
                  onPlayArabic(`te-${exampleRow.id}`, exampleRow.sentenceAr, "passage")
                }
                aria-label="Dengar contoh"
                className="w-7 h-7 rounded-lg bg-white border border-[#E2E6DF] flex items-center justify-center text-[#0D6E52] cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="text-right">
              <div dir="rtl" className="font-arabic text-xl font-bold text-[#1B2420]">
                <ColoredTashkeelText text={exampleRow.sentenceAr} />
              </div>
              <div className="text-xs text-[#526058]">{exampleRow.translationBm}</div>
            </div>
          </div>
          <div dir="rtl" className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {exercise.columns.map((col, cIdx) => {
              const tokens = exampleRow.expectedColumns[cIdx] ?? [];
              return (
                <div
                  key={cIdx}
                  className="p-2.5 rounded-lg bg-white border border-[#E2E6DF] space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#0D6E52] font-arabic">{col.labelAr}</span>
                    <span className="text-[#526058]">{col.labelBm}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {tokens.length > 0 ? (
                      tokens.map((t, tIdx) => (
                        <span
                          key={tIdx}
                          className="px-2 py-0.5 rounded bg-[#E9F4EF] text-[#09523D] font-arabic text-base font-bold"
                        >
                          {t}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-[#526058]">–</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <QuestionStepperBar
        total={interactiveRows.length}
        activeIdx={safeIdx}
        statuses={statuses}
        onSelect={setActiveIdx}
      />

      {activeRow && (() => {
        const row = activeRow;
        const idx = safeIdx;
        const tokens = splitSentenceForExtraction(row.sentenceAr);
        const activeCol = activeCols[row.id] ?? 0;
        const rowCols =
          placements[row.id] ?? exercise.columns.map(() => [] as string[]);
        const status = checkedRows[row.id];

        return (
          <div
            key={row.id}
            className={`p-4 sm:p-5 rounded-xl border space-y-3 ${
              status === true
                ? "bg-[#E9F4EF]/60 border-[#0D6E52]/50"
                : status === false
                  ? "bg-[#FCEEEC]/60 border-[#C83E37]/45"
                  : "bg-[#FBFBF8] border-[#E2E6DF]"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#526058]">
                  Soalan {idx + 1} / {interactiveRows.length}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onPlayArabic(`te-${row.id}`, row.sentenceAr, "passage")
                  }
                  aria-label={`Dengar soalan ${idx + 1}`}
                  className="w-8 h-8 rounded-lg bg-white border border-[#E2E6DF] flex items-center justify-center text-[#0D6E52] hover:bg-[#E9F4EF] cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="text-right">
                <div
                  dir="rtl"
                  className="font-arabic-display text-2xl font-bold text-[#1B2420]"
                >
                  <ColoredTashkeelText text={row.sentenceAr} />
                </div>
                <div className="text-xs text-[#526058] mt-0.5">
                  {row.translationBm}
                </div>
              </div>
            </div>

            {/* Clickable sentence tokens */}
            <div dir="rtl" className="flex flex-wrap gap-2">
              {tokens.map((tok, tIdx) => (
                <button
                  key={`${tok}-${tIdx}`}
                  type="button"
                  onClick={() => handleAssignToken(row.id, tok)}
                  className="px-3.5 py-1.5 rounded-xl bg-white border border-[#E2E6DF] hover:border-[#0D6E52] font-arabic text-lg font-bold text-[#1B2420] cursor-pointer transition-colors"
                >
                  {tok}
                </button>
              ))}
            </div>

            {/* Target Columns */}
            <div
              dir="rtl"
              className={`grid grid-cols-1 gap-2.5 ${
                exercise.columns.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"
              }`}
            >
              {exercise.columns.map((col, cIdx) => {
                const isSelected = activeCol === cIdx;
                const assigned = rowCols[cIdx] ?? [];
                return (
                  <button
                    key={cIdx}
                    type="button"
                    onClick={() =>
                      setActiveCols((prev) => ({ ...prev, [row.id]: cIdx }))
                    }
                    className={`p-3 rounded-xl border text-right transition-colors cursor-pointer space-y-2 ${
                      isSelected
                        ? "bg-white border-[#0D6E52] ring-1 ring-[#0D6E52]/30"
                        : "bg-white/80 border-[#E2E6DF] hover:border-[#0D6E52]/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                      <span className="font-arabic text-sm text-[#0D6E52]">
                        {col.labelAr}
                      </span>
                      <span className="text-[#526058]">{col.labelBm}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 min-h-6">
                      {assigned.length > 0 ? (
                        assigned.map((tok, tokIdx) => (
                          <span
                            key={`${tok}-${tokIdx}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveToken(row.id, cIdx, tok);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#E9F4EF] text-[#09523D] font-arabic text-base font-bold hover:bg-[#FCEEEC] hover:text-[#991B1B]"
                            title="Ketik untuk buang"
                          >
                            {tok}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-[#526058]">–</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {status === true && (
              <div className="text-xs font-semibold text-[#09523D] flex items-center gap-1.5 pt-1">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Tepat sekali!</span>
              </div>
            )}

            {status === false && (
              <div className="text-xs text-[#991B1B] pt-1 flex flex-wrap items-center gap-2">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Jawapan tepat:</span>
                {exercise.columns.map((col, cIdx) => {
                  const exp = row.expectedColumns[cIdx] ?? [];
                  return (
                    <span key={cIdx} className="font-medium">
                      {col.labelBm}:{" "}
                      <span dir="rtl" className="font-arabic font-bold">
                        {exp.length > 0 ? exp.join("، ") : "–"}
                      </span>
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-2">
          <QuestionNavButtons
            activeIdx={safeIdx}
            total={interactiveRows.length}
            onPrev={() => setActiveIdx((i) => Math.max(0, i - 1))}
            onNext={() =>
              setActiveIdx((i) => Math.min(interactiveRows.length - 1, i + 1))
            }
          />
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E2E6DF] text-xs font-semibold text-[#526058] hover:text-[#1B2420] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Set Semula
          </button>
        </div>
        <button
          type="button"
          onClick={checkCurrentRow}
          className="px-5 py-2.5 rounded-xl bg-[#0D6E52] hover:bg-[#09523D] text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          Semak Jawapan
        </button>
      </div>
    </div>
  );
}

/* ================= 2. TRANSFORM SENTENCE (حَوِّلْ) ================= */
function TransformSentenceActivity({
  exercise,
  onRecordScore,
  onPlayArabic,
}: {
  exercise: Extract<LessonExercise, { type: "transform_sentence" }>;
  onRecordScore: (c: number, t: number) => void;
  onPlayArabic: (id: string, text: string, mode?: TtsMode) => void;
}) {
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [secInputs, setSecInputs] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Record<string, boolean>>({});
  const [showAnswers, setShowAnswers] = useState<Record<string, boolean>>({});
  const [activeIdx, setActiveIdx] = useState(0);

  const safeIdx = Math.min(activeIdx, Math.max(0, exercise.items.length - 1));
  const activeItem = exercise.items[safeIdx];

  const appendChip = (id: string, chip: string, isSecondary = false) => {
    soundEffects.tap();
    if (isSecondary) {
      setSecInputs((prev) => {
        const cur = (prev[id] ?? "").trim();
        return { ...prev, [id]: cur ? `${cur} ${chip}` : chip };
      });
    } else {
      setInputs((prev) => {
        const cur = (prev[id] ?? "").trim();
        return { ...prev, [id]: cur ? `${cur} ${chip}` : chip };
      });
    }
  };

  const checkCurrent = () => {
    if (!activeItem) return;
    const graded = gradeTransformAnswer(
      activeItem,
      inputs[activeItem.id] ?? "",
      secInputs[activeItem.id] ?? ""
    );
    const nextRes = { ...results, [activeItem.id]: graded.allCorrect };
    setResults(nextRes);
    if (graded.allCorrect) soundEffects.correct();
    else soundEffects.wrong();
    const correct = exercise.items.filter((it) => nextRes[it.id] === true).length;
    onRecordScore(correct, exercise.items.length);
  };

  const statuses: QuestionStepStatus[] = exercise.items.map((it) => {
    if (results[it.id] === true) return "correct";
    if (results[it.id] === false) return "wrong";
    if ((inputs[it.id] ?? "").trim() || (secInputs[it.id] ?? "").trim()) {
      return "attempted";
    }
    return "unanswered";
  });

  return (
    <div className="space-y-4">
      <div className="p-3.5 rounded-xl bg-[#FDF5E6] border border-[#E2E6DF] text-sm flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-[#8A5A0F]">
          {exercise.instructionLabelBm}
        </span>
        <span dir="rtl" className="font-arabic text-lg font-bold text-[#1B2420]">
          <ColoredTashkeelText text={exercise.exampleAr} />
        </span>
      </div>

      <QuestionStepperBar
        total={exercise.items.length}
        activeIdx={safeIdx}
        statuses={statuses}
        onSelect={setActiveIdx}
      />

      {activeItem && (() => {
        const item = activeItem;
        const idx = safeIdx;
        const status = results[item.id];
        return (
          <div
            key={item.id}
            className={`p-4 rounded-xl border space-y-3 ${
              status === true
                ? "bg-[#E9F4EF]/60 border-[#0D6E52]/50"
                : status === false
                  ? "bg-[#FCEEEC]/60 border-[#C83E37]/45"
                  : "bg-[#FBFBF8] border-[#E2E6DF]"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#526058]">
                  Soalan {idx + 1} / {exercise.items.length} · {item.translationBm}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onPlayArabic(`tr-${item.id}`, item.answerAr, "passage")
                  }
                  aria-label="Dengar jawapan"
                  className="w-7 h-7 rounded-lg bg-white border border-[#E2E6DF] flex items-center justify-center text-[#0D6E52] cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div
                dir="rtl"
                className="font-arabic text-xl font-bold text-[#1B2420] text-right"
              >
                <ColoredTashkeelText text={item.promptAr} />
              </div>
            </div>

            {item.optionsAr && item.optionsAr.length > 0 && (
              <div dir="rtl" className="flex flex-wrap gap-2">
                {item.optionsAr.map((opt) => {
                  const chosen =
                    normalizeNahuArabic(inputs[item.id] ?? "") ===
                    normalizeNahuArabic(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        soundEffects.tap();
                        setInputs((p) => ({ ...p, [item.id]: opt }));
                      }}
                      className={`px-3.5 py-1.5 rounded-xl border font-arabic text-lg font-bold cursor-pointer transition-colors ${
                        chosen
                          ? "bg-[#E9F4EF] border-[#0D6E52] text-[#09523D]"
                          : "bg-white border-[#E2E6DF] text-[#1B2420] hover:border-[#0D6E52]"
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            )}

            {item.wordChips && item.wordChips.length > 0 && (
              <div dir="rtl" className="flex flex-wrap gap-1.5">
                {item.wordChips.map((chip, cIdx) => (
                  <button
                    key={`${chip}-${cIdx}`}
                    type="button"
                    onClick={() => appendChip(item.id, chip, false)}
                    className="px-2.5 py-1 rounded-lg bg-white border border-[#E2E6DF] hover:border-[#0D6E52] font-arabic text-base font-bold text-[#1B2420] cursor-pointer"
                  >
                    + {chip}
                  </button>
                ))}
              </div>
            )}

            <input
              type="text"
              dir="rtl"
              value={inputs[item.id] ?? ""}
              onChange={(e) =>
                setInputs((p) => ({ ...p, [item.id]: e.target.value }))
              }
              placeholder="Taip atau ketik jawapan Arab di atas..."
              className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#CBD5CE] font-arabic text-xl text-[#1B2420] focus:outline-none focus:border-[#0D6E52]"
            />

            {item.secondaryAnswerAr && (
              <div className="space-y-2 pt-2 border-t border-[#E2E6DF]/70">
                <div className="flex items-center justify-between text-xs font-semibold text-[#0D6E52]">
                  <span>Jawapan kedua:</span>
                  {item.secondaryLabelAr && (
                    <span dir="rtl" className="font-arabic text-sm">
                      {item.secondaryLabelAr}
                    </span>
                  )}
                </div>
                {item.secondaryChips && item.secondaryChips.length > 0 && (
                  <div dir="rtl" className="flex flex-wrap gap-1.5">
                    {item.secondaryChips.map((chip, cIdx) => (
                      <button
                        key={`${chip}-${cIdx}`}
                        type="button"
                        onClick={() => appendChip(item.id, chip, true)}
                        className="px-2.5 py-1 rounded-lg bg-white border border-[#E2E6DF] hover:border-[#0D6E52] font-arabic text-base font-bold text-[#1B2420] cursor-pointer"
                      >
                        + {chip}
                      </button>
                    ))}
                  </div>
                )}
                <input
                  type="text"
                  dir="rtl"
                  value={secInputs[item.id] ?? ""}
                  onChange={(e) =>
                    setSecInputs((p) => ({ ...p, [item.id]: e.target.value }))
                  }
                  placeholder="Taip atau ketik jawapan kedua..."
                  className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#CBD5CE] font-arabic text-xl text-[#1B2420] focus:outline-none focus:border-[#0D6E52]"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              {status !== undefined && (
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${
                    status ? "text-[#09523D]" : "text-[#991B1B]"
                  }`}
                >
                  {status ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" /> Betul!
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-3.5 h-3.5" /> Semak semula atau lihat jawapan.
                    </>
                  )}
                </span>
              )}
              <button
                type="button"
                onClick={() =>
                  setShowAnswers((s) => ({ ...s, [item.id]: !s[item.id] }))
                }
                className="inline-flex items-center gap-1 text-[#C4841D] font-semibold hover:underline cursor-pointer ml-auto"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                {showAnswers[item.id] ? "Sembunyi Jawapan" : "Lihat Jawapan"}
              </button>
            </div>

            {showAnswers[item.id] && (
              <div
                dir="rtl"
                className="p-3 rounded-lg bg-[#E9F4EF] text-[#09523D] font-arabic text-lg font-bold text-right"
              >
                {item.answerAr}
                {item.secondaryAnswerAr ? ` · ${item.secondaryAnswerAr}` : ""}
              </div>
            )}
          </div>
        );
      })()}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <QuestionNavButtons
          activeIdx={safeIdx}
          total={exercise.items.length}
          onPrev={() => setActiveIdx((i) => Math.max(0, i - 1))}
          onNext={() =>
            setActiveIdx((i) => Math.min(exercise.items.length - 1, i + 1))
          }
        />
        <button
          type="button"
          onClick={checkCurrent}
          className="px-5 py-2.5 rounded-xl bg-[#0D6E52] hover:bg-[#09523D] text-white text-sm font-semibold transition-colors cursor-pointer ml-auto"
        >
          Semak Jawapan
        </button>
      </div>
    </div>
  );
}

/* ================= 3. FILL IN THE BLANK (امْلَأِ الْفَرَاغَ) ================= */
function FillBlankActivity({
  exercise,
  onRecordScore,
  onPlayArabic,
}: {
  exercise: Extract<LessonExercise, { type: "fill_blank" }>;
  onRecordScore: (c: number, t: number) => void;
  onPlayArabic: (id: string, text: string, mode?: TtsMode) => void;
}) {
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [activeIdx, setActiveIdx] = useState(0);

  const safeIdx = Math.min(activeIdx, Math.max(0, exercise.items.length - 1));
  const activeItem = exercise.items[safeIdx];

  const pick = (itemId: string, option: string) => {
    const next = { ...selected, [itemId]: option };
    setSelected(next);
    const target = exercise.items.find((i) => i.id === itemId);
    if (target) {
      if (
        normalizeNahuArabic(option) === normalizeNahuArabic(target.answerAr)
      ) {
        soundEffects.correct();
        onPlayArabic(
          `fb-${itemId}`,
          `${target.beforeAr} ${target.answerAr} ${target.afterAr}`.trim(),
          "passage"
        );
      } else {
        soundEffects.wrong();
      }
    }
    const correct = exercise.items.filter(
      (i) =>
        normalizeNahuArabic(next[i.id] ?? "") ===
        normalizeNahuArabic(i.answerAr)
    ).length;
    onRecordScore(correct, exercise.items.length);
  };

  const statuses: QuestionStepStatus[] = exercise.items.map((it) => {
    const ch = selected[it.id];
    if (ch === undefined) return "unanswered";
    return normalizeNahuArabic(ch) === normalizeNahuArabic(it.answerAr)
      ? "correct"
      : "wrong";
  });

  return (
    <div className="space-y-4">
      {exercise.wordBank && exercise.wordBank.length > 0 && (
        <div className="p-3.5 rounded-xl bg-[#FDF5E6] border border-[#E2E6DF] flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#8A5A0F]">
            Bank Kata Jawapan:
          </span>
          <div dir="rtl" className="flex flex-wrap gap-2">
            {exercise.wordBank.map((w, i) => (
              <span
                key={`${w}-${i}`}
                className="px-2.5 py-1 rounded-lg bg-white border border-[#C4841D]/30 font-arabic text-base font-bold text-[#1B2420]"
              >
                {w}
              </span>
            ))}
          </div>
        </div>
      )}

      <QuestionStepperBar
        total={exercise.items.length}
        activeIdx={safeIdx}
        statuses={statuses}
        onSelect={setActiveIdx}
      />

      {activeItem && (() => {
        const item = activeItem;
        const idx = safeIdx;
        const chosen = selected[item.id];
        const isCorrect =
          chosen !== undefined &&
          normalizeNahuArabic(chosen) === normalizeNahuArabic(item.answerAr);
        const isWrong = chosen !== undefined && !isCorrect;

        return (
          <div
            key={item.id}
            className="p-4 rounded-xl bg-[#FBFBF8] border border-[#E2E6DF] space-y-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <span className="text-xs font-semibold text-[#526058]">
                Soalan {idx + 1} / {exercise.items.length} · {item.translationBm}
              </span>
              <div
                dir="rtl"
                className="font-arabic-display text-2xl font-bold text-[#1B2420] text-right"
              >
                <ColoredTashkeelText text={item.beforeAr} />{" "}
                <span
                  className={`inline-block px-3 py-0.5 mx-1 rounded-lg border ${
                    isCorrect
                      ? "bg-[#E9F4EF] border-[#0D6E52] text-[#09523D]"
                      : isWrong
                        ? "bg-[#FCEEEC] border-[#C83E37] text-[#991B1B]"
                        : "bg-white border-dashed border-[#CBD5CE] text-[#526058]"
                  }`}
                >
                  {chosen ?? "........"}
                </span>{" "}
                <ColoredTashkeelText text={item.afterAr} />
              </div>
            </div>

            <div dir="rtl" className="flex flex-wrap gap-2">
              {item.options.map((opt) => {
                const isThis = chosen === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => pick(item.id, opt)}
                    className={`px-4 py-2 rounded-xl border font-arabic text-lg font-bold transition-colors cursor-pointer ${
                      isThis && isCorrect
                        ? "bg-[#E9F4EF] border-[#0D6E52] text-[#09523D]"
                        : isThis && isWrong
                          ? "bg-[#FCEEEC] border-[#C83E37] text-[#991B1B]"
                          : "bg-white border-[#E2E6DF] text-[#1B2420] hover:border-[#0D6E52]"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}

      <div className="flex justify-start pt-1">
        <QuestionNavButtons
          activeIdx={safeIdx}
          total={exercise.items.length}
          onPrev={() => setActiveIdx((i) => Math.max(0, i - 1))}
          onNext={() =>
            setActiveIdx((i) => Math.min(exercise.items.length - 1, i + 1))
          }
        />
      </div>
    </div>
  );
}

/* ================= 4. MATCH PAIRS (صِلْ) ================= */
function MatchPairsActivity({
  exercise,
  onRecordScore,
  onPlayArabic,
}: {
  exercise: Extract<LessonExercise, { type: "match_pairs" }>;
  onRecordScore: (c: number, t: number) => void;
  onPlayArabic: (id: string, text: string, mode?: TtsMode) => void;
}) {
  const [selectedRightId, setSelectedRightId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongMsg, setWrongMsg] = useState<string | null>(null);

  const shuffledLeft = useMemo(
    () => deterministicShuffle(exercise.items, 31),
    [exercise.items]
  );

  const handlePickLeft = (leftItem: (typeof exercise.items)[number]) => {
    if (!selectedRightId) return;
    const rightItem = exercise.items.find((i) => i.id === selectedRightId);
    if (!rightItem) return;

    const isMatch =
      leftItem.id === rightItem.id ||
      normalizeNahuArabic(leftItem.leftAr) ===
        normalizeNahuArabic(rightItem.leftAr);

    if (isMatch) {
      const next = matchedIds.includes(rightItem.id)
        ? matchedIds
        : [...matchedIds, rightItem.id];
      setMatchedIds(next);
      setSelectedRightId(null);
      setWrongMsg(null);
      soundEffects.correct();
      onPlayArabic(
        `mp-${rightItem.id}`,
        `${rightItem.rightAr}، ${rightItem.leftAr}`,
        "word"
      );
      onRecordScore(next.length, exercise.items.length);
    } else {
      soundEffects.wrong();
      setWrongMsg("Padanan kurang tepat. Cuba pilih pasangan yang sesuai!");
    }
  };

  return (
    <div className="space-y-4">
      <div className="text-xs font-medium text-[#526058]">
        {exercise.modeLabelBm} · Pilih satu kad di kanan (أ), kemudian pilih padanannya di kiri (ب).
      </div>

      {wrongMsg && (
        <div className="p-3 rounded-xl bg-[#FCEEEC] text-[#991B1B] text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{wrongMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 sm:gap-8">
        {/* Left column (ب) */}
        <div className="space-y-2.5">
          <div className="text-xs font-bold text-[#0369A1] text-center">
            Senarai (ب)
          </div>
          {shuffledLeft.map((item) => {
            const matchedRight = matchedIds.find((id) => {
              const r = exercise.items.find((x) => x.id === id);
              return r && r.leftAr === item.leftAr && r.id === item.id;
            });
            const isMatched = Boolean(matchedRight);
            return (
              <button
                key={`left-${item.id}`}
                type="button"
                disabled={isMatched || !selectedRightId}
                onClick={() => handlePickLeft(item)}
                className={`w-full p-3.5 rounded-xl border text-center transition-colors ${
                  isMatched
                    ? "bg-[#E9F4EF] border-[#0D6E52] text-[#09523D]"
                    : selectedRightId
                      ? "bg-white border-[#0284C7]/45 hover:bg-[#EBF6FC] cursor-pointer"
                      : "bg-[#FBFBF8] border-[#E2E6DF] text-[#526058]"
                }`}
              >
                <div dir="rtl" className="font-arabic text-xl font-bold">
                  {item.leftAr}
                </div>
              </button>
            );
          })}
        </div>

        {/* Right column (أ) */}
        <div className="space-y-2.5">
          <div className="text-xs font-bold text-[#0D6E52] text-center">
            Senarai (أ)
          </div>
          {exercise.items.map((item) => {
            const isMatched = matchedIds.includes(item.id);
            const isSelected = selectedRightId === item.id;
            return (
              <button
                key={`right-${item.id}`}
                type="button"
                disabled={isMatched}
                onClick={() => {
                  soundEffects.tap();
                  setSelectedRightId(item.id);
                  setWrongMsg(null);
                }}
                className={`w-full p-3.5 rounded-xl border text-center transition-colors ${
                  isMatched
                    ? "bg-[#E9F4EF] border-[#0D6E52] text-[#09523D]"
                    : isSelected
                      ? "bg-[#FDF5E6] border-[#C4841D] text-[#8A5A0F] cursor-pointer"
                      : "bg-white border-[#E2E6DF] hover:border-[#0D6E52] cursor-pointer"
                }`}
              >
                <div dir="rtl" className="font-arabic text-xl font-bold">
                  {item.rightAr}
                </div>
                <div className="text-[11px] text-[#526058] mt-0.5">
                  {item.meaningBm}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ================= 5. REORDER SENTENCE (رَتِّبْ) ================= */
function ReorderSentenceActivity({
  exercise,
  onRecordScore,
  onPlayArabic,
}: {
  exercise: Extract<LessonExercise, { type: "reorder_sentence" }>;
  onRecordScore: (c: number, t: number) => void;
  onPlayArabic: (id: string, text: string, mode?: TtsMode) => void;
}) {
  const [chosenByItem, setChosenByItem] = useState<Record<string, number[]>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [activeIdx, setActiveIdx] = useState(0);

  const safeIdx = Math.min(activeIdx, Math.max(0, exercise.items.length - 1));
  const activeItem = exercise.items[safeIdx];

  const addToken = (itemId: string, tokIdx: number) => {
    soundEffects.tap();
    setChosenByItem((prev) => {
      const cur = prev[itemId] ?? [];
      if (cur.includes(tokIdx)) return prev;
      return { ...prev, [itemId]: [...cur, tokIdx] };
    });
    setChecked((prev) => {
      const copy = { ...prev };
      delete copy[itemId];
      return copy;
    });
  };

  const removeAt = (itemId: string, pos: number) => {
    soundEffects.tap();
    setChosenByItem((prev) => {
      const cur = prev[itemId] ?? [];
      return { ...prev, [itemId]: cur.filter((_, i) => i !== pos) };
    });
    setChecked((prev) => {
      const copy = { ...prev };
      delete copy[itemId];
      return copy;
    });
  };

  const checkCurrent = () => {
    if (!activeItem) return;
    const idxs = chosenByItem[activeItem.id] ?? [];
    const userTokens = idxs.map((i) => activeItem.tokens[i]);
    const ok = gradeSentenceOrder(userTokens, activeItem.correctOrder);
    const nextRes = { ...checked, [activeItem.id]: ok };
    setChecked(nextRes);
    if (ok) soundEffects.correct();
    else soundEffects.wrong();
    const correct = exercise.items.filter((it) => nextRes[it.id] === true).length;
    onRecordScore(correct, exercise.items.length);
  };

  const statuses: QuestionStepStatus[] = exercise.items.map((it) => {
    if (checked[it.id] === true) return "correct";
    if (checked[it.id] === false) return "wrong";
    return (chosenByItem[it.id]?.length ?? 0) > 0 ? "attempted" : "unanswered";
  });

  return (
    <div className="space-y-4">
      <div className="p-3.5 rounded-xl bg-[#FDF5E6] border border-[#E2E6DF] text-sm flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-[#8A5A0F]">Contoh:</span>
        <span dir="rtl" className="font-arabic text-lg font-bold text-[#1B2420]">
          <ColoredTashkeelText text={exercise.exampleAr} />
        </span>
      </div>

      <QuestionStepperBar
        total={exercise.items.length}
        activeIdx={safeIdx}
        statuses={statuses}
        onSelect={setActiveIdx}
      />

      {activeItem && (() => {
        const item = activeItem;
        const idx = safeIdx;
        const chosenIndices = chosenByItem[item.id] ?? [];
        const status = checked[item.id];
        return (
          <div
            key={item.id}
            className={`p-4 rounded-xl border space-y-3 ${
              status === true
                ? "bg-[#E9F4EF]/60 border-[#0D6E52]/50"
                : status === false
                  ? "bg-[#FCEEEC]/60 border-[#C83E37]/45"
                  : "bg-[#FBFBF8] border-[#E2E6DF]"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#526058]">
                Soalan {idx + 1} / {exercise.items.length} · {item.translationBm}
              </span>
              <button
                type="button"
                onClick={() =>
                  onPlayArabic(
                    `ro-${item.id}`,
                    item.correctOrder.join(" "),
                    "passage"
                  )
                }
                aria-label="Dengar ayat lengkap"
                className="w-7 h-7 rounded-lg bg-white border border-[#E2E6DF] flex items-center justify-center text-[#0D6E52] cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Answer Zone */}
            <div
              dir="rtl"
              className="min-h-12 p-3 rounded-xl bg-white border border-dashed border-[#CBD5CE] flex flex-wrap items-center gap-2"
            >
              {chosenIndices.length === 0 ? (
                <span className="text-xs text-[#526058]">
                  Ketik perkataan di bawah mengikut susunan dari kanan ke kiri...
                </span>
              ) : (
                chosenIndices.map((tokIdx, pos) => (
                  <button
                    key={`${tokIdx}-${pos}`}
                    type="button"
                    onClick={() => removeAt(item.id, pos)}
                    className="px-3 py-1 rounded-lg bg-[#E9F4EF] border border-[#0D6E52]/30 font-arabic text-lg font-bold text-[#09523D] cursor-pointer"
                  >
                    {item.tokens[tokIdx]}
                  </button>
                ))
              )}
            </div>

            {/* Available Tokens */}
            <div dir="rtl" className="flex flex-wrap gap-2">
              {item.tokens.map((tok, tokIdx) => {
                const used = chosenIndices.includes(tokIdx);
                return (
                  <button
                    key={`${tok}-${tokIdx}`}
                    type="button"
                    disabled={used}
                    onClick={() => addToken(item.id, tokIdx)}
                    className={`px-3.5 py-1.5 rounded-xl border font-arabic text-lg font-bold transition-colors ${
                      used
                        ? "bg-[#F3F4EE] border-[#E2E6DF] text-[#9CA3AF] cursor-not-allowed"
                        : "bg-white border-[#E2E6DF] text-[#1B2420] hover:border-[#0D6E52] cursor-pointer"
                    }`}
                  >
                    {tok}
                  </button>
                );
              })}
            </div>

            {status === true && (
              <div className="text-xs font-semibold text-[#09523D] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Susunan ayat betul!</span>
              </div>
            )}

            {status === false && (
              <div
                dir="rtl"
                className="text-sm font-arabic font-bold text-[#991B1B]"
              >
                Susunan tepat: {item.correctOrder.join(" ")}
              </div>
            )}
          </div>
        );
      })()}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <QuestionNavButtons
          activeIdx={safeIdx}
          total={exercise.items.length}
          onPrev={() => setActiveIdx((i) => Math.max(0, i - 1))}
          onNext={() =>
            setActiveIdx((i) => Math.min(exercise.items.length - 1, i + 1))
          }
        />
        <button
          type="button"
          onClick={checkCurrent}
          className="px-5 py-2.5 rounded-xl bg-[#0D6E52] hover:bg-[#09523D] text-white text-sm font-semibold transition-colors cursor-pointer ml-auto"
        >
          Semak Susunan Ayat
        </button>
      </div>
    </div>
  );
}

/* ================= 6. COMPOSE SENTENCE (كَوِّنْ جُمْلَةً) ================= */
function ComposeSentenceActivity({
  exercise,
  onRecordScore,
  onPlayArabic,
}: {
  exercise: Extract<LessonExercise, { type: "compose_sentence" }>;
  onRecordScore: (c: number, t: number) => void;
  onPlayArabic: (id: string, text: string, mode?: TtsMode) => void;
}) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [showSample, setShowSample] = useState<Record<string, boolean>>({});
  const [activeIdx, setActiveIdx] = useState(0);

  const safeIdx = Math.min(activeIdx, Math.max(0, exercise.items.length - 1));
  const activeItem = exercise.items[safeIdx];

  const appendChip = (id: string, promptWord: string, chip: string) => {
    soundEffects.tap();
    const existing = (drafts[id] ?? promptWord).trim();
    const nextText = existing.includes(chip) ? existing : `${existing} ${chip}`;
    setDrafts((prev) => ({ ...prev, [id]: nextText }));
  };

  const confirmSentence = (id: string, promptWord: string) => {
    const val = (drafts[id] ?? promptWord).trim();
    if (!val || val.split(/\s+/).length < 2) return;
    const next = completedIds.includes(id)
      ? completedIds
      : [...completedIds, id];
    setCompletedIds(next);
    soundEffects.correct();
    const item = exercise.items.find((it) => it.id === id);
    if (
      item &&
      normalizeNahuArabic(val) === normalizeNahuArabic(item.sampleSentenceAr)
    ) {
      onPlayArabic(`comp-sent-${id}`, item.sampleSentenceAr, "passage");
    }
    onRecordScore(next.length, exercise.items.length);
  };

  const statuses: QuestionStepStatus[] = exercise.items.map((it) => {
    if (completedIds.includes(it.id)) return "correct";
    return (drafts[it.id] ?? "").trim() ? "attempted" : "unanswered";
  });

  return (
    <div className="space-y-4">
      <div className="p-3.5 rounded-xl bg-[#FDF5E6] border border-[#E2E6DF] text-sm flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-[#8A5A0F]">Contoh:</span>
        <span dir="rtl" className="font-arabic text-lg font-bold text-[#1B2420]">
          <ColoredTashkeelText text={exercise.exampleAr} />
        </span>
      </div>

      <QuestionStepperBar
        total={exercise.items.length}
        activeIdx={safeIdx}
        statuses={statuses}
        onSelect={setActiveIdx}
      />

      {activeItem && (() => {
        const item = activeItem;
        const idx = safeIdx;
        const value = drafts[item.id] ?? item.starterAr ?? item.promptWord;
        const isDone = completedIds.includes(item.id);
        return (
          <div
            key={item.id}
            className="p-4 rounded-xl bg-[#FBFBF8] border border-[#E2E6DF] space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#526058]">
                  Soalan {idx + 1} / {exercise.items.length}
                </span>
                <span
                  dir="rtl"
                  className="font-arabic-display text-xl font-bold text-[#1B2420]"
                >
                  <ColoredTashkeelText text={item.promptWord} />
                </span>
                <span className="text-xs text-[#526058]">
                  ({item.meaningBm})
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setShowSample((s) => ({ ...s, [item.id]: !s[item.id] }))
                }
                className="text-xs font-medium text-[#C4841D] hover:underline cursor-pointer"
              >
                {showSample[item.id] ? "Sembunyi contoh" : "Lihat contoh ayat"}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#526058]">Tambah perkataan:</span>
              <div dir="rtl" className="flex flex-wrap gap-1.5">
                {item.starterChips.map((chip, cIdx) => (
                  <button
                    key={`${chip}-${cIdx}`}
                    type="button"
                    onClick={() => appendChip(item.id, item.promptWord, chip)}
                    className="px-2.5 py-1 rounded-lg bg-white border border-[#E2E6DF] font-arabic text-base font-bold text-[#1B2420] hover:border-[#0D6E52] cursor-pointer"
                  >
                    + <ColoredTashkeelText text={chip} />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                dir="rtl"
                value={value}
                onChange={(e) =>
                  setDrafts((p) => ({ ...p, [item.id]: e.target.value }))
                }
                className="flex-1 px-4 py-2.5 rounded-xl bg-white border border-[#CBD5CE] font-arabic text-xl text-[#1B2420] focus:outline-none focus:border-[#0D6E52]"
              />
              <button
                type="button"
                onClick={() => confirmSentence(item.id, item.promptWord)}
                className="px-4 py-2.5 rounded-xl bg-[#E9F4EF] border border-[#0D6E52]/30 text-[#09523D] text-xs font-semibold hover:bg-[#DCEEE6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {isDone ? "✓ Disimpan" : "Simpan Ayat"}
              </button>
            </div>

            {showSample[item.id] && (
              <div className="p-3 rounded-lg bg-[#E9F4EF] text-sm flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div
                    dir="rtl"
                    className="font-arabic text-lg font-bold text-[#1B2420]"
                  >
                    <ColoredTashkeelText text={item.sampleSentenceAr} />
                  </div>
                  <div className="text-xs text-[#526058]">
                    {item.sampleTranslationBm}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onPlayArabic(
                      `sample-${item.id}`,
                      item.sampleSentenceAr,
                      "passage"
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#0D6E52]/30 text-xs font-medium text-[#0D6E52] cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Dengar
                </button>
              </div>
            )}
          </div>
        );
      })()}

      <div className="flex justify-start pt-1">
        <QuestionNavButtons
          activeIdx={safeIdx}
          total={exercise.items.length}
          onPrev={() => setActiveIdx((i) => Math.max(0, i - 1))}
          onNext={() =>
            setActiveIdx((i) => Math.min(exercise.items.length - 1, i + 1))
          }
        />
      </div>
    </div>
  );
}
