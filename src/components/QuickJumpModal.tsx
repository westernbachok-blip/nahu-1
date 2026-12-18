import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, BookOpen, Network, Search, Sparkles, X } from "lucide-react";
import { LESSONS } from "../data";
import { normalizeArabicKey } from "../utils/arabicMorphology";
import { acquireBodyScrollLock } from "../utils/scrollLock";
import { soundEffects } from "../utils/soundEffects";
import { ColoredTashkeelText } from "./ColoredTashkeelText";
import type { LessonInitialStage } from "./TableOfContents";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onOpenLesson: (lessonId: number, stage?: LessonInitialStage) => void;
  onInspectWord: (word: string, context?: string) => void;
}

interface SearchHit {
  key: string;
  kind: "lesson" | "rule" | "term";
  titleBm: string;
  titleAr: string;
  subtitle: string;
  onPick: () => void;
}

export function QuickJumpModal({
  isOpen,
  onClose,
  onOpenLesson,
  onInspectWord,
}: Props) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setQuery("");
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const releaseLock = acquireBodyScrollLock();
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
      releaseLock();
    };
  }, [isOpen, onClose]);

  const allItems = useMemo<SearchHit[]>(() => {
    const list: SearchHit[] = [];

    for (const lesson of LESSONS) {
      list.push({
        key: `l-${lesson.id}`,
        kind: "lesson",
        titleBm: `Pelajaran ${lesson.id}: ${lesson.titleBm}`,
        titleAr: lesson.titleAr,
        subtitle: `${lesson.pageRange} · ${lesson.rules.length} kaedah · ${lesson.exercises.length} latihan`,
        onPick: () => {
          soundEffects.pageTurn();
          onClose();
          onOpenLesson(lesson.id, "read");
        },
      });

      for (const rule of lesson.rules) {
        list.push({
          key: `r-${lesson.id}-${rule.id}`,
          kind: "rule",
          titleBm: rule.titleBm,
          titleAr: rule.titleAr,
          subtitle: `Kaedah Pelajaran ${lesson.id} (${lesson.titleBm})`,
          onPick: () => {
            soundEffects.pageTurn();
            onClose();
            onOpenLesson(lesson.id, "read");
          },
        });
      }

      for (const term of lesson.terms) {
        list.push({
          key: `t-${lesson.id}-${term.id}`,
          kind: "term",
          titleBm: term.meaningBm,
          titleAr: term.termAr,
          subtitle: `Istilah Pelajaran ${lesson.id} (${lesson.titleBm})`,
          onPick: () => {
            soundEffects.inspectWord();
            onClose();
            onInspectWord(term.termAr, term.exampleAr);
          },
        });
      }
    }

    return list;
  }, [onClose, onInspectWord, onOpenLesson]);

  const results = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      return allItems.filter((item) => item.kind === "lesson").slice(0, 12);
    }
    const lowerBm = trimmed.toLowerCase();
    const normAr = normalizeArabicKey(trimmed);

    return allItems
      .filter((item) => {
        if (
          item.titleBm.toLowerCase().includes(lowerBm) ||
          item.subtitle.toLowerCase().includes(lowerBm)
        ) {
          return true;
        }
        if (normAr && normalizeArabicKey(item.titleAr).includes(normAr)) {
          return true;
        }
        return item.titleAr.includes(trimmed);
      })
      .slice(0, 24);
  }, [allItems, query]);

  if (!isOpen || typeof document === "undefined") return null;

  const kindLabel = (kind: SearchHit["kind"]) => {
    if (kind === "lesson") return "Pelajaran Nahu";
    if (kind === "rule") return "Kaedah";
    return "Istilah Nahu";
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-4 sm:pt-16 bg-[#14261E]/45 backdrop-blur-[4px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Carian pantas bab dan istilah Nahu"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-spotlight-in w-full max-w-2xl bg-white rounded-2xl border border-[#E2E6DF] shadow-[0_24px_60px_-14px_rgba(15,35,25,0.36)] overflow-hidden flex flex-col max-h-[min(80dvh,640px)]"
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E2E6DF]">
          <Search className="w-4 h-4 text-[#0D6E52] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            dir="auto"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari bab Nahu, kaedah (Isim, Fi'il, Fa'il, Zharaf) atau istilah Arab..."
            className="flex-1 bg-transparent text-sm text-[#1B2420] placeholder:text-[#526058] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F3F4EE] hover:bg-[#E2E6DF] flex items-center justify-center text-[#1B2420] cursor-pointer shrink-0"
            aria-label="Tutup carian"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-[#E2E6DF]/70">
          {results.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#526058]">
              Tiada padanan ditemui untuk &ldquo;{query}&rdquo;. Cuba kata kunci lain.
            </div>
          ) : (
            results.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={item.onPick}
                className="w-full px-4 sm:px-5 py-3 flex items-center justify-between gap-4 hover:bg-[#F5F7F3] text-left transition-colors cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-[11px] font-medium text-[#526058]">
                    {item.kind === "lesson" && <BookOpen className="w-3 h-3 text-[#0D6E52]" />}
                    {item.kind === "rule" && <Network className="w-3 h-3 text-[#0284C7]" />}
                    {item.kind === "term" && <Sparkles className="w-3 h-3 text-[#C4841D]" />}
                    <span>{kindLabel(item.kind)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{item.subtitle}</span>
                  </div>
                  <div className="text-sm font-semibold text-[#1B2420] truncate mt-0.5">
                    {item.titleBm}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    dir="rtl"
                    className="font-arabic text-lg font-bold text-[#0D6E52]"
                  >
                    <ColoredTashkeelText text={item.titleAr} />
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#526058]" />
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
