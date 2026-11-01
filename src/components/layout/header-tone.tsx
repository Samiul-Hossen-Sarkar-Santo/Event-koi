"use client";

import { useEffect } from "react";

/**
 * "Colour by chapter": the sticky header takes the colour of the section passing under it.
 * Sections opt in with data-header-tone="koi" (or "gold"); everything else keeps the page ground.
 * It looks at whatever sits under the header's middle line, so it needs no setup per page.
 */
export function HeaderTone() {
  useEffect(() => {
    const header = document.getElementById("site-header");
    if (!header) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = header.getBoundingClientRect().height / 2;
      const under = document.elementsFromPoint(window.innerWidth / 2, y).find((el) => !header.contains(el));
      const tone = under?.closest<HTMLElement>("[data-header-tone]")?.dataset.headerTone ?? "canvas";
      if (header.dataset.tone !== tone) header.dataset.tone = tone;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const main = document.getElementById("main");
    const mo = main ? new MutationObserver(schedule) : null;
    if (main && mo) mo.observe(main, { childList: true, subtree: true });
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      mo?.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}
