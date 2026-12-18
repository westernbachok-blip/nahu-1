import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { soundEffects } from "../utils/soundEffects";
import { ArabicHoverText } from "./WordMeaningTooltip";

interface Props {
  onOpenLesson: (lessonId: number) => void;
}

type PillarKey = "all" | "kalimah" | "jumlah" | "irab";

interface MapBranchNode {
  lessonId: number;
  numAr: string;
  labelAr: string;
  labelBm: string;
}

interface MapPillar {
  key: Exclude<PillarKey, "all">;
  titleAr: string;
  titleBm: string;
  babRange: string;
  formulaAr: string;
  accentHex: string;
  accentTextClass: string;
  cardBorderClass: string;
  nodeHoverClass: string;
  dotClass: string;
  nodes: MapBranchNode[];
}

const PILLARS: MapPillar[] = [
  {
    key: "kalimah",
    titleAr: "أَسَاسُ الكَلِمَةِ",
    titleBm: "Asas Kalimah",
    babRange: "Bab 1–6",
    formulaAr: "اِسْمٌ · فِعْلٌ · حَرْفٌ",
    accentHex: "#10B981",
    accentTextClass: "text-[#09523D]",
    cardBorderClass: "border-[#0D6E52]/25 bg-[#EDF7F2]/85",
    nodeHoverClass: "hover:border-[#0D6E52]/55 hover:bg-white",
    dotClass: "bg-[#10B981]",
    nodes: [
      { lessonId: 1, numAr: "١", labelAr: "أَقْسَامُ الكَلِمَةِ", labelBm: "Isim, Fi'il & Harf" },
      { lessonId: 2, numAr: "٢", labelAr: "أَنْوَاعُ الفِعْلِ", labelBm: "Madhi, Mudhari', Amar" },
      { lessonId: 3, numAr: "٣", labelAr: "مُذَكَّرٌ وَمُؤَنَّثٌ", labelBm: "Maskulin & Feminin" },
      { lessonId: 4, numAr: "٤", labelAr: "ظَاهِرٌ وَضَمِيرٌ", labelBm: "Nyata & Ganti Nama" },
      { lessonId: 5, numAr: "٥", labelAr: "أَقْسَامُ الضَّمِيرِ", labelBm: "Mutakallim · Mukhatab · Ghaib" },
      { lessonId: 6, numAr: "٦", labelAr: "مُفْرَدٌ · مُثَنَّى · جَمْعٌ", labelBm: "Bilangan Isim" },
    ],
  },
  {
    key: "jumlah",
    titleAr: "بِنَاءُ الجُمْلَةِ",
    titleBm: "Binaan Ayat",
    babRange: "Bab 7–9",
    formulaAr: "مُبْتَدَأٌ · خَبَرٌ · فَاعِلٌ",
    accentHex: "#D97706",
    accentTextClass: "text-[#8A5A0F]",
    cardBorderClass: "border-[#C4841D]/25 bg-[#FEF8EC]/90",
    nodeHoverClass: "hover:border-[#C4841D]/55 hover:bg-white",
    dotClass: "bg-[#D97706]",
    nodes: [
      { lessonId: 7, numAr: "٧", labelAr: "اِسْمِيَّةٌ وَفِعْلِيَّةٌ", labelBm: "Ayat Nama & Kerja" },
      { lessonId: 8, numAr: "٨", labelAr: "المُبْتَدَأُ وَالخَبَرُ", labelBm: "Subjek & Predikat" },
      { lessonId: 9, numAr: "٩", labelAr: "الفَاعِلُ (المَرْفُوعُ)", labelBm: "Pelaku Kata Kerja" },
    ],
  },
  {
    key: "irab",
    titleAr: "مُكَمِّلَاتُ الإِعْرَابِ",
    titleBm: "Pelengkap & I'rab",
    babRange: "Bab 10–12",
    formulaAr: "مَفْعُولٌ · مَجْرُورٌ · ظَرْفٌ",
    accentHex: "#0284C7",
    accentTextClass: "text-[#0369A1]",
    cardBorderClass: "border-[#0284C7]/25 bg-[#EDF6FC]/90",
    nodeHoverClass: "hover:border-[#0284C7]/55 hover:bg-white",
    dotClass: "bg-[#0284C7]",
    nodes: [
      { lessonId: 10, numAr: "١٠", labelAr: "المَفْعُولُ بِهِ", labelBm: "Objek (Baris Atas)" },
      { lessonId: 11, numAr: "١١", labelAr: "حُرُوفُ الجَرِّ", labelBm: "Kata Sendi (Baris Bawah)" },
      { lessonId: 12, numAr: "١٢", labelAr: "الظَّرْفُ", labelBm: "Masa & Tempat" },
    ],
  },
];

export function OverviewMentalMap({ onOpenLesson }: Props) {
  const [focus, setFocus] = useState<PillarKey>("all");

  const isHighlighted = (key: Exclude<PillarKey, "all">) =>
    focus === "all" || focus === key;

  return (
    <div className="lg:col-span-7 bg-gradient-to-br from-[#F4FAF6] via-[#FAFBF7] to-[#FEF9EF] border border-[#C6DFD1] rounded-2xl p-5 sm:p-7 text-[#1B2420] flex flex-col justify-between gap-5 overflow-hidden">
      {/* Header & Interactive Focus Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold text-[#0D6E52] uppercase tracking-wider">
            Peta Minda Ilmu Nahu · Tingkatan 1 (ms. 1–54)
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-[#1B2420] mt-0.5">
            Peta Konsep 12 Pelajaran
          </h2>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <div
            role="tablist"
            aria-label="Fokus cabang peta minda"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/85 border border-[#D8E5DC]"
          >
            {(
              [
                { id: "all", label: "Semua" },
                { id: "kalimah", label: "Kalimah" },
                { id: "jumlah", label: "Ayat" },
                { id: "irab", label: "I'rab" },
              ] as const
            ).map((tab) => {
              const active = focus === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    soundEffects.tap();
                    setFocus(tab.id);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? "bg-[#E9F4EF] text-[#09523D] border border-[#0D6E52]/25"
                      : "text-[#526058] hover:text-[#1B2420]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Interactive Radial-Tree Mind Map */}
      <div className="flex flex-col items-center">
        {/* Root Hub Node */}
        <div className="relative z-10 px-6 py-3 rounded-2xl bg-gradient-to-b from-[#E9F4EF] to-white border border-[#0D6E52]/30 shadow-xs text-center">
          <div
            dir="rtl"
            className="font-arabic-display text-2xl sm:text-[26px] font-bold text-[#0D6E52] leading-tight"
          >
            <ArabicHoverText text="خُلَاصَةُ التَّيْسِيرِ فِي النَّحْوِ" plainColor />
          </div>
          <div className="text-[11px] font-medium text-[#42524A] mt-0.5">
            Tiga Tunjang Utama · Ketik mana-mana bab untuk terus belajar
          </div>
        </div>

        {/* Flowing Mind-Map Trunk Connectors (Desktop/Tablet) */}
        <svg
          viewBox="0 0 720 56"
          className="hidden sm:block w-full h-14 -my-0.5 overflow-visible"
          aria-hidden="true"
        >
          {/* Left Branch (Kalimah) */}
          <path
            d="M 360 0 C 360 30, 120 18, 120 56"
            fill="none"
            stroke="#10B981"
            strokeWidth={isHighlighted("kalimah") ? 2.5 : 1.5}
            strokeOpacity={isHighlighted("kalimah") ? 0.65 : 0.2}
          />
          <circle
            cx="120"
            cy="53"
            r="4"
            fill="#10B981"
            fillOpacity={isHighlighted("kalimah") ? 0.85 : 0.25}
          />

          {/* Center Branch (Binaan Ayat) */}
          <path
            d="M 360 0 L 360 56"
            fill="none"
            stroke="#D97706"
            strokeWidth={isHighlighted("jumlah") ? 2.5 : 1.5}
            strokeOpacity={isHighlighted("jumlah") ? 0.65 : 0.2}
          />
          <circle
            cx="360"
            cy="53"
            r="4"
            fill="#D97706"
            fillOpacity={isHighlighted("jumlah") ? 0.85 : 0.25}
          />

          {/* Right Branch (I'rab) */}
          <path
            d="M 360 0 C 360 30, 600 18, 600 56"
            fill="none"
            stroke="#0284C7"
            strokeWidth={isHighlighted("irab") ? 2.5 : 1.5}
            strokeOpacity={isHighlighted("irab") ? 0.65 : 0.2}
          />
          <circle
            cx="600"
            cy="53"
            r="4"
            fill="#0284C7"
            fillOpacity={isHighlighted("irab") ? 0.85 : 0.25}
          />
        </svg>

        {/* Three Main Mind Map Branches */}
        <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3 sm:mt-0 items-start">
          {PILLARS.map((pillar) => {
            const active = isHighlighted(pillar.key);
            return (
              <div
                key={pillar.key}
                className={`rounded-xl border p-3.5 transition-opacity duration-200 ${pillar.cardBorderClass} ${
                  active ? "opacity-100" : "opacity-45"
                }`}
              >
                {/* Branch Parent Header */}
                <button
                  type="button"
                  onClick={() => {
                    soundEffects.tap();
                    setFocus((prev) => (prev === pillar.key ? "all" : pillar.key));
                  }}
                  className="w-full text-left pb-2.5 border-b border-[#1B2420]/10 cursor-pointer group space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[11px] font-bold ${pillar.accentTextClass}`}>
                      {pillar.babRange} · {pillar.titleBm}
                    </span>
                    <span
                      dir="rtl"
                      className="font-arabic-display text-sm font-bold text-[#1B2420] group-hover:text-[#0D6E52] transition-colors shrink-0"
                    >
                      {pillar.titleAr}
                    </span>
                  </div>
                  <div
                    dir="rtl"
                    className="font-arabic text-xs text-[#526058] text-right"
                  >
                    {pillar.formulaAr}
                  </div>
                </button>

                {/* Branch Child Nodes connected with tree stem */}
                <div className="relative mt-2.5 pl-3 space-y-1.5 before:content-[''] before:absolute before:left-1 before:top-1.5 before:bottom-1.5 before:w-px before:bg-[#CBD5CE]">
                  {pillar.nodes.map((node) => (
                    <button
                      key={node.lessonId}
                      type="button"
                      onClick={() => {
                        soundEffects.pageTurn();
                        onOpenLesson(node.lessonId);
                      }}
                      className={`relative w-full text-left rounded-lg border border-[#E2E6DF] bg-white/90 px-2.5 py-1.5 transition-colors cursor-pointer group flex flex-col gap-0.5 ${pillar.nodeHoverClass}`}
                    >
                      {/* Branch horizontal twig connector */}
                      <span
                        aria-hidden="true"
                        className={`absolute -left-2.5 top-1/2 -translate-y-1/2 w-2.5 h-[1.5px] ${pillar.dotClass}`}
                      />
                      <div className="w-full flex items-center justify-between gap-1.5">
                        <span className="text-[10px] font-bold text-[#526058] tabular-nums shrink-0">
                          Bab {node.lessonId}
                        </span>
                        <div className="flex items-center gap-1 min-w-0">
                          <span
                            dir="rtl"
                            className={`font-arabic text-[13px] font-bold ${pillar.accentTextClass} leading-tight truncate`}
                          >
                            {node.labelAr}
                          </span>
                          <ArrowUpRight className="w-3 h-3 text-[#8A9790] group-hover:text-[#09523D] transition-colors shrink-0" />
                        </div>
                      </div>
                      <div className="text-[11px] font-medium text-[#42524A] leading-snug">
                        {node.labelBm}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer Strip */}
      <div className="pt-3 border-t border-[#D8E5DC] flex flex-wrap items-center justify-between gap-2 text-xs text-[#526058]">
        <span>12 Pelajaran Berstruktur · Ilustrasi Komik &amp; Audio Sebutan</span>
        <span className="font-semibold text-[#0D6E52]">
          Klik nod bab untuk terus ke pelajaran
        </span>
      </div>
    </div>
  );
}
