import type {
  LessonProgress,
  NahuLesson,
  TableExtractRow,
  TransformItem,
} from "../types/curriculum";

const HARAKAT_REGEX = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const PUNCTUATION_REGEX = /[.,،؟!؛:"'()\[\]{}«»\-–—]/g;

/**
 * Normalizes Arabic text for diacritic-insensitive, orthography-tolerant Nahu grading.
 */
export function normalizeNahuArabic(text: string): string {
  return text
    .trim()
    .replace(/\[\[|\]\]/g, "")
    .replace(HARAKAT_REGEX, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(PUNCTUATION_REGEX, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Removes [[...]] highlight markers from summary branch example sentences.
 */
export function stripHighlightMarkers(text: string): string {
  return text.replace(/\[\[|\]\]/g, "");
}

export interface UnderlinedSegment {
  text: string;
  underlined: boolean;
}

/**
 * Splits a sentence containing [[...]] markers into plain and underlined segments.
 */
export function extractUnderlinedSegments(text: string): UnderlinedSegment[] {
  const parts = text.split(/(\[\[[^\]]+\]\])/g);
  const segments: UnderlinedSegment[] = [];
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith("[[") && part.endsWith("]]")) {
      const inner = part.slice(2, -2);
      if (inner) segments.push({ text: inner, underlined: true });
    } else {
      segments.push({ text: part, underlined: false });
    }
  }
  return segments;
}

/**
 * Tokenizes an Arabic sentence into clickable words for table extraction exercises,
 * stripping sentence-level punctuation cleanly.
 */
export function splitSentenceForExtraction(sentence: string): string[] {
  return sentence
    .replace(PUNCTUATION_REGEX, " ")
    .split(/\s+/)
    .map((tok) => tok.trim())
    .filter(Boolean);
}

/**
 * Grades a table extraction question row across all columns regardless of diacritics
 * or token ordering within each column.
 */
export function gradeTableExtractRow(
  row: TableExtractRow,
  userColumns: string[][]
): boolean {
  for (let cIdx = 0; cIdx < row.expectedColumns.length; cIdx++) {
    const expected = (row.expectedColumns[cIdx] ?? [])
      .map(normalizeNahuArabic)
      .filter(Boolean)
      .sort();
    const actual = (userColumns[cIdx] ?? [])
      .map(normalizeNahuArabic)
      .filter(Boolean)
      .sort();

    if (expected.length !== actual.length) return false;
    for (let i = 0; i < expected.length; i++) {
      if (expected[i] !== actual[i]) return false;
    }
  }
  return true;
}

export interface TransformGradeResult {
  primaryCorrect: boolean;
  secondaryCorrect: boolean;
  allCorrect: boolean;
}

/**
 * Grades a sentence/phrase transformation exercise item, including optional secondary answer.
 */
export function gradeTransformAnswer(
  item: TransformItem,
  primaryInput: string,
  secondaryInput = ""
): TransformGradeResult {
  const acceptedPrimary = [
    item.answerAr,
    ...(item.acceptableAnswersAr ?? []),
  ]
    .map(normalizeNahuArabic)
    .filter(Boolean);
  const normPrimary = normalizeNahuArabic(primaryInput);
  const primaryCorrect =
    normPrimary.length > 0 && acceptedPrimary.includes(normPrimary);

  let secondaryCorrect = true;
  if (item.secondaryAnswerAr) {
    const acceptedSecondary = [
      item.secondaryAnswerAr,
      ...(item.secondaryAcceptableAnswersAr ?? []),
    ]
      .map(normalizeNahuArabic)
      .filter(Boolean);
    const normSecondary = normalizeNahuArabic(secondaryInput);
    secondaryCorrect =
      normSecondary.length > 0 && acceptedSecondary.includes(normSecondary);
  }

  return {
    primaryCorrect,
    secondaryCorrect,
    allCorrect: primaryCorrect && secondaryCorrect,
  };
}

/**
 * Grades an ordered token sequence against the target Arabic sentence order.
 */
export function gradeSentenceOrder(
  userTokens: string[],
  correctOrder: string[]
): boolean {
  if (userTokens.length !== correctOrder.length) return false;
  for (let i = 0; i < correctOrder.length; i++) {
    if (
      normalizeNahuArabic(userTokens[i] ?? "") !==
      normalizeNahuArabic(correctOrder[i] ?? "")
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Awards 0 to 3 stars for a lesson based on reading completion, term exploration,
 * and exercise performance.
 */
export function computeLessonStars(
  lesson: NahuLesson | undefined,
  lessonProgress?: LessonProgress
): number {
  if (!lesson || !lessonProgress) return 0;

  let stars = 0;
  if (lessonProgress.readingCompleted) {
    stars += 1;
  }

  const requiredTerms = Math.min(2, lesson.terms.length);
  if (
    lessonProgress.termsExploredIds.length > 0 &&
    lessonProgress.termsExploredIds.length >= requiredTerms
  ) {
    stars += 1;
  }

  const scores = Object.values(lessonProgress.exerciseScores);
  const totalCorrect = scores.reduce((sum, s) => sum + s.correct, 0);
  const totalItems = scores.reduce((sum, s) => sum + s.total, 0);
  if (scores.length > 0 && totalItems > 0 && totalCorrect / totalItems >= 0.5) {
    stars += 1;
  }

  return Math.min(3, stars);
}
