let activeLocks = 0;

/**
 * Ref-counted body scroll lock so overlapping modals (e.g. ReadingSpotlightModal
 * + ArabicWordAnalyzer) never capture "hidden" as prevOverflow and permanently
 * lock page scrolling after closing.
 */
export function acquireBodyScrollLock(): () => void {
  if (typeof document === "undefined") {
    return () => {};
  }

  activeLocks += 1;
  if (activeLocks === 1) {
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeLocks = Math.max(0, activeLocks - 1);
    if (activeLocks === 0) {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    }
  };
}
