"use client";

import React, { useState, useRef } from "react";
import { Download, Printer, Building2, CheckCircle2, FileCheck2 } from "lucide-react";
import { StudentSubNav } from "@/components/academic/student-sub-nav";
import { useToast } from "@/hooks/use-toast";
import { downloadAcademicDocx } from "@/lib/docx-download-client";

const UNIVERSITIES_PRESET = [
  "Mirzo Ulug'bek nomidagi O'zbekiston Milliy Universiteti",
  "Toshkent axborot texnologiyalari universiteti (TATU)",
  "Toshkent davlat iqtisodiyot universiteti (TDIU)",
  "Toshkent davlat yuridik universiteti (TDYU)",
  "Toshkent davlat pedagogika universiteti (TDPU)",
  "Toshkent davlat sharqshunoslik universiteti (TDShU)",
  "Toshkent tibbiyot akademiyasi (TMA)",
  "Samarqand davlat universiteti (SamDU)",
  "Farg'ona davlat universiteti (FarDU)",
  "Buxoro davlat universiteti (BuxDU)",
  "Andijon davlat universiteti (ADU)",
  "Boshqa OTM (o'zingiz kiriting)",
];

const WORK_TYPES = [
  "KURS ISHI",
  "BITIRUV MALAKAVIY ISHI (BMI)",
  "MUSTAQIL ISH",
  "REFERAT",
  "AMALIY ISH",
  "MAGISTRLIK DISSERTATSIYASI",
  "ILMIY MAQOLA",
];

export default function TitulGeneratorPage() {
  const { toast } = useToast();
  const printRef = useRef<HTMLDivElement>(null);

  const [universitySelect, setUniversitySelect] = useState<string>(UNIVERSITIES_PRESET[0]);
  const [customUniversity, setCustomUniversity] = useState<string>("");
  const [faculty, setFaculty] = useState<string>("Iqtisodiyot va boshqaruv fakulteti");
  const [department, setDepartment] = useState<string>("Moliya va bank ishi kafedrasi");
  const [workType, setWorkType] = useState<string>("KURS ISHI");
  const [subject, setSubject] = useState<string>("Investitsiyalarni boshqarish");
  const [topic, setTopic] = useState<string>(
    "Tijorat banklarining investitsion faoliyatini boshqarish va uning samaradorligini oshirish"
  );
  const [studentName, setStudentName] = useState<string>("Karimov Anvar Saidovich");
  const [group, setGroup] = useState<string>("412-22 guruh talabasi");
  const [teacherName, setTeacherName] = useState<string>("dots. prof. Aliyev B.Sh.");
  const [city, setCity] = useState<string>("Toshkent");
  const [year, setYear] = useState<string>("2026");
  const [isDownloading, setIsDownloading] = useState(false);

  const effectiveUniversity =
    universitySelect === "Boshqa OTM (o'zingiz kiriting)"
      ? customUniversity.trim() || "Oliy Ta'lim Muassasasi"
      : universitySelect;

  const handleDownloadDocx = async () => {
    setIsDownloading(true);
    try {
      const markdownContent = `# ${workType}\n\n**Mavzu:** ${topic}\n\n*Ushbu titul varaq OTM va Hemis talablari bo'yicha rasmiy formatda shakllantirildi.*`;

      const exported = await downloadAcademicDocx({
        topic: topic || "Titul_Varaq",
        markdownContent,
        workType,
        subject,
        university: effectiveUniversity,
        faculty: `${faculty}, ${department}`,
        studentName: `${studentName} (${group})`,
        teacherName,
        year,
        qrOnSeparatePage: false,
      });

      if (exported.deliveryMethod !== "cancelled") {
        toast({
          title: "Titul varaq Word (.docx) yuklandi! 📄",
          description: "Hemis tizimiga 100% mos rasmiy formatda saqlandi.",
        });
      }
    } catch (_e) {
      toast({
        title: "Yuklashda xatolik",
        description: "Iltimos qayta urinib ko'ring yoki chop etishdan foydalaning.",
        variant: "destructive",
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-20 text-slate-900 dark:bg-[#020817] dark:text-white print:bg-white print:p-0 print:pb-0">
      <div className="print:hidden">
        <StudentSubNav activeTab="titul-generator" />
      </div>

      {/* Top Banner */}
      <div className="border-b border-slate-200/80 bg-white/60 px-4 py-8 backdrop-blur-md sm:px-6 lg:px-8 dark:border-slate-800 dark:bg-[#070e24]/70 print:hidden">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-sky-500/35 bg-sky-500/10 px-3.5 py-1 text-xs font-bold text-sky-600 dark:text-sky-400">
              <FileCheck2 className="h-3.5 w-3.5" />
              <span>OTM Davlat Standarti & Hemis 2026</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight sm:text-4xl">
              Hemis Konvertor &{" "}
              <span className="bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-600 bg-clip-text text-transparent">
                Titul Varaq Generator
              </span>
            </h1>
            <p className="mt-1.5 max-w-2xl text-xs text-slate-600 sm:text-sm dark:text-slate-300">
              Kurs ishlari, BMI, mustaqil ish va referatlar uchun OTM gerbi va davlat standartlariga
              100% mos rasmiy titul varaqlarini 1 soniyada tayyorlang va Word (.docx) formatda
              oling.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Printer className="h-4 w-4" />
              <span>Chop etish / PDF</span>
            </button>
            <button
              type="button"
              disabled={isDownloading}
              onClick={handleDownloadDocx}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-sky-500 to-blue-500 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-sky-500/30 transition hover:from-blue-500 hover:to-sky-400 active:scale-95 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              <span>{isDownloading ? "Yuklanmoqda..." : "Word (.docx) yuklash"}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 print:m-0 print:max-w-none print:p-0">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 print:block">
          {/* Left: Input Form Controls */}
          <div className="rounded-3xl border border-slate-200/90 bg-white/90 p-6 shadow-xl backdrop-blur-xl lg:col-span-5 dark:border-sky-500/20 dark:bg-[#070e24]/85 print:hidden">
            <div className="mb-5 flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <h2 className="flex items-center gap-2 text-base font-bold sm:text-lg">
                <Building2 className="h-5 w-5 text-sky-500" />
                <span>OTM va Hujjat Parametrlari</span>
              </h2>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-500">
                100% BEPUL
              </span>
            </div>

            <div className="space-y-4 text-xs sm:text-sm">
              {/* University */}
              <div>
                <label className="mb-1 block font-bold text-slate-700 dark:text-slate-300">
                  Oliy Ta&apos;lim Muassasasi (OTM)
                </label>
                <select
                  value={universitySelect}
                  onChange={(e) => setUniversitySelect(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-medium focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  {UNIVERSITIES_PRESET.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
                {universitySelect === "Boshqa OTM (o'zingiz kiriting)" && (
                  <input
                    type="text"
                    value={customUniversity}
                    onChange={(e) => setCustomUniversity(e.target.value)}
                    placeholder="OTM to'liq rasmiy nomini yozing..."
                    className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                  />
                )}
              </div>

              {/* Faculty & Department */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700 dark:text-slate-300">
                    Fakultet
                  </label>
                  <input
                    type="text"
                    value={faculty}
                    onChange={(e) => setFaculty(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700 dark:text-slate-300">
                    Kafedra
                  </label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>

              {/* Work Type */}
              <div>
                <label className="mb-1 block font-bold text-slate-700 dark:text-slate-300">
                  Ish Turi
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {WORK_TYPES.slice(0, 6).map((wt) => (
                    <button
                      key={wt}
                      type="button"
                      onClick={() => setWorkType(wt)}
                      className={`cursor-pointer rounded-xl border p-2 text-center text-[11px] font-bold transition ${
                        workType === wt
                          ? "border-sky-500 bg-sky-500 text-white shadow-md shadow-sky-500/25"
                          : "border-slate-300 bg-slate-50 text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {wt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Subject & Topic */}
              <div>
                <label className="mb-1 block font-bold text-slate-700 dark:text-slate-300">
                  Fan nomi
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700 dark:text-slate-300">
                  Ish mavzusi
                </label>
                <textarea
                  rows={2}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                />
              </div>

              {/* Student info */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700 dark:text-slate-300">
                    Talaba (F.I.SH.)
                  </label>
                  <input
                    type="text"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700 dark:text-slate-300">
                    Guruh
                  </label>
                  <input
                    type="text"
                    value={group}
                    onChange={(e) => setGroup(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>

              {/* Supervisor info */}
              <div>
                <label className="mb-1 block font-bold text-slate-700 dark:text-slate-300">
                  Ilmiy rahbar / O&apos;qituvchi
                </label>
                <input
                  type="text"
                  value={teacherName}
                  onChange={(e) => setTeacherName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                />
              </div>

              {/* City & Year */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-700 dark:text-slate-300">
                    Shahar
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700 dark:text-slate-300">
                    Yil
                  </label>
                  <input
                    type="text"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  disabled={isDownloading}
                  onClick={handleDownloadDocx}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 py-3 text-xs font-bold text-white shadow-lg shadow-sky-500/25 transition hover:scale-[1.01] active:scale-98 disabled:opacity-50 sm:text-sm"
                >
                  <Download className="h-4 w-4" />
                  <span>Word (.docx) Titul Varaqni Yuklash</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right: Realistic A4 Titul Sheet Preview */}
          <div className="flex flex-col items-center lg:col-span-7 print:block print:w-full">
            <div className="mb-3 flex w-full max-w-[595px] items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 print:hidden">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                <span>Jonli A4 Ko&apos;rinishi (Times New Roman 14pt Standart)</span>
              </span>
              <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[10px] dark:bg-slate-800">
                Hemis Ready
              </span>
            </div>

            {/* A4 Sheet Container */}
            <div
              ref={printRef}
              className="relative min-h-[842px] w-full max-w-[595px] rounded-2xl border border-slate-300 bg-white p-8 text-black shadow-2xl transition sm:p-12 print:m-0 print:min-h-0 print:w-full print:max-w-none print:rounded-none print:border-none print:p-0 print:shadow-none"
              style={{
                fontFamily: "'Times New Roman', Times, serif",
                boxShadow: "0 25px 60px rgba(0,0,0,0.15)",
              }}
            >
              {/* Ministry and University Header */}
              <div className="text-center text-[12px] leading-tight font-bold tracking-wide uppercase sm:text-[13px]">
                <p>O&apos;ZBEKISTON RESPUBLIKASI</p>
                <p>OLIY TA&apos;LIM, FAN VA INNOVATSIYALAR VAZIRLIGI</p>
                <div className="my-2 flex justify-center">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-400 font-sans text-[10px] text-slate-600">
                    GERB
                  </div>
                </div>
                <p className="mt-1 text-[13px] font-extrabold sm:text-[14px]">
                  {effectiveUniversity.toUpperCase()}
                </p>
                <p className="mt-1 text-[11px] font-semibold lowercase first-letter:uppercase sm:text-[12px]">
                  {faculty}
                </p>
                <p className="text-[11px] font-semibold lowercase first-letter:uppercase sm:text-[12px]">
                  {department}
                </p>
              </div>

              {/* Work Type & Subject Title */}
              <div className="my-16 text-center">
                <p className="text-[16px] font-black tracking-wider uppercase sm:text-[18px]">
                  {workType}
                </p>
                <p className="mt-2 text-[12px] italic sm:text-[13px]">
                  Fan: &laquo;{subject}&raquo;
                </p>
                <div className="mx-auto my-4 h-[1.5px] w-24 bg-slate-400" />
                <p className="text-[12px] font-bold text-slate-600 uppercase sm:text-[13px]">
                  Mavzu:
                </p>
                <h3 className="mt-1 text-[14px] leading-snug font-black sm:text-[16px]">
                  &laquo;{topic}&raquo;
                </h3>
              </div>

              {/* Student & Supervisor Signature Blocks */}
              <div className="my-12 ml-auto w-full max-w-[260px] space-y-4 text-[12px] sm:text-[13px]">
                <div>
                  <p className="font-bold">Bajardi:</p>
                  <p className="text-slate-800">{group}</p>
                  <p className="font-bold">{studentName}</p>
                  <p className="mt-1 text-[11px] text-slate-500">Imzo: ______________</p>
                </div>

                <div className="pt-2">
                  <p className="font-bold">Ilmiy rahbar:</p>
                  <p className="font-bold">{teacherName}</p>
                  <p className="mt-1 text-[11px] text-slate-500">Imzo: ______________</p>
                </div>
              </div>

              {/* City and Year Footer */}
              <div className="absolute inset-x-0 bottom-10 text-center text-[12px] font-bold sm:text-[13px] print:bottom-8">
                <p>
                  {city} &mdash; {year}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 20mm 15mm 20mm 25mm;
          }
          body {
            background-color: #ffffff !important;
            color: #000000 !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          nav, header, footer, aside, [role="navigation"] {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
