import { useEffect } from "react";
import { Sparkles } from "lucide-react";

interface Props {
  active: boolean;
  message?: string;
  onDone: () => void;
}

const PARTICLES = [
  { left: "12%", delay: "0ms", color: "#0D6E52", size: 9 },
  { left: "22%", delay: "90ms", color: "#C4841D", size: 11 },
  { left: "31%", delay: "40ms", color: "#0284C7", size: 8 },
  { left: "40%", delay: "130ms", color: "#FBBF24", size: 10 },
  { left: "50%", delay: "20ms", color: "#0D6E52", size: 12 },
  { left: "59%", delay: "110ms", color: "#C4841D", size: 9 },
  { left: "68%", delay: "60ms", color: "#10B981", size: 10 },
  { left: "77%", delay: "140ms", color: "#FBBF24", size: 9 },
  { left: "86%", delay: "30ms", color: "#0284C7", size: 11 },
  { left: "18%", delay: "170ms", color: "#10B981", size: 8 },
  { left: "46%", delay: "190ms", color: "#C4841D", size: 9 },
  { left: "73%", delay: "150ms", color: "#0D6E52", size: 10 },
];

export function CelebrationBurst({ active, message, onDone }: Props) {
  useEffect(() => {
    if (!active) return;
    const timer = window.setTimeout(onDone, 2200);
    return () => window.clearTimeout(timer);
  }, [active, onDone]);

  if (!active) return null;

  return (
    <div
      className="fixed inset-0 z-50 pointer-events-none flex items-start justify-center pt-20 px-4 overflow-hidden"
      aria-live="polite"
    >
      {/* Compositor-only confetti particles */}
      {PARTICLES.map((p, idx) => (
        <span
          key={idx}
          className="confetti-piece rounded-xs"
          style={{
            left: p.left,
            width: `${p.size}px`,
            height: `${p.size}px`,
            backgroundColor: p.color,
            animationDelay: p.delay,
          }}
        />
      ))}

      {message && (
        <div className="animate-pop-in bg-[#0D6E52] text-white px-5 py-3 rounded-2xl shadow-lg border border-white/20 flex items-center gap-2.5 text-sm font-semibold">
          <Sparkles className="w-4 h-4 text-[#FBBF24] shrink-0" />
          <span>{message}</span>
        </div>
      )}
    </div>
  );
}
