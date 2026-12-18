export interface NahuExample {
  id: string;
  ar: string;
  bm: string;
  focusTokensAr?: string[];
  grammarNoteBm?: string;
}

export interface NahuRule {
  id: string;
  number: number;
  titleAr: string;
  titleBm: string;
  definitionAr: string;
  definitionBm: string;
  patternAr?: string;
  examplesAr: string[];
  tone?: "emerald" | "gold" | "sky" | "neutral";
}

export interface NahuComparisonRow {
  id: string;
  rightAr: string;
  leftAr: string;
  bm: string;
}

export interface NahuComparisonTable {
  id: string;
  titleAr: string;
  titleBm: string;
  rightHeaderAr: string;
  leftHeaderAr: string;
  rows: NahuComparisonRow[];
}

export interface NahuSummaryBranch {
  id: string;
  labelAr: string;
  labelBm: string;
  exampleAr: string;
  exampleBm?: string;
  tone?: "emerald" | "gold" | "sky" | "purple";
}

export interface NahuTerm {
  id: string;
  termAr: string;
  meaningBm: string;
  exampleAr: string;
  explanationBm: string;
}

export interface TableExtractColumn {
  labelAr: string;
  labelBm: string;
}

export interface TableExtractRow {
  id: string;
  sentenceAr: string;
  translationBm: string;
  isExample?: boolean;
  expectedColumns: string[][];
}

export interface TransformItem {
  id: string;
  promptAr: string;
  answerAr: string;
  acceptableAnswersAr?: string[];
  translationBm: string;
  wordChips?: string[];
  optionsAr?: string[];
  secondaryLabelAr?: string;
  secondaryAnswerAr?: string;
  secondaryAcceptableAnswersAr?: string[];
  secondaryChips?: string[];
}

export interface FillBlankItem {
  id: string;
  beforeAr: string;
  afterAr: string;
  options: string[];
  answerAr: string;
  translationBm: string;
}

export interface MatchPairItem {
  id: string;
  rightAr: string;
  leftAr: string;
  meaningBm: string;
}

export interface ReorderSentenceItem {
  id: string;
  tokens: string[];
  correctOrder: string[];
  translationBm: string;
}

export interface ComposeSentenceItem {
  id: string;
  promptWord: string;
  meaningBm: string;
  starterAr?: string;
  sampleSentenceAr: string;
  sampleTranslationBm: string;
  starterChips: string[];
}

export type LessonExercise =
  | {
      id: string;
      code: string;
      type: "table_extract";
      titleAr: string;
      titleBm: string;
      columns: TableExtractColumn[];
      rows: TableExtractRow[];
    }
  | {
      id: string;
      code: string;
      type: "transform_sentence";
      titleAr: string;
      titleBm: string;
      instructionLabelBm: string;
      exampleAr: string;
      items: TransformItem[];
    }
  | {
      id: string;
      code: string;
      type: "fill_blank";
      titleAr: string;
      titleBm: string;
      wordBank?: string[];
      exampleAr?: string;
      items: FillBlankItem[];
    }
  | {
      id: string;
      code: string;
      type: "match_pairs";
      titleAr: string;
      titleBm: string;
      modeLabelBm: string;
      items: MatchPairItem[];
    }
  | {
      id: string;
      code: string;
      type: "reorder_sentence";
      titleAr: string;
      titleBm: string;
      exampleAr: string;
      items: ReorderSentenceItem[];
    }
  | {
      id: string;
      code: string;
      type: "compose_sentence";
      titleAr: string;
      titleBm: string;
      exampleAr: string;
      items: ComposeSentenceItem[];
    };

export interface NahuLesson {
  id: number;
  section: "basics" | "syntax";
  pageRange: string;
  titleAr: string;
  titleBm: string;
  subtitleBm: string;
  themeColor: "emerald" | "gold" | "sky";
  heroImage?: string;
  heroCaptionBm?: string;
  focusFormulaAr: string;
  focusFormulaBm: string;
  examples: NahuExample[];
  rules: NahuRule[];
  comparisonTable?: NahuComparisonTable;
  summaryRootAr: string;
  summaryRootBm: string;
  summaryBranches: NahuSummaryBranch[];
  terms: NahuTerm[];
  exercises: LessonExercise[];
}

export interface LessonProgress {
  readingCompleted: boolean;
  termsExploredIds: string[];
  exerciseScores: Record<string, { correct: number; total: number }>;
}

export interface ProgressState {
  lessons: Record<number, LessonProgress>;
  lastView: "cover" | "home" | "toc" | "lesson" | "achievements";
  lastLessonId: number;
}
