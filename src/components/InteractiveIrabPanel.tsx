import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import {
  cleanArabicToken,
  normalizeArabicKey,
  tokenizeArabicSentence,
  type AiWordAnalysis,
} from "../utils/arabicMorphology";
import { soundEffects } from "../utils/soundEffects";
import { ColoredTashkeelText } from "./ColoredTashkeelText";
import { ArabicHoverText } from "./WordMeaningTooltip";

type RukunRoleId =
  | "mubtada"
  | "khabar"
  | "fail"
  | "naib_fail"
  | "maful_bih"
  | "mudhaf_ilayh"
  | "ism_majrur"
  | "naat"
  | "matuf"
  | "zharaf"
  | "hal"
  | "fiil_mudhari"
  | "fiil_madhi"
  | "fiil_amr"
  | "harf_jar"
  | "harf_atf"
  | "damir"
  | "ism_isyarah"
  | "ism_mawsul"
  | "munada"
  | "badal"
  | "tamyiz"
  | "ism_nasikh"
  | "harf"
  | "ism";

type RukunHukmId = "marfu" | "mansub" | "majrur" | "majzum" | "mabni";
type RukunSignId = "dammah" | "fathah" | "kasrah" | "sukun" | "huruf";

interface RoleOption {
  id: RukunRoleId;
  ar: string;
  bm: string;
  group: "ism" | "fiil" | "harf";
}

const ROLE_CATALOG: Record<RukunRoleId, RoleOption> = {
  mubtada: { id: "mubtada", ar: "مُبْتَدَأٌ", bm: "Subjek ayat namaan", group: "ism" },
  khabar: { id: "khabar", ar: "خَبَرٌ", bm: "Predikat / cerita", group: "ism" },
  fail: { id: "fail", ar: "فَاعِلٌ", bm: "Pelaku perbuatan", group: "ism" },
  naib_fail: { id: "naib_fail", ar: "نَائِبُ فَاعِلٍ", bm: "Pengganti pelaku (pasif)", group: "ism" },
  maful_bih: { id: "maful_bih", ar: "مَفْعُولٌ بِهِ", bm: "Objek perbuatan", group: "ism" },
  mudhaf_ilayh: { id: "mudhaf_ilayh", ar: "مُضَافٌ إِلَيْهِ", bm: "Kata sandaran milik", group: "ism" },
  ism_majrur: { id: "ism_majrur", ar: "اسْمٌ مَجْرُورٌ", bm: "Kata nama selepas huruf jar", group: "ism" },
  naat: { id: "naat", ar: "نَعْتٌ (صِفَةٌ)", bm: "Kata sifat / penerang", group: "ism" },
  matuf: { id: "matuf", ar: "مَعْطُوفٌ", bm: "Kata sambungan (selepas وَ/أَوْ)", group: "ism" },
  zharaf: { id: "zharaf", ar: "ظَرْفٌ", bm: "Keterangan masa / tempat", group: "ism" },
  hal: { id: "hal", ar: "حَالٌ", bm: "Keterangan keadaan", group: "ism" },
  fiil_mudhari: { id: "fiil_mudhari", ar: "فِعْلٌ مُضَارِعٌ", bm: "Kata kerja kini / akan datang", group: "fiil" },
  fiil_madhi: { id: "fiil_madhi", ar: "فِعْلٌ مَاضٍ", bm: "Kata kerja telah lampau", group: "fiil" },
  fiil_amr: { id: "fiil_amr", ar: "فِعْلُ أَمْرٍ", bm: "Kata kerja suruhan", group: "fiil" },
  harf_jar: { id: "harf_jar", ar: "حَرْفُ جَرٍّ", bm: "Kata sendi (jar)", group: "harf" },
  harf_atf: { id: "harf_atf", ar: "حَرْفُ عَطْفٍ", bm: "Kata hubung ('athaf)", group: "harf" },
  damir: { id: "damir", ar: "ضَمِيرٌ", bm: "Kata ganti nama", group: "ism" },
  ism_isyarah: { id: "ism_isyarah", ar: "اسْمُ إِشَارَةٍ", bm: "Kata tunjuk", group: "ism" },
  ism_mawsul: { id: "ism_mawsul", ar: "اسْمٌ مَوْصُولٌ", bm: "Kata hubung relatif", group: "ism" },
  munada: { id: "munada", ar: "مُنَادًى", bm: "Kata seruan (selepas يَا)", group: "ism" },
  badal: { id: "badal", ar: "بَدَلٌ", bm: "Kata ganti aposisi", group: "ism" },
  tamyiz: { id: "tamyiz", ar: "تَمْيِيزٌ", bm: "Kata penjelas (tamyiz)", group: "ism" },
  ism_nasikh: { id: "ism_nasikh", ar: "اسْمُ نَاسِخٍ", bm: "Isim bagi إِنَّ / كَانَ", group: "ism" },
  harf: { id: "harf", ar: "حَرْفٌ", bm: "Kata tugas / partikel", group: "harf" },
  ism: { id: "ism", ar: "اسْمٌ", bm: "Kata nama", group: "ism" },
};

const HUKM_OPTIONS: { id: RukunHukmId; ar: string; bm: string }[] = [
  { id: "marfu", ar: "مَرْفُوعٌ", bm: "Marfu' (Rafa')" },
  { id: "mansub", ar: "مَنْصُوبٌ", bm: "Mansub (Nasab)" },
  { id: "majrur", ar: "مَجْرُورٌ", bm: "Majrur (Jar)" },
  { id: "majzum", ar: "مَجْزُومٌ", bm: "Majzum (Jazam)" },
  { id: "mabni", ar: "مَبْنِيٌّ", bm: "Mabni (Tetap)" },
];

const SIGN_OPTIONS: { id: RukunSignId; ar: string; bm: string }[] = [
  { id: "dammah", ar: "الضَّمَّةُ (ـُ / ـٌ)", bm: "Baris Depan" },
  { id: "fathah", ar: "الفَتْحَةُ (ـَ / ـً)", bm: "Baris Atas" },
  { id: "kasrah", ar: "الكَسْرَةُ (ـِ / ـٍ)", bm: "Baris Bawah" },
  { id: "sukun", ar: "السُّكُونُ (ـْ)", bm: "Baris Mati" },
  { id: "huruf", ar: "حَرْفُ إِعْرَابٍ (و / ي / ا / ن)", bm: "Tanda Huruf" },
];

function detectActualRole(irab: AiWordAnalysis["irab"]): RukunRoleId {
  const p = normalizeArabicKey(irab.positionAr);
  if (p.includes("مبتدا")) return "mubtada";
  if (p.includes("خبر")) return "khabar";
  if (p.includes("نائب فاعل")) return "naib_fail";
  if (p.includes("فاعل")) return "fail";
  if (p.includes("مفعول به") || p.includes("مفعول مطلق") || p.includes("مفعول لاجله")) {
    return "maful_bih";
  }
  if (p.includes("مضاف اليه")) return "mudhaf_ilayh";
  if (p.includes("اسم مجرور") || p.includes("جار ومجرور") || p.includes("شبه جمله")) {
    return "ism_majrur";
  }
  if (p.includes("حرف جر")) return "harf_jar";
  if (p.includes("حرف عطف")) return "harf_atf";
  if (p.includes("نعت") || p.includes("صفه")) return "naat";
  if (p.includes("معطوف")) return "matuf";
  if (p.includes("ظرف")) return "zharaf";
  if (p.includes("حال")) return "hal";
  if (p.includes("فعل مضارع") || p.includes("فعل الشرط") || p.includes("جواب الشرط")) {
    return "fiil_mudhari";
  }
  if (p.includes("فعل ماض")) return "fiil_madhi";
  if (p.includes("فعل امر")) return "fiil_amr";
  if (p.includes("ضمير")) return "damir";
  if (p.includes("منادي")) return "munada";
  if (p.includes("تمييز")) return "tamyiz";
  if (p.includes("بدل")) return "badal";
  if (p.includes("اسم اشاره")) return "ism_isyarah";
  if (p.includes("اسم موصول")) return "ism_mawsul";
  if (p.includes("اسم ان") || p.includes("اسم كان")) return "ism_nasikh";
  if (p.includes("حرف")) return "harf";
  if (p.includes("مجرور")) return "ism_majrur";
  return "ism";
}

function detectActualHukm(irab: AiWordAnalysis["irab"]): RukunHukmId {
  const pos = normalizeArabicKey(irab.positionAr);
  const sign = normalizeArabicKey(irab.signAr);
  const full = normalizeArabicKey(irab.irabAr);

  if (
    pos.includes("مبني") ||
    sign.includes("مبني") ||
    pos.startsWith("حرف") ||
    pos.includes("فعل ماض") ||
    pos.includes("فعل امر")
  ) {
    return "mabni";
  }
  if (pos.includes("مرفوع") || full.includes("مرفوع") || pos.includes("في محل رفع")) {
    return "marfu";
  }
  if (pos.includes("منصوب") || full.includes("منصوب") || pos.includes("في محل نصب")) {
    return "mansub";
  }
  if (pos.includes("مجرور") || full.includes("مجرور") || pos.includes("في محل جر")) {
    return "majrur";
  }
  if (pos.includes("مجزوم") || full.includes("مجزوم") || pos.includes("في محل جزم")) {
    return "majzum";
  }
  return "mabni";
}

function detectActualSign(irab: AiWordAnalysis["irab"]): RukunSignId {
  const s = normalizeArabicKey(`${irab.signAr} ${irab.irabAr}`);
  if (
    s.includes("الواو") ||
    s.includes("الياء") ||
    s.includes("الالف") ||
    s.includes("ثبوت النون") ||
    s.includes("حذف")
  ) {
    return "huruf";
  }
  if (s.includes("ضمه") || s.includes("الضم") || s.includes("مرفوع بالتنوين")) {
    return "dammah";
  }
  if (s.includes("فتحه") || s.includes("الفتح")) return "fathah";
  if (s.includes("كسره") || s.includes("الكسر")) return "kasrah";
  if (s.includes("سكون") || s.includes("مبني")) return "sukun";
  if (s.includes("التنوين")) return "dammah";
  return "sukun";
}

function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildRoleChoices(actualRole: RukunRoleId, seedKey: string): RoleOption[] {
  const actual = ROLE_CATALOG[actualRole];
  let distractorPool: RukunRoleId[];

  if (actual.group === "fiil") {
    distractorPool = ["fiil_mudhari", "fiil_madhi", "fiil_amr", "fail", "mubtada", "maful_bih"];
  } else if (actual.group === "harf") {
    distractorPool = ["harf_jar", "harf_atf", "harf", "ism_majrur", "zharaf", "damir"];
  } else {
    distractorPool = [
      "mubtada",
      "khabar",
      "fail",
      "maful_bih",
      "ism_majrur",
      "mudhaf_ilayh",
      "naat",
      "zharaf",
      "matuf",
    ];
  }

  const distractors = distractorPool.filter((id) => id !== actualRole);
  const h = deterministicHash(seedKey);
  const pickedDistractors: RukunRoleId[] = [];
  for (let i = 0; i < distractors.length && pickedDistractors.length < 3; i += 1) {
    const idx = (h + i * 3) % distractors.length;
    const candidate = distractors[idx];
    if (!pickedDistractors.includes(candidate)) {
      pickedDistractors.push(candidate);
    }
  }
  for (const d of distractors) {
    if (pickedDistractors.length >= 3) break;
    if (!pickedDistractors.includes(d)) pickedDistractors.push(d);
  }

  const list = [actual, ...pickedDistractors.map((id) => ROLE_CATALOG[id])];
  // Deterministic Fisher-Yates shuffle
  let state = h || 1;
  for (let i = list.length - 1; i > 0; i -= 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
  return list;
}

function extractEndingCluster(vocalizedWord: string): string {
  const cleaned = cleanArabicToken(vocalizedWord);
  const chars = Array.from(cleaned);
  if (chars.length === 0) return vocalizedWord;

  let i = chars.length - 1;
  let ending = "";
  while (i >= 0 && /[\u064B-\u065F\u0670]/.test(chars[i])) {
    ending = chars[i] + ending;
    i -= 1;
  }
  if (i >= 0) {
    ending = chars[i] + ending;
  }
  return ending || cleaned;
}

interface Props {
  cleanedWord: string;
  contextSentence?: string;
  aiData: AiWordAnalysis;
  onInspectWord: (word: string, contextSentence?: string) => void;
}

export function InteractiveIrabPanel({
  cleanedWord,
  contextSentence,
  aiData,
  onInspectWord,
}: Props) {
  const activeSentence = (contextSentence ?? "").trim() || aiData.exampleSentenceAr;
  const sentenceTokens = useMemo(
    () => tokenizeArabicSentence(activeSentence),
    [activeSentence]
  );

  const actualRole = useMemo(() => detectActualRole(aiData.irab), [aiData.irab]);
  const actualHukm = useMemo(() => detectActualHukm(aiData.irab), [aiData.irab]);
  const actualSign = useMemo(() => detectActualSign(aiData.irab), [aiData.irab]);

  const roleChoices = useMemo(
    () => buildRoleChoices(actualRole, `${cleanedWord}|${activeSentence}`),
    [actualRole, cleanedWord, activeSentence]
  );

  const endingCluster = useMemo(
    () => extractEndingCluster(aiData.vocalizedAr || cleanedWord),
    [aiData.vocalizedAr, cleanedWord]
  );

  // Per-rukun interactive state: user chooses until correct, tracking wrong picks for educational feedback
  const [solvedRole, setSolvedRole] = useState(false);
  const [wrongRoles, setWrongRoles] = useState<RukunRoleId[]>([]);

  const [solvedHukm, setSolvedHukm] = useState(false);
  const [wrongHukms, setWrongHukms] = useState<RukunHukmId[]>([]);

  const [solvedSign, setSolvedSign] = useState(false);
  const [wrongSigns, setWrongSigns] = useState<RukunSignId[]>([]);

  useEffect(() => {
    setSolvedRole(false);
    setWrongRoles([]);
    setSolvedHukm(false);
    setWrongHukms([]);
    setSolvedSign(false);
    setWrongSigns([]);
  }, [cleanedWord, activeSentence]);

  const normalizedTarget = normalizeArabicKey(cleanedWord);
  const solvedCount = (solvedRole ? 1 : 0) + (solvedHukm ? 1 : 0) + (solvedSign ? 1 : 0);
  const allSolved = solvedCount === 3;
  const hasInteracted =
    solvedCount > 0 ||
    wrongRoles.length > 0 ||
    wrongHukms.length > 0 ||
    wrongSigns.length > 0;

  const handleReset = () => {
    soundEffects.tap();
    setSolvedRole(false);
    setWrongRoles([]);
    setSolvedHukm(false);
    setWrongHukms([]);
    setSolvedSign(false);
    setWrongSigns([]);
  };

  const handleChooseRole = (id: RukunRoleId) => {
    if (solvedRole) return;
    if (id === actualRole) {
      soundEffects.correct();
      setSolvedRole(true);
    } else {
      soundEffects.wrong();
      setWrongRoles((prev) => (prev.includes(id) ? prev : [...prev, id]));
    }
  };

  const handleChooseHukm = (id: RukunHukmId) => {
    if (solvedHukm) return;
    if (id === actualHukm) {
      soundEffects.correct();
      setSolvedHukm(true);
    } else {
      soundEffects.wrong();
      setWrongHukms((prev) => (prev.includes(id) ? prev : [...prev, id]));
    }
  };

  const handleChooseSign = (id: RukunSignId) => {
    if (solvedSign) return;
    if (id === actualSign) {
      soundEffects.correct();
      setSolvedSign(true);
    } else {
      soundEffects.wrong();
      setWrongSigns((prev) => (prev.includes(id) ? prev : [...prev, id]));
    }
  };

  const actualRoleMeta = ROLE_CATALOG[actualRole];
  const actualHukmMeta = HUKM_OPTIONS.find((h) => h.id === actualHukm)!;
  const actualSignMeta = SIGN_OPTIONS.find((s) => s.id === actualSign)!;

  return (
    <div className="space-y-4">
      {/* 1. Interactive Sentence Context Word-Walker (No reading buttons) */}
      {activeSentence && (
        <div className="p-4 rounded-2xl bg-white border border-[#E2E6DF] space-y-2.5">
          <div>
            <div className="text-xs font-bold text-[#1B2420]">
              Ayat Konteks (Klik perkataan lain untuk tukar sasaran)
            </div>
            <p className="text-[11px] text-[#526058]">
              Pilih rukun i&apos;rab bagi perkataan yang disorot hijau di bawah
            </p>
          </div>
          <div
            dir="rtl"
            className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-[#FBFBF8] border border-[#E2E6DF]"
          >
            {sentenceTokens.map((tok, idx) => {
              if (!tok.isArabicWord) {
                return tok.text.trim() ? (
                  <span key={idx} className="text-[#526058] font-arabic text-lg">
                    {tok.text}
                  </span>
                ) : null;
              }

              const isCurrent =
                cleanArabicToken(tok.cleanWord) === cleanedWord ||
                normalizeArabicKey(tok.cleanWord) === normalizedTarget;

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (isCurrent) return;
                    soundEffects.inspectWord();
                    onInspectWord(tok.cleanWord, activeSentence);
                  }}
                  className={`px-3 py-1.5 rounded-xl border text-right transition-all ${
                    isCurrent
                      ? "bg-[#E9F4EF] border-[#0D6E52]/50 text-[#09523D] shadow-xs cursor-default"
                      : "bg-white border-[#E2E6DF] text-[#1B2420] hover:border-[#0284C7] hover:bg-[#EBF6FC]/50 cursor-pointer"
                  }`}
                >
                  <div className="font-arabic text-lg sm:text-xl font-bold leading-snug">
                    {isCurrent ? (
                      tok.text
                    ) : (
                      <ColoredTashkeelText
                        text={tok.text}
                        hoverContext={activeSentence}
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. Arkan I'rab Live Formula Strip */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#0284C7]/25 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E2E6DF]">
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-[#0369A1]">
              Arkan I&apos;rab Interaktif ({solvedCount}/3 Rukun Dilengkapkan)
            </h3>
            <p className="text-[11px] text-[#526058]">
              Lengkapkan ketiga-tiga rukun i&apos;rab dengan memilih jawapan yang tepat bagi setiap rukun
            </p>
          </div>
          <div className="flex items-center gap-2">
            {hasInteracted && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FBFBF8] border border-[#E2E6DF] text-[11px] font-semibold text-[#526058] hover:text-[#1B2420] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}
            <span
              dir="rtl"
              className="font-arabic-display text-base font-bold text-[#0369A1]"
            >
              <ColoredTashkeelText text="أَرْكَانُ الإِعْرَابِ" disableHoverTooltip />
            </span>
          </div>
        </div>

        {/* 3 Live Rukun Slots */}
        <div dir="rtl" className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div
            className={`p-3 rounded-xl border text-center transition-colors ${
              solvedRole
                ? "bg-[#E9F4EF] border-[#0D6E52]/50"
                : "bg-[#FBFBF8] border-dashed border-[#CBD3CC]"
            }`}
          >
            <div dir="ltr" className="text-[11px] font-semibold text-[#526058]">
              Rukun 1 · Kedudukan (<ArabicHoverText text="المَوْقِعُ" />)
            </div>
            <div className="font-arabic-display text-xl font-bold text-[#1B2420] mt-1">
              {solvedRole ? (
                <ColoredTashkeelText text={actualRoleMeta.ar} disableHoverTooltip />
              ) : (
                <span className="text-sm font-sans text-[#8A948D]">Belum dipilih</span>
              )}
            </div>
            {solvedRole && (
              <div dir="ltr" className="text-[11px] font-medium text-[#09523D] mt-0.5">
                {actualRoleMeta.bm}
              </div>
            )}
          </div>

          <div
            className={`p-3 rounded-xl border text-center transition-colors ${
              solvedHukm
                ? "bg-[#E9F4EF] border-[#0D6E52]/50"
                : "bg-[#FBFBF8] border-dashed border-[#CBD3CC]"
            }`}
          >
            <div dir="ltr" className="text-[11px] font-semibold text-[#526058]">
              Rukun 2 · Hukum (<ArabicHoverText text="الحُكْمُ" />)
            </div>
            <div className="font-arabic-display text-xl font-bold text-[#1B2420] mt-1">
              {solvedHukm ? (
                <ColoredTashkeelText text={actualHukmMeta.ar} disableHoverTooltip />
              ) : (
                <span className="text-sm font-sans text-[#8A948D]">Belum dipilih</span>
              )}
            </div>
            {solvedHukm && (
              <div dir="ltr" className="text-[11px] font-medium text-[#09523D] mt-0.5">
                {actualHukmMeta.bm}
              </div>
            )}
          </div>

          <div
            className={`p-3 rounded-xl border text-center transition-colors ${
              solvedSign
                ? "bg-[#E9F4EF] border-[#0D6E52]/50"
                : "bg-[#FBFBF8] border-dashed border-[#CBD3CC]"
            }`}
          >
            <div dir="ltr" className="text-[11px] font-semibold text-[#526058]">
              Rukun 3 · Tanda (<ArabicHoverText text="العَلَامَةُ" />)
            </div>
            <div className="font-arabic-display text-xl font-bold text-[#1B2420] mt-1">
              {solvedSign ? (
                <ColoredTashkeelText text={actualSignMeta.ar} disableHoverTooltip />
              ) : (
                <span className="text-sm font-sans text-[#8A948D]">Belum dipilih</span>
              )}
            </div>
            {solvedSign && (
              <div dir="ltr" className="text-[11px] font-medium text-[#09523D] mt-0.5">
                {actualSignMeta.bm}
              </div>
            )}
          </div>
        </div>

        {/* RUKUN 1 PICKER */}
        <div className="p-3.5 sm:p-4 rounded-xl bg-[#FBFBF8] border border-[#E2E6DF] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-[#0369A1] text-white text-[10px] font-bold">
                Rukun 1
              </span>
              <span className="text-xs font-bold text-[#1B2420]">
                Pilih Kedudukan I&apos;rab (<ArabicHoverText text="المَوْقِعُ الإِعْرَابِيُّ" />)
              </span>
            </div>
            {solvedRole && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0D6E52]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Tepat
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {roleChoices.map((opt) => {
              const isCorrectChosen = solvedRole && opt.id === actualRole;
              const isWrongTried = wrongRoles.includes(opt.id);

              let cls =
                "bg-white border-[#E2E6DF] text-[#1B2420] hover:border-[#0284C7]";
              if (isCorrectChosen) {
                cls = "bg-[#E9F4EF] border-[#0D6E52] text-[#09523D]";
              } else if (isWrongTried) {
                cls = "bg-[#FCEEEC] border-[#C83E37] text-[#991B1B]";
              } else if (solvedRole) {
                cls = "bg-white/60 border-[#E2E6DF] text-[#526058] opacity-65";
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={solvedRole}
                  onClick={() => handleChooseRole(opt.id)}
                  className={`p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                    solvedRole ? "cursor-default" : "cursor-pointer"
                  } ${cls}`}
                >
                  <div>
                    <div dir="rtl" className="font-arabic-display text-lg font-bold text-right">
                      <ColoredTashkeelText text={opt.ar} disableHoverTooltip />
                    </div>
                    <div className="text-[11px] font-medium opacity-85">{opt.bm}</div>
                  </div>
                  {isCorrectChosen && <CheckCircle2 className="w-4 h-4 text-[#0D6E52] shrink-0" />}
                  {isWrongTried && !isCorrectChosen && (
                    <XCircle className="w-4 h-4 text-[#C83E37] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
          {!solvedRole && wrongRoles.length > 0 && (
            <p className="text-[11px] font-medium text-[#991B1B]">
              Kurang tepat — cuba pilih kedudukan yang lain dalam ayat ini.
            </p>
          )}
        </div>

        {/* RUKUN 2 PICKER */}
        <div className="p-3.5 sm:p-4 rounded-xl bg-[#FBFBF8] border border-[#E2E6DF] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-[#0369A1] text-white text-[10px] font-bold">
                Rukun 2
              </span>
              <span className="text-xs font-bold text-[#1B2420]">
                Pilih Hukum / Keadaan I&apos;rab (<ArabicHoverText text="الحُكْمُ الإِعْرَابِيُّ" />)
              </span>
            </div>
            {solvedHukm && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0D6E52]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Tepat
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {HUKM_OPTIONS.map((opt) => {
              const isCorrectChosen = solvedHukm && opt.id === actualHukm;
              const isWrongTried = wrongHukms.includes(opt.id);

              let cls =
                "bg-white border-[#E2E6DF] text-[#1B2420] hover:border-[#0284C7]";
              if (isCorrectChosen) {
                cls = "bg-[#E9F4EF] border-[#0D6E52] text-[#09523D]";
              } else if (isWrongTried) {
                cls = "bg-[#FCEEEC] border-[#C83E37] text-[#991B1B]";
              } else if (solvedHukm) {
                cls = "bg-white/60 border-[#E2E6DF] text-[#526058] opacity-65";
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={solvedHukm}
                  onClick={() => handleChooseHukm(opt.id)}
                  className={`p-2.5 rounded-xl border text-center space-y-0.5 transition-colors ${
                    solvedHukm ? "cursor-default" : "cursor-pointer"
                  } ${cls}`}
                >
                  <div dir="rtl" className="font-arabic-display text-lg font-bold">
                    <ColoredTashkeelText text={opt.ar} disableHoverTooltip />
                  </div>
                  <div className="text-[11px] font-medium opacity-85">{opt.bm}</div>
                </button>
              );
            })}
          </div>
          {!solvedHukm && wrongHukms.length > 0 && (
            <p className="text-[11px] font-medium text-[#991B1B]">
              Belum tepat — perhatikan baris akhir dan jenis kata (Mu&apos;rab atau Mabni).
            </p>
          )}
        </div>

        {/* RUKUN 3 PICKER */}
        <div className="p-3.5 sm:p-4 rounded-xl bg-[#FBFBF8] border border-[#E2E6DF] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-[#0369A1] text-white text-[10px] font-bold">
                Rukun 3
              </span>
              <span className="text-xs font-bold text-[#1B2420]">
                Pilih Tanda I&apos;rab (<ArabicHoverText text="عَلَامَةُ الإِعْرَابِ" />)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#526058]">Huruf akhir:</span>
              <span
                dir="rtl"
                className="font-arabic-display text-xl font-bold px-2 py-0.5 rounded-lg bg-[#FDF5E6] border border-[#E2E6DF] text-[#1B2420]"
              >
                <ColoredTashkeelText text={endingCluster} disableHoverTooltip />
              </span>
              {solvedSign && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0D6E52]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Tepat
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {SIGN_OPTIONS.map((opt) => {
              const isCorrectChosen = solvedSign && opt.id === actualSign;
              const isWrongTried = wrongSigns.includes(opt.id);

              let cls =
                "bg-white border-[#E2E6DF] text-[#1B2420] hover:border-[#0284C7]";
              if (isCorrectChosen) {
                cls = "bg-[#E9F4EF] border-[#0D6E52] text-[#09523D]";
              } else if (isWrongTried) {
                cls = "bg-[#FCEEEC] border-[#C83E37] text-[#991B1B]";
              } else if (solvedSign) {
                cls = "bg-white/60 border-[#E2E6DF] text-[#526058] opacity-65";
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={solvedSign}
                  onClick={() => handleChooseSign(opt.id)}
                  className={`p-2.5 rounded-xl border text-center space-y-0.5 transition-colors ${
                    solvedSign ? "cursor-default" : "cursor-pointer"
                  } ${cls}`}
                >
                  <div dir="rtl" className="font-arabic-display text-base font-bold">
                    <ColoredTashkeelText text={opt.ar} disableHoverTooltip />
                  </div>
                  <div className="text-[11px] font-medium opacity-85">{opt.bm}</div>
                </button>
              );
            })}
          </div>
          {!solvedSign && wrongSigns.length > 0 && (
            <p className="text-[11px] font-medium text-[#991B1B]">
              Belum tepat — semak baris atau huruf pada akhir perkataan.
            </p>
          )}
        </div>

        {/* Completion Reveal Card */}
        {allSolved ? (
          <div className="p-4 rounded-2xl bg-[#E9F4EF] border border-[#0D6E52]/35 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#09523D]">
              <Sparkles className="w-4 h-4 text-[#C4841D] shrink-0" />
              <span>Syabas! Ketiga-tiga Rukun I&apos;rab Berjaya Dilengkapkan</span>
            </div>
            <div
              dir="rtl"
              className="font-arabic text-xl font-bold text-[#1B2420] text-right leading-relaxed"
            >
              <ColoredTashkeelText text={aiData.irab.irabAr} />
            </div>
            <p className="text-xs sm:text-sm text-[#526058] leading-relaxed">
              {aiData.irab.irabBm}
            </p>
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-[#FDF5E6]/70 border border-[#E2E6DF] flex items-center gap-2 text-xs text-[#8A5A0F]">
            <HelpCircle className="w-4 h-4 shrink-0" />
            <span>
              Pilih jawapan yang betul untuk Rukun 1, Rukun 2, dan Rukun 3 bagi menyusun I&apos;rab lengkap kata ini.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
