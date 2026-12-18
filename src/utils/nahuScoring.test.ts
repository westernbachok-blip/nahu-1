import test from "node:test";
import assert from "node:assert/strict";
import {
  computeLessonStars,
  extractUnderlinedSegments,
  gradeSentenceOrder,
  gradeTableExtractRow,
  gradeTransformAnswer,
  normalizeNahuArabic,
  splitSentenceForExtraction,
  stripHighlightMarkers,
} from "./nahuScoring";
import { LESSONS } from "../data";

test("normalizeNahuArabic strips tashkeel and normalizes alif/ta marbutah", () => {
  assert.equal(normalizeNahuArabic("أَحْمَدُ"), "احمد");
  assert.equal(normalizeNahuArabic("اَلْمَدْرَسَةُ."), "المدرسه");
  assert.equal(normalizeNahuArabic("إِلَى"), "الي");
});

test("extractUnderlinedSegments parses [[...]] markers accurately", () => {
  const segs = extractUnderlinedSegments("[[فَتَحَ]] عُثْمَانُ الْبَابَ");
  assert.deepEqual(segs, [
    { text: "فَتَحَ", underlined: true },
    { text: " عُثْمَانُ الْبَابَ", underlined: false },
  ]);
  assert.equal(
    stripHighlightMarkers("[[فَتَحَ]] عُثْمَانُ الْبَابَ"),
    "فَتَحَ عُثْمَانُ الْبَابَ"
  );
});

test("splitSentenceForExtraction strips punctuation cleanly", () => {
  assert.deepEqual(
    splitSentenceForExtraction("ذَهَبَ أَحْمَدُ إِلَى الْمَدْرَسَةِ."),
    ["ذَهَبَ", "أَحْمَدُ", "إِلَى", "الْمَدْرَسَةِ"]
  );
});

test("gradeTableExtractRow validates columns regardless of diacritics or empty columns", () => {
  const row = {
    id: "r1",
    sentenceAr: "التِّلْمِيذُ فِي الْفَصْلِ.",
    translationBm: "Murid itu di dalam kelas.",
    expectedColumns: [["التلميذ", "الفصل"], [], ["في"]],
  };
  assert.equal(
    gradeTableExtractRow(row, [["الْفَصْلِ", "التِّلْمِيذُ"], [], ["فِي"]]),
    true
  );
  assert.equal(
    gradeTableExtractRow(row, [["التِّلْمِيذُ"], ["فِي"], []]),
    false
  );
});

test("gradeTransformAnswer handles primary & secondary transforms diacritic-insensitively", () => {
  const item = {
    id: "t1",
    promptAr: "كَتَبَ",
    answerAr: "يَكْتُبُ",
    acceptableAnswersAr: ["تَكْتُبُ"],
    translationBm: "Menulis",
    secondaryLabelAr: "الْأَمْرُ",
    secondaryAnswerAr: "اُكْتُبْ",
  };
  assert.deepEqual(gradeTransformAnswer(item, "يكتب", "اكتب"), {
    primaryCorrect: true,
    secondaryCorrect: true,
    allCorrect: true,
  });
  assert.deepEqual(gradeTransformAnswer(item, "تكتب", "اكتب"), {
    primaryCorrect: true,
    secondaryCorrect: true,
    allCorrect: true,
  });
  assert.deepEqual(gradeTransformAnswer(item, "يكتب", "غلط"), {
    primaryCorrect: true,
    secondaryCorrect: false,
    allCorrect: false,
  });
});

test("gradeSentenceOrder grades Arabic token sequences accurately", () => {
  assert.equal(
    gradeSentenceOrder(["ذهب", "أحمد", "إلى", "المدرسة"], ["ذَهَبَ", "أَحْمَدُ", "إِلَى", "الْمَدْرَسَةِ"]),
    true
  );
  assert.equal(
    gradeSentenceOrder(["أحمد", "ذهب", "إلى", "المدرسة"], ["ذَهَبَ", "أَحْمَدُ", "إِلَى", "الْمَدْرَسَةِ"]),
    false
  );
});

test("computeLessonStars awards 0 to 3 stars properly", () => {
  const lesson = LESSONS[0];
  assert.equal(computeLessonStars(lesson, undefined), 0);
  assert.equal(
    computeLessonStars(lesson, {
      readingCompleted: true,
      termsExploredIds: [],
      exerciseScores: {},
    }),
    1
  );
  assert.equal(
    computeLessonStars(lesson, {
      readingCompleted: true,
      termsExploredIds: ["1-t1", "1-t2"],
      exerciseScores: { "1-e1": { correct: 3, total: 5 } },
    }),
    3
  );
});
