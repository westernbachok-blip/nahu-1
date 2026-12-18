import { NAHU_IMAGES, NAHU_LESSONS_1_TO_6 } from "./nahuLessons1To6";
import { NAHU_LESSONS_7_TO_12 } from "./nahuLessons7To12";
import type { NahuLesson } from "../types/curriculum";

export const LESSONS: NahuLesson[] = [
  ...NAHU_LESSONS_1_TO_6,
  ...NAHU_LESSONS_7_TO_12,
];

export { NAHU_IMAGES };
