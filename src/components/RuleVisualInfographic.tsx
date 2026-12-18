import type { NahuRule } from "../types/curriculum";

interface Props {
  rule: NahuRule;
  variant?: "compact" | "expanded";
}

function FlowArrow({ rtl = true, color = "#0D6E52" }: { rtl?: boolean; color?: string }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex items-center justify-center shrink-0 text-xs font-bold select-none"
      style={{ color }}
    >
      {rtl ? "←" : "→"}
    </span>
  );
}

export function RuleVisualInfographic({ rule, variant = "compact" }: Props) {
  const isExpanded = variant === "expanded";
  const pad = isExpanded ? "p-4 sm:p-5" : "p-3";
  const titleSize = isExpanded ? "text-xs" : "text-[11px]";
  const arBoxText = isExpanded ? "text-lg sm:text-xl" : "text-sm sm:text-base";
  const bmBoxText = isExpanded ? "text-xs sm:text-sm" : "text-[11px]";

  const renderDiagram = () => {
    switch (rule.id) {
      // Lesson 1: أقسام الكلمة
      case "1-r0":
        return (
          <div className="space-y-2.5">
            <div className="flex justify-center">
              <div className="px-4 py-1.5 rounded-lg bg-[#0D6E52] text-white text-center shadow-xs">
                <div dir="rtl" className={`font-arabic font-bold ${arBoxText}`}>الْكَلِمَةُ</div>
                <div className="text-[10px] text-white/85">Perkataan Arab</div>
              </div>
            </div>
            {/* SVG branch lines */}
            <svg viewBox="0 0 360 22" className="w-full h-5" aria-hidden="true">
              <path d="M180 0 L180 11 M60 11 L300 11 M60 11 L60 22 M180 11 L180 22 M300 11 L300 22" stroke="#0D6E52" strokeOpacity="0.35" strokeWidth="1.75" fill="none" />
            </svg>
            <div dir="rtl" className="grid grid-cols-3 gap-2">
              {[
                { ar: "اِسْمٌ", bm: "Kata Nama", ex: "مُحَمَّدٌ", cls: "border-[#0D6E52]/30 bg-[#E9F4EF]/75 text-[#09523D]" },
                { ar: "فِعْلٌ", bm: "Kata Kerja", ex: "ذَهَبَ", cls: "border-[#C4841D]/35 bg-[#FDF5E6]/85 text-[#8A5A0F]" },
                { ar: "حَرْفٌ", bm: "Kata Tugas", ex: "إِلَى", cls: "border-[#0284C7]/30 bg-[#EBF6FC]/85 text-[#0369A1]" },
              ].map((b) => (
                <div key={b.ar} className={`rounded-lg border p-2 text-center ${b.cls}`}>
                  <div className={`font-arabic font-bold ${arBoxText}`}>{b.ar}</div>
                  <div dir="ltr" className={`${bmBoxText} font-semibold`}>{b.bm}</div>
                  <div className="font-arabic text-xs mt-0.5 opacity-80">{b.ex}</div>
                </div>
              ))}
            </div>
          </div>
        );

      case "1-r1":
        return (
          <div className="space-y-2">
            <div className={`${titleSize} font-semibold text-[#09523D]`}>
              4 Kategori Kata Nama (الِاسْمُ)
            </div>
            <div dir="rtl" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { ar: "إِنْسَانٌ", bm: "Manusia", ex: "أَحْمَدُ" },
                { ar: "حَيَوَانٌ", bm: "Haiwan", ex: "الْبَقَرَةُ" },
                { ar: "نَبَاتٌ", bm: "Tumbuhan", ex: "الشَّجَرَةُ" },
                { ar: "جَمَادٌ", bm: "Benda", ex: "الْكُرْسِيُّ" },
              ].map((item) => (
                <div key={item.ar} className="rounded-lg border border-[#0D6E52]/25 bg-white p-2 text-center">
                  <div className={`font-arabic font-bold text-[#0D6E52] ${arBoxText}`}>{item.ar}</div>
                  <div dir="ltr" className="text-[11px] font-semibold text-[#1B2420]">{item.bm}</div>
                  <div className="font-arabic text-xs text-[#526058] mt-0.5">{item.ex}</div>
                </div>
              ))}
            </div>
          </div>
        );

      case "1-r2":
        return (
          <div className="space-y-2.5">
            <div className={`${titleSize} font-semibold text-[#8A5A0F]`}>
              Formula Kata Kerja: Perbuatan + Masa
            </div>
            <div dir="rtl" className="flex flex-wrap items-center justify-center gap-2">
              <div className="px-3 py-1.5 rounded-lg border border-[#C4841D]/35 bg-white text-center">
                <div className="font-arabic font-bold text-[#1B2420]">عَمَلٌ</div>
                <div className="text-[10px] text-[#526058]">Perbuatan</div>
              </div>
              <span className="font-bold text-[#C4841D]">+</span>
              <div className="px-3 py-1.5 rounded-lg border border-[#C4841D]/35 bg-white text-center">
                <div className="font-arabic font-bold text-[#1B2420]">زَمَنٌ</div>
                <div className="text-[10px] text-[#526058]">Masa Khusus</div>
              </div>
              <FlowArrow color="#C4841D" />
              <div className="px-3 py-1.5 rounded-lg bg-[#C4841D] text-white text-center">
                <div className="font-arabic font-bold">الْفِعْلُ</div>
                <div className="text-[10px] text-white/90">Madhi · Mudhari&apos; · Amar</div>
              </div>
            </div>
          </div>
        );

      case "1-r3":
        return (
          <div className="space-y-2">
            <div className={`${titleSize} font-semibold text-[#0369A1]`}>
              Fungsi Penyambung Harf (Makna Jelas Bila Bersama Kata Lain)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="rounded-lg border border-[#E2E6DF] bg-white p-2 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#526058]">Sendirian:</span>
                <span dir="rtl" className="font-arabic font-bold text-[#0369A1]">إِلَى</span>
                <span className="text-[11px] text-[#991B1B]">Belum lengkap</span>
              </div>
              <div className="rounded-lg border border-[#0284C7]/35 bg-[#EBF6FC] p-2 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#0369A1]">Bersambung:</span>
                <span dir="rtl" className="font-arabic font-bold text-[#1B2420]">إِلَى الْمَدْرَسَةِ</span>
                <span className="text-[11px] font-semibold text-[#09523D]">Lengkap</span>
              </div>
            </div>
          </div>
        );

      // Lesson 2: أنواع الفعل
      case "2-r1":
      case "2-r2":
      case "2-r3": {
        const activeIdx = rule.id === "2-r1" ? 0 : rule.id === "2-r2" ? 1 : 2;
        const stages = [
          { ar: "الْمَاضِي", bm: "Telah Berlaku", ex: "جَلَسَ · فَتَحَ", time: "Lampau" },
          { ar: "الْمُضَارِعُ", bm: "Sedang / Akan", ex: "يَكْتُبُ (أ ن ي ت)", time: "Kini / Akan" },
          { ar: "الْأَمْرُ", bm: "Suruhan / Perintah", ex: "اِقْرَأْ · اِسْتَمِعْ", time: "Akan Datang" },
        ];
        return (
          <div className="space-y-2">
            <div className={`${titleSize} font-semibold text-[#526058]`}>
              Garis Masa Kata Kerja Arab
            </div>
            <div dir="rtl" className="grid grid-cols-3 gap-2">
              {stages.map((st, idx) => {
                const active = idx === activeIdx;
                return (
                  <div
                    key={st.ar}
                    className={`rounded-lg border p-2 text-center transition-colors ${
                      active
                        ? "border-[#0D6E52] bg-[#E9F4EF] shadow-xs"
                        : "border-[#E2E6DF] bg-white opacity-60"
                    }`}
                  >
                    <div dir="ltr" className="text-[10px] font-bold uppercase text-[#526058]">
                      {st.time}
                    </div>
                    <div className={`font-arabic font-bold text-[#09523D] ${arBoxText}`}>
                      {st.ar}
                    </div>
                    <div dir="ltr" className="text-[11px] font-semibold text-[#1B2420]">
                      {st.bm}
                    </div>
                    <div className="font-arabic text-xs text-[#526058] mt-0.5">{st.ex}</div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      // Lesson 3: مذكر ومؤنث
      case "3-r1":
      case "3-r2": {
        const isMuannath = rule.id === "3-r2";
        return (
          <div className="space-y-2">
            <div className={`${titleSize} font-semibold text-[#09523D]`}>
              Carta Perbandingan Jantina &amp; Penanda Kata Kerja
            </div>
            <div dir="rtl" className="grid grid-cols-2 gap-2">
              <div className={`rounded-lg border p-2.5 ${!isMuannath ? "border-[#0D6E52] bg-[#E9F4EF]" : "border-[#E2E6DF] bg-white opacity-70"}`}>
                <div className="font-arabic font-bold text-[#09523D]">مُذَكَّرٌ (Lelaki)</div>
                <div dir="ltr" className="text-[11px] text-[#42524A] mt-0.5">Tiada tanda ة · Fi&apos;il biasa</div>
                <div className="font-arabic text-sm font-bold text-[#1B2420] mt-1">ذَهَبَ مُحَمَّدٌ / يَقْرَأُ عَلِيٌّ</div>
              </div>
              <div className={`rounded-lg border p-2.5 ${isMuannath ? "border-[#C4841D] bg-[#FDF5E6]" : "border-[#E2E6DF] bg-white opacity-70"}`}>
                <div className="font-arabic font-bold text-[#8A5A0F]">مُؤَنَّثٌ (Perempuan)</div>
                <div dir="ltr" className="text-[11px] text-[#42524A] mt-0.5">Bertanda ة · Fi&apos;il terima ت</div>
                <div className="font-arabic text-sm font-bold text-[#1B2420] mt-1">جَلَسَتْ فَاطِمَةُ / تَكْتُبُ زَيْنَبُ</div>
              </div>
            </div>
          </div>
        );
      }

      // Lesson 4: ظاهر ومضمر
      case "4-r1":
      case "4-r2": {
        const isDhamir = rule.id === "4-r2";
        return (
          <div className="space-y-2">
            <div className={`${titleSize} font-semibold text-[#526058]`}>
              Aliran Penggantian Nama Nyata kepada Kata Ganti Nama
            </div>
            <div dir="rtl" className="flex flex-wrap items-center justify-center gap-2">
              <div className={`px-3 py-1.5 rounded-lg border text-center ${!isDhamir ? "border-[#0D6E52] bg-[#E9F4EF]" : "border-[#E2E6DF] bg-white"}`}>
                <div className="text-[10px] font-bold text-[#09523D]">اِسْمٌ ظَاهِرٌ (Nama Nyata)</div>
                <div className="font-arabic font-bold text-[#1B2420]">مُحَمَّدٌ · فَاطِمَةُ</div>
              </div>
              <FlowArrow color="#0284C7" />
              <div className={`px-3 py-1.5 rounded-lg border text-center ${isDhamir ? "border-[#0284C7] bg-[#EBF6FC]" : "border-[#E2E6DF] bg-white"}`}>
                <div className="text-[10px] font-bold text-[#0369A1]">اِسْمٌ مُضْمَرٌ (Kata Ganti)</div>
                <div className="font-arabic font-bold text-[#1B2420]">هُوَ · هِيَ · أَنَا · أَنْتَ</div>
              </div>
            </div>
          </div>
        );
      }

      // Lesson 5: ضمير متكلم ومخاطب وغائب
      case "5-r1":
      case "5-r2":
      case "5-r3": {
        const activePerson = rule.id === "5-r1" ? 0 : rule.id === "5-r2" ? 1 : 2;
        const persons = [
          { role: "Orang ke-1 (Saya/Kami)", ar: "مُتَكَلِّمٌ", words: "أَنَا · نَحْنُ" },
          { role: "Orang ke-2 (Kamu)", ar: "مُخَاطَبٌ", words: "أَنْتَ · أَنْتِ · أَنْتُمَا · أَنْتُمْ · أَنْتُنَّ" },
          { role: "Orang ke-3 (Dia/Mereka)", ar: "غَائِبٌ", words: "هُوَ · هِيَ · هُمَا · هُمْ · هُنَّ" },
        ];
        return (
          <div className="space-y-2">
            <div className={`${titleSize} font-semibold text-[#526058]`}>
              Peta Kedudukan Penutur (Dhamir Munfasil)
            </div>
            <div dir="rtl" className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {persons.map((p, idx) => (
                <div
                  key={p.ar}
                  className={`rounded-lg border p-2 text-center ${
                    idx === activePerson
                      ? "border-[#0D6E52] bg-[#E9F4EF]"
                      : "border-[#E2E6DF] bg-white opacity-60"
                  }`}
                >
                  <div className="font-arabic font-bold text-[#09523D]">{p.ar}</div>
                  <div dir="ltr" className="text-[10px] font-semibold text-[#526058]">{p.role}</div>
                  <div className="font-arabic text-xs font-bold text-[#1B2420] mt-1">{p.words}</div>
                </div>
              ))}
            </div>
          </div>
        );
      }

      // Lesson 6: مفرد ومثنى وجمع
      case "6-r1":
      case "6-r2":
      case "6-r3": {
        const activeCount = rule.id === "6-r1" ? 0 : rule.id === "6-r2" ? 1 : 2;
        const counts = [
          { num: "1", ar: "مُفْرَدٌ", formula: "طَالِبٌ", note: "Tunggal" },
          { num: "2", ar: "مُثَنَّى", formula: "طَالِبٌ + انِ ← طَالِبَانِ", note: "Tambah ـانِ / ـيْنِ" },
          { num: "3+", ar: "جَمْعٌ", formula: "ـونَ / ـاتٌ / تَكْسِير", note: "Jamak (3+)" },
        ];
        return (
          <div className="space-y-2">
            <div className={`${titleSize} font-semibold text-[#526058]`}>
              Carta Tangga Bilangan Isim (1 → 2 → 3+)
            </div>
            <div dir="rtl" className="grid grid-cols-3 gap-2">
              {counts.map((c, idx) => (
                <div
                  key={c.ar}
                  className={`rounded-lg border p-2 text-center ${
                    idx === activeCount
                      ? "border-[#0D6E52] bg-[#E9F4EF]"
                      : "border-[#E2E6DF] bg-white opacity-60"
                  }`}
                >
                  <div className="text-xs font-extrabold text-[#C4841D] tabular-nums">{c.num}</div>
                  <div className="font-arabic font-bold text-[#09523D]">{c.ar}</div>
                  <div dir="ltr" className="text-[10px] font-semibold text-[#526058]">{c.note}</div>
                  <div className="font-arabic text-xs font-bold text-[#1B2420] mt-0.5">{c.formula}</div>
                </div>
              ))}
            </div>
          </div>
        );
      }

      // Lesson 7: الجملة الاسمية والجملة الفعلية
      case "7-r1":
      case "7-r2": {
        const isFiliyyah = rule.id === "7-r2";
        return (
          <div className="space-y-2">
            <div className={`${titleSize} font-semibold text-[#526058]`}>
              Carta Alir Mengenal Jenis Ayat (Lihat Perkataan Pertama!)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className={`rounded-lg border p-2.5 ${!isFiliyyah ? "border-[#0D6E52] bg-[#E9F4EF]" : "border-[#E2E6DF] bg-white opacity-65"}`}>
                <div className="text-[11px] font-bold text-[#09523D]">Mula dengan Isim → Jumlah Ismiyyah</div>
                <div dir="rtl" className="font-arabic text-sm font-bold text-[#1B2420] mt-1 flex items-center justify-end gap-1.5">
                  <span className="px-1.5 py-0.5 rounded bg-white border border-[#0D6E52]/30 text-[#0D6E52]">مُحَمَّدٌ</span>
                  <FlowArrow />
                  <span>يَغْسِلُ السَّيَّارَةَ</span>
                </div>
              </div>
              <div className={`rounded-lg border p-2.5 ${isFiliyyah ? "border-[#C4841D] bg-[#FDF5E6]" : "border-[#E2E6DF] bg-white opacity-65"}`}>
                <div className="text-[11px] font-bold text-[#8A5A0F]">Mula dengan Fi&apos;il → Jumlah Fi&apos;liyyah</div>
                <div dir="rtl" className="font-arabic text-sm font-bold text-[#1B2420] mt-1 flex items-center justify-end gap-1.5">
                  <span className="px-1.5 py-0.5 rounded bg-white border border-[#C4841D]/35 text-[#8A5A0F]">يَغْسِلُ</span>
                  <FlowArrow color="#C4841D" />
                  <span>مُحَمَّدٌ السَّيَّارَةَ</span>
                </div>
              </div>
            </div>
          </div>
        );
      }

      // Lesson 8: المبتدأ والخبر
      case "8-r1":
      case "8-r2":
        return (
          <div className="space-y-2">
            <div className={`${titleSize} font-semibold text-[#09523D]`}>
              Formula Kesepadanan Mubtada &amp; Khabar (Kedua-dua Marfu&apos;)
            </div>
            <div dir="rtl" className="flex flex-wrap items-center justify-center gap-2">
              <div className={`px-3 py-2 rounded-lg border text-center ${rule.id === "8-r1" ? "border-[#0D6E52] bg-[#E9F4EF]" : "border-[#E2E6DF] bg-white"}`}>
                <div className="font-arabic font-bold text-[#09523D]">الْمُبْتَدَأُ (Subjek)</div>
                <div className="font-arabic text-xs text-[#1B2420]">التِّلْمِيذَانِ</div>
              </div>
              <span className="text-xs font-bold text-[#C4841D]">+ Sepadan Jantina &amp; Bilangan +</span>
              <div className={`px-3 py-2 rounded-lg border text-center ${rule.id === "8-r2" ? "border-[#C4841D] bg-[#FDF5E6]" : "border-[#E2E6DF] bg-white"}`}>
                <div className="font-arabic font-bold text-[#8A5A0F]">الْخَبَرُ (Predikat)</div>
                <div className="font-arabic text-xs text-[#1B2420]">مَاهِرَانِ</div>
              </div>
            </div>
          </div>
        );

      // Lesson 9: الفاعل
      case "9-r1":
        return (
          <div className="space-y-2">
            <div className={`${titleSize} font-semibold text-[#09523D]`}>
              Aliran Mengesan Pelaku (Soalan: Siapa yang melakukan?)
            </div>
            <div dir="rtl" className="flex flex-wrap items-center justify-center gap-2">
              <div className="px-3 py-1.5 rounded-lg border border-[#E2E6DF] bg-white text-center">
                <div className="text-[10px] text-[#526058]">1. Kata Kerja</div>
                <div className="font-arabic font-bold text-[#1B2420]">قَرَأَ</div>
              </div>
              <FlowArrow />
              <div className="px-3 py-1.5 rounded-lg border border-[#0D6E52] bg-[#E9F4EF] text-center">
                <div className="text-[10px] font-bold text-[#09523D]">2. Pelaku (مَرْفُوعٌ)</div>
                <div className="font-arabic font-bold text-[#0D6E52]">مُحَمَّدٌ</div>
              </div>
              <FlowArrow />
              <div className="px-3 py-1.5 rounded-lg border border-[#E2E6DF] bg-white text-center">
                <div className="text-[10px] text-[#526058]">3. Objek</div>
                <div className="font-arabic font-bold text-[#1B2420]">الْقُرْآنَ</div>
              </div>
            </div>
          </div>
        );

      case "9-r2":
        return (
          <div className="space-y-2">
            <div className={`${titleSize} font-semibold text-[#8A5A0F]`}>
              Kesesuaian Fi&apos;il apabila Fa&apos;il ialah Muannath (Perempuan)
            </div>
            <div dir="rtl" className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="rounded-lg border border-[#C4841D]/35 bg-white p-2 text-center">
                <div className="text-[11px] font-semibold text-[#8A5A0F]">Fi&apos;il Madhi + تْ di hujung</div>
                <div className="font-arabic font-bold text-[#1B2420] mt-0.5">كَتَبَتْ فَاطِمَةُ</div>
              </div>
              <div className="rounded-lg border border-[#C4841D]/35 bg-white p-2 text-center">
                <div className="text-[11px] font-semibold text-[#8A5A0F]">Fi&apos;il Mudhari&apos; + تَ di awal</div>
                <div className="font-arabic font-bold text-[#1B2420] mt-0.5">تَكْتُبُ فَاطِمَةُ</div>
              </div>
            </div>
          </div>
        );

      // Lesson 10: المفعول به
      case "10-r1":
        return (
          <div className="space-y-2">
            <div className={`${titleSize} font-semibold text-[#0284C7]`}>
              Aliran Tindakan Kepada Objek (مَنْصُوبٌ)
            </div>
            <div dir="rtl" className="flex flex-wrap items-center justify-center gap-2">
              <div className="px-3 py-1.5 rounded-lg border border-[#E2E6DF] bg-white text-center">
                <div className="text-[10px] text-[#526058]">Fi&apos;il</div>
                <div className="font-arabic font-bold text-[#1B2420]">أَكَلَ</div>
              </div>
              <FlowArrow />
              <div className="px-3 py-1.5 rounded-lg border border-[#0D6E52]/30 bg-[#E9F4EF] text-center">
                <div className="text-[10px] text-[#09523D]">Fa&apos;il (Pelaku)</div>
                <div className="font-arabic font-bold text-[#09523D]">أَحْمَدُ</div>
              </div>
              <FlowArrow color="#0284C7" />
              <div className="px-3 py-1.5 rounded-lg border border-[#0284C7] bg-[#EBF6FC] text-center">
                <div className="text-[10px] font-bold text-[#0369A1]">Maf&apos;ul Bih (Objek)</div>
                <div className="font-arabic font-bold text-[#0369A1]">التُّفَّاحَةَ</div>
              </div>
            </div>
          </div>
        );

      case "10-r2":
        return (
          <div className="space-y-2">
            <div className={`${titleSize} font-semibold text-[#0369A1]`}>
              Jadual Tanda Nasab Maf&apos;ul Bih Mengikut Bilangan
            </div>
            <div dir="rtl" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { type: "Mufrad / Taksir", sign: "الْفَتْحَةُ (ـَ)", ex: "الْكِتَابَ" },
                { type: "Muthanna", sign: "الْيَاءُ (ـيْنِ)", ex: "كِتَابَيْنِ" },
                { type: "Jamak Muzakkar", sign: "الْيَاءُ (ـينَ)", ex: "الْمُعَلِّمِينَ" },
                { type: "Jamak Muannath", sign: "الْكَسْرَةُ (ـِ)", ex: "الطَّالِبَاتِ" },
              ].map((row) => (
                <div key={row.type} className="rounded-lg border border-[#0284C7]/25 bg-white p-2 text-center">
                  <div dir="ltr" className="text-[10px] font-semibold text-[#526058]">{row.type}</div>
                  <div className="font-arabic font-bold text-[#0369A1] text-sm">{row.sign}</div>
                  <div className="font-arabic text-xs text-[#1B2420] mt-0.5">{row.ex}</div>
                </div>
              ))}
            </div>
          </div>
        );

      // Lesson 11: حروف الجر
      case "11-r1":
      case "11-r2":
      case "11-r3":
        return (
          <div className="space-y-2.5">
            <div dir="rtl" className="flex flex-wrap items-center justify-center gap-2">
              <div className="px-3 py-1.5 rounded-lg bg-[#0284C7] text-white text-center">
                <div className="font-arabic font-bold">حَرْفُ جَرٍّ</div>
                <div className="text-[10px] text-white/90">فِي / عَلَى / إِلَى</div>
              </div>
              <span className="font-bold text-[#0284C7]">+</span>
              <div className="px-3 py-1.5 rounded-lg border border-[#E2E6DF] bg-white text-center">
                <div className="font-arabic font-bold text-[#1B2420]">اِسْمٌ</div>
                <div className="text-[10px] text-[#526058]">الْمَسْجِدُ</div>
              </div>
              <FlowArrow color="#0284C7" />
              <div className="px-3 py-1.5 rounded-lg border border-[#0D6E52] bg-[#E9F4EF] text-center">
                <div className="font-arabic font-bold text-[#09523D]">مَجْرُورٌ بِالْكَسْرَةِ</div>
                <div className="font-arabic text-xs font-bold text-[#0D6E52]">فِي الْمَسْجِدِ</div>
              </div>
            </div>
            {rule.id === "11-r3" && (
              <div dir="rtl" className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 text-center">
                {[
                  ["مِنْ", "Dari"],
                  ["إِلَى", "Ke"],
                  ["عَنْ", "Tentang"],
                  ["عَلَى", "Atas"],
                  ["فِي", "Dalam"],
                  ["بِـ", "Dengan"],
                  ["لِـ", "Untuk"],
                ].map(([h, m]) => (
                  <div key={h} className="rounded-md border border-[#0284C7]/25 bg-white py-1 px-1">
                    <div className="font-arabic font-bold text-[#0369A1] text-sm">{h}</div>
                    <div dir="ltr" className="text-[10px] text-[#526058]">{m}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      // Lesson 12: الظرف
      case "12-r1":
      case "12-r2": {
        const isPlace = rule.id === "12-r2";
        return (
          <div className="space-y-2">
            <div className={`${titleSize} font-semibold text-[#526058]`}>
              Kompas Soalan Zharaf (Kedua-dua Berhukum Mansub ـَ)
            </div>
            <div dir="rtl" className="grid grid-cols-2 gap-2">
              <div className={`rounded-lg border p-2.5 text-center ${!isPlace ? "border-[#C4841D] bg-[#FDF5E6]" : "border-[#E2E6DF] bg-white opacity-65"}`}>
                <div className="text-[11px] font-bold text-[#8A5A0F]">مَتَى؟ (Bila?) → ظَرْفُ الزَّمَانِ</div>
                <div className="font-arabic text-sm font-bold text-[#1B2420] mt-1">صَبَاحًا · مَسَاءً · لَيْلًا</div>
              </div>
              <div className={`rounded-lg border p-2.5 text-center ${isPlace ? "border-[#0D6E52] bg-[#E9F4EF]" : "border-[#E2E6DF] bg-white opacity-65"}`}>
                <div className="text-[11px] font-bold text-[#09523D]">أَيْنَ؟ (Di mana?) → ظَرْفُ الْمَكَانِ</div>
                <div className="font-arabic text-sm font-bold text-[#1B2420] mt-1">أَمَامَ · خَلْفَ · تَحْتَ · فَوْقَ</div>
              </div>
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  const content = renderDiagram();
  if (!content) return null;

  return (
    <div
      className={`rounded-xl border border-[#E2E6DF] bg-[#F8FAF7] ${pad}`}
      onClick={(e) => {
        if (!isExpanded) return;
        e.stopPropagation();
      }}
    >
      {content}
    </div>
  );
}
