import React from "react";

/**
 * AcademicBackground3D
 * ------------------------------------------------------------------
 * DocNova (Documents + Nova Star) 3D Kosmik & Arxitekturaviy Fon:
 *  - Chuqur tungi obsidian-sapfir (#020617 -> #050b1e -> #020817).
 *  - Tepadan tushuvchi Nova stellar flare (porloq yulduz nuri va volumetrik sahna nuri).
 *  - Tebranib va suzib turuvchi kosmik oq va moviy mikroyulduzlar maydoni (GPU-accelerated CSS wobble).
 *  - Ortiqcha to'r (setka) va chekka chiziqlarsiz toza, silliq premium fazo.
 *  - 100% GPU accelerated, 60 FPS silliq skroll.
 */
export function AcademicBackground3D() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#f8fafc] transition-colors duration-500 md:fixed dark:bg-[#020617]"
    >
      {/* 1. Chuqur kosmik asos gradienti */}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#f8fafc_0%,#f1f5f9_45%,#f8fafc_100%)] dark:bg-[linear-gradient(180deg,#04091a_0%,#020617_50%,#01040d_100%)]" />

      {/* 2. Markaziy Nova Flare & Volumetrik sahna nuri (DocNova Identity) */}
      <div className="absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(ellipse_80%_55%_at_50%_-10%,rgba(56,189,248,0.22)_0%,rgba(14,165,233,0.12)_35%,rgba(99,102,241,0.06)_60%,transparent_80%)] dark:bg-[radial-gradient(ellipse_85%_60%_at_50%_-12%,rgba(56,189,248,0.28)_0%,rgba(37,99,235,0.16)_40%,rgba(147,51,234,0.07)_65%,transparent_85%)]" />

      {/* 3. Nova yulduz nurlanishi (Top Center Star Flare) */}
      <div className="absolute top-[-80px] left-1/2 h-[180px] w-[560px] -translate-x-1/2 rounded-full bg-gradient-to-r from-transparent via-cyan-400/35 to-transparent blur-2xl dark:via-cyan-300/45" />
      <div className="absolute top-[-30px] left-1/2 h-[80px] w-[240px] -translate-x-1/2 rounded-full bg-cyan-300/40 blur-xl dark:bg-cyan-200/50" />

      {/* 4. Ikki yon tomondagi mayin muvozanat nurlari (Desktop) */}
      <div className="absolute inset-0 hidden bg-[radial-gradient(circle_at_12%_32%,rgba(56,189,248,0.08)_0%,transparent_50%),radial-gradient(circle_at_88%_28%,rgba(168,85,247,0.08)_0%,transparent_50%)] md:block dark:bg-[radial-gradient(circle_at_12%_32%,rgba(14,165,233,0.12)_0%,transparent_50%),radial-gradient(circle_at_88%_28%,rgba(147,51,234,0.1)_0%,transparent_50%)]" />

      {/* Desktop-only ambient light halo (Chiziqlarsiz sof yorug'lik) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 hidden justify-center md:flex">
        <div className="h-[300px] w-[800px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.12),transparent_70%)] blur-3xl" />
      </div>

      {/* 5. Tebranib va suzib turuvchi 1-qavat yulduzlar maydoni (Asosiy oq va cyan nuqtalar) */}
      <div
        className="cosmic-wobble-layer-1 absolute -inset-10 hidden md:block"
        style={{
          backgroundImage: `
            radial-gradient(1.5px 1.5px at 30px 45px, #ffffff, rgba(0,0,0,0)),
            radial-gradient(2px 2px at 120px 85px, #ffffff, rgba(0,0,0,0)),
            radial-gradient(1px 1px at 210px 35px, #38bdf8, rgba(0,0,0,0)),
            radial-gradient(2px 2px at 280px 140px, #ffffff, rgba(0,0,0,0)),
            radial-gradient(1.5px 1.5px at 360px 75px, #67e8f9, rgba(0,0,0,0)),
            radial-gradient(1px 1px at 450px 165px, #ffffff, rgba(0,0,0,0)),
            radial-gradient(2px 2px at 540px 60px, #ffffff, rgba(0,0,0,0)),
            radial-gradient(1.5px 1.5px at 620px 130px, #38bdf8, rgba(0,0,0,0))
          `,
          backgroundSize: "680px 240px",
          maskImage: "radial-gradient(ellipse 95% 75% at 50% 30%, #000 25%, transparent 85%)",
          WebkitMaskImage: "radial-gradient(ellipse 95% 75% at 50% 30%, #000 25%, transparent 85%)",
        }}
      />

      {/* 6. Qarama-qarshi yo'nalishda sekin tebranuvchi 2-qavat mikroyulduzlar (Mayda oq zarrachalar) */}
      <div
        className="cosmic-wobble-layer-2 absolute -inset-10 hidden md:block"
        style={{
          backgroundImage: `
            radial-gradient(1px 1px at 70px 110px, #ffffff, rgba(0,0,0,0)),
            radial-gradient(1.5px 1.5px at 180px 190px, #ffffff, rgba(0,0,0,0)),
            radial-gradient(1px 1px at 260px 95px, #a5f3fc, rgba(0,0,0,0)),
            radial-gradient(1.5px 1.5px at 340px 185px, #ffffff, rgba(0,0,0,0)),
            radial-gradient(1px 1px at 420px 40px, #ffffff, rgba(0,0,0,0)),
            radial-gradient(1.5px 1.5px at 510px 145px, #c4b5fd, rgba(0,0,0,0)),
            radial-gradient(1px 1px at 590px 210px, #ffffff, rgba(0,0,0,0))
          `,
          backgroundSize: "640px 260px",
          maskImage: "radial-gradient(ellipse 90% 70% at 50% 25%, #000 20%, transparent 80%)",
          WebkitMaskImage: "radial-gradient(ellipse 90% 70% at 50% 25%, #000 20%, transparent 80%)",
        }}
      />

      {/* 7. Yengil miltillovchi yulduz uchqunlari (Pulsing Starlight Accents) */}
      <div
        className="cosmic-twinkle-layer absolute -inset-6 hidden md:block"
        style={{
          backgroundImage: `
            radial-gradient(2px 2px at 150px 60px, #ffffff, rgba(0,0,0,0)),
            radial-gradient(2.5px 2.5px at 380px 110px, #ffffff, rgba(0,0,0,0)),
            radial-gradient(2px 2px at 520px 45px, #67e8f9, rgba(0,0,0,0)),
            radial-gradient(2.5px 2.5px at 710px 160px, #ffffff, rgba(0,0,0,0))
          `,
          backgroundSize: "800px 300px",
          maskImage: "radial-gradient(ellipse 85% 65% at 50% 20%, #000 20%, transparent 85%)",
          WebkitMaskImage: "radial-gradient(ellipse 85% 65% at 50% 20%, #000 20%, transparent 85%)",
        }}
      />

      {/* CSS Keyframe Animations for Smooth Floating Wobble (Tebranish effekti) */}
      <style>{`
        @keyframes cosmicWobble1 {
          0%, 100% {
            transform: translate3d(0, 0, 0) scale(1);
            opacity: 0.65;
          }
          25% {
            transform: translate3d(-8px, -6px, 0) scale(1.03);
            opacity: 0.9;
          }
          50% {
            transform: translate3d(6px, -10px, 0) scale(0.97);
            opacity: 0.6;
          }
          75% {
            transform: translate3d(10px, 4px, 0) scale(1.02);
            opacity: 0.95;
          }
        }

        @keyframes cosmicWobble2 {
          0%, 100% {
            transform: translate3d(0, 0, 0) scale(1);
            opacity: 0.5;
          }
          33% {
            transform: translate3d(10px, 8px, 0) scale(0.95);
            opacity: 0.8;
          }
          66% {
            transform: translate3d(-9px, 7px, 0) scale(1.04);
            opacity: 0.45;
          }
        }

        @keyframes cosmicTwinkle {
          0%, 100% {
            opacity: 0.35;
            transform: translate3d(0, 0, 0) scale(1);
          }
          50% {
            opacity: 0.95;
            transform: translate3d(-4px, -6px, 0) scale(1.15);
          }
        }

        .cosmic-wobble-layer-1 {
          animation: cosmicWobble1 9s ease-in-out infinite;
          will-change: transform, opacity;
        }

        .cosmic-wobble-layer-2 {
          animation: cosmicWobble2 13s ease-in-out infinite;
          will-change: transform, opacity;
        }

        .cosmic-twinkle-layer {
          animation: cosmicTwinkle 6s ease-in-out infinite;
          will-change: transform, opacity;
        }
      `}</style>
    </div>
  );
}
