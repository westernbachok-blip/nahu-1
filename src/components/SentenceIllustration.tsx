import { useEffect, useState } from "react";

export const SENTENCE_COMIC_MAP: Record<string, string> = {
  // Lesson 1
  "1-1": "/assets/comics/s1_r0_c0.jpg",
  "1-2": "/assets/comics/s1_r0_c1.jpg",
  "1-3": "/assets/comics/s1_r0_c2.jpg",
  "1-4": "/assets/comics/s1_r1_c0.jpg",
  "1-5": "/assets/comics/s1_r1_c1.jpg",

  // Lesson 2
  "2-1": "/assets/comics/walk_sit_static.jpg",
  "2-2": "/assets/comics/s1_r2_c0.jpg",
  "2-3": "/assets/comics/s1_r2_c1.jpg",
  "2-4": "/assets/comics/s1_r2_c2.jpg",
  "2-5": "/assets/comics/s2_r0_c0.jpg",
  "2-6": "/assets/comics/s2_r0_c1.jpg",

  // Lesson 3
  "3-1": "/assets/comics/s1_r0_c0.jpg",
  "3-2": "/assets/comics/s1_r0_c1.jpg",
  "3-3": "/assets/comics/s2_r0_c2.jpg",
  "3-4": "/assets/comics/s2_r1_c0.jpg",
  "3-5": "/assets/comics/s2_r1_c1.jpg",

  // Lesson 4
  "4-1": "/assets/comics/s2_r1_c2.jpg",
  "4-2": "/assets/comics/s2_r1_c2.jpg",
  "4-3": "/assets/comics/s2_r2_c0.jpg",
  "4-4": "/assets/comics/s2_r2_c0.jpg",
  "4-5": "/assets/comics/s2_r2_c1.jpg",
  "4-6": "/assets/comics/s2_r2_c1.jpg",

  // Lesson 5
  "5-1": "/assets/comics/s2_r2_c2.jpg",
  "5-2": "/assets/comics/s3_r0_c0.jpg",
  "5-3": "/assets/comics/s3_r0_c1.jpg",
  "5-4": "/assets/comics/s3_r0_c2.jpg",
  "5-5": "/assets/comics/s3_r1_c0.jpg",
  "5-6": "/assets/comics/s3_r1_c1.jpg",

  // Lesson 6
  "6-1": "/assets/comics/s2_r0_c0.jpg",
  "6-2": "/assets/comics/s3_r1_c2.jpg",
  "6-3": "/assets/comics/s3_r2_c0.jpg",
  "6-4": "/assets/comics/s3_r2_c1.jpg",
  "6-5": "/assets/comics/s3_r2_c2.jpg",
  "6-6": "/assets/comics/s4_r0_c0.jpg",

  // Lesson 7
  "7-1": "/assets/comics/s4_r0_c1.jpg",
  "7-2": "/assets/comics/s4_r0_c1.jpg",
  "7-3": "/assets/comics/s4_r0_c2.jpg",
  "7-4": "/assets/comics/s4_r0_c2.jpg",
  "7-5": "/assets/comics/s4_r1_c0.jpg",
  "7-6": "/assets/comics/s4_r1_c0.jpg",

  // Lesson 8
  "8-1": "/assets/comics/s4_r1_c1.jpg",
  "8-2": "/assets/comics/s4_r1_c2.jpg",
  "8-3": "/assets/comics/s3_r1_c2.jpg",
  "8-4": "/assets/comics/s4_r2_c0.jpg",
  "8-5": "/assets/comics/s4_r2_c1.jpg",
  "8-6": "/assets/comics/s4_r0_c0.jpg",
  "8-7": "/assets/comics/s4_r2_c2.jpg",
  "8-8": "/assets/comics/s5_r0_c0.jpg",

  // Lesson 9
  "9-1": "/assets/comics/s5_r0_c1.jpg",
  "9-2": "/assets/comics/s2_r1_c0.jpg",
  "9-3": "/assets/comics/s5_r0_c2.jpg",
  "9-4": "/assets/comics/s5_r1_c0.jpg",
  "9-5": "/assets/comics/s5_r1_c1.jpg",
  "9-6": "/assets/comics/s4_r0_c0.jpg",

  // Lesson 10
  "10-1": "/assets/comics/s1_r2_c1.jpg",
  "10-2": "/assets/comics/s2_r2_c0.jpg",
  "10-3": "/assets/comics/s5_r1_c2.jpg",
  "10-4": "/assets/comics/s5_r2_c0.jpg",
  "10-5": "/assets/comics/s5_r2_c1.jpg",
  "10-6": "/assets/comics/s5_r2_c2.jpg",

  // Lesson 11
  "11-1": "/assets/comics/s1_r1_c0.jpg",
  "11-2": "/assets/comics/s6_r0_c0.jpg",
  "11-3": "/assets/comics/s6_r0_c1.jpg",
  "11-4": "/assets/comics/s6_r0_c2.jpg",
  "11-5": "/assets/comics/s6_r1_c0.jpg",
  "11-6": "/assets/comics/s1_r2_c1.jpg",

  // Lesson 12
  "12-1": "/assets/comics/s3_r0_c0.jpg",
  "12-2": "/assets/comics/s6_r1_c1.jpg",
  "12-3": "/assets/comics/s6_r1_c2.jpg",
  "12-4": "/assets/comics/s6_r1_c0.jpg",
  "12-5": "/assets/comics/s6_r2_c0.jpg",
  "12-6": "/assets/comics/s4_r0_c2.jpg",
  "12-7": "/assets/comics/s6_r2_c1.jpg",
  "12-8": "/assets/comics/s6_r1_c2.jpg",
  "12-9": "/assets/comics/s1_r1_c1.jpg",
  "12-10": "/assets/comics/s6_r2_c2.jpg",
};

const WALK_SIT_BG = "/assets/comics/classroom_fixed_bg.jpg";
const WALK_SIT_SPRITES = [
  "/assets/comics/boy_walk_1.png",
  "/assets/comics/boy_walk_2.png",
  "/assets/comics/boy_bend_3.png",
  "/assets/comics/boy_sit_4.png",
] as const;

interface WalkSitPose {
  spriteIdx: 0 | 1 | 2 | 3;
  leftPct: number;
  bottomPct: number;
  flipLeft: boolean;
}

const WALK_SIT_CYCLE_MS = 4800;

function getWalkSitPose(elapsedMs: number): WalkSitPose {
  const t = ((elapsedMs % WALK_SIT_CYCLE_MS) + WALK_SIT_CYCLE_MS) % WALK_SIT_CYCLE_MS;

  // Phase 1 (0 -> 2050ms): Walk steadily across open classroom floor toward chair
  if (t < 2050) {
    const p = t / 2050;
    const stepIdx = Math.floor(t / 220) % 2;
    const bob = Math.abs(Math.sin(p * Math.PI * 5)) * 1.1;
    return {
      spriteIdx: stepIdx === 0 ? 0 : 1,
      leftPct: 10 + p * 60,
      bottomPct: 7.5 + p * 3.0 + bob,
      flipLeft: false,
    };
  }

  // Phase 2 (2050 -> 2250ms): Pause & turn facing left toward the desk and chair
  if (t < 2250) {
    return {
      spriteIdx: 0,
      leftPct: 71.5,
      bottomPct: 10.5,
      flipLeft: true,
    };
  }

  // Phase 3 (2250 -> 2700ms): Bend knees and lower into the wooden chair
  if (t < 2700) {
    const p = (t - 2250) / 450;
    return {
      spriteIdx: 2,
      leftPct: 71.5 + p * 2.5,
      bottomPct: 10.5,
      flipLeft: true,
    };
  }

  // Phase 4 (2700 -> 4800ms): Calmly seated in the chair facing desk
  return {
    spriteIdx: 3,
    leftPct: 74,
    bottomPct: 10.5,
    flipLeft: true,
  };
}

export function SentenceIllustration({
  exampleId,
  titleBm,
  className = "",
  animated = true,
}: {
  exampleId: string;
  titleBm: string;
  className?: string;
  animated?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const [pose, setPose] = useState<WalkSitPose>(() => ({
    spriteIdx: 3,
    leftPct: 74,
    bottomPct: 10.5,
    flipLeft: true,
  }));

  const isWalkSitAnimated = exampleId === "2-1" && animated;

  useEffect(() => {
    if (!isWalkSitAnimated) return;

    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      setPose({ spriteIdx: 3, leftPct: 74, bottomPct: 10.5, flipLeft: true });
      return;
    }

    // Preload all 4 transparent boy pose sprites so transitions have zero flicker
    for (const s of WALK_SIT_SPRITES) {
      const img = new Image();
      img.src = s;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      setPose(getWalkSitPose(now - startTime));
      rafId = window.requestAnimationFrame(tick);
    };

    setPose(getWalkSitPose(0));
    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isWalkSitAnimated]);

  const src = SENTENCE_COMIC_MAP[exampleId];

  return (
    <div
      className={`relative rounded-xl border border-[#1E293B]/20 bg-[#FBFBF8] overflow-hidden shrink-0 ${className}`}
    >
      {!failed && isWalkSitAnimated ? (
        <>
          {/* 100% Static, Fixed-Camera Classroom Background */}
          <img
            src={WALK_SIT_BG}
            alt={`Animasi komik: ${titleBm}`}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full h-full object-cover object-center block select-none"
          />
          {/* Animated Student Boy Raster Sprite */}
          <img
            src={WALK_SIT_SPRITES[pose.spriteIdx]}
            alt=""
            aria-hidden="true"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="absolute w-auto pointer-events-none select-none"
            style={{
              height: "55%",
              left: `${pose.leftPct}%`,
              bottom: `${pose.bottomPct}%`,
              transform: pose.flipLeft ? "scaleX(-1)" : "scaleX(1)",
            }}
          />
        </>
      ) : !failed && src ? (
        <img
          src={src}
          alt={`Komik: ${titleBm}`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover object-center block"
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-[#E9F4EF] to-[#FDF5E6] flex items-center justify-center p-2 text-center">
          <span className="text-[10px] font-semibold text-[#09523D] line-clamp-3 leading-tight">
            {titleBm}
          </span>
        </div>
      )}
    </div>
  );
}
