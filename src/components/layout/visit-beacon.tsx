"use client";

import { useEffect } from "react";

/** Tells the server about one visit per browser session. No cookies; nothing is stored about the person. */
export function VisitBeacon() {
  useEffect(() => {
    try {
      if (sessionStorage.getItem("ek_visit")) return;
      sessionStorage.setItem("ek_visit", "1");
    } catch {
      /* storage blocked: still count, at most once per page load */
    }
    if (navigator.sendBeacon) navigator.sendBeacon("/api/visit");
    else fetch("/api/visit", { method: "POST", keepalive: true }).catch(() => {});
  }, []);
  return null;
}
