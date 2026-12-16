"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Pulls fresh server data (news, Voices on X, scores) every few minutes without a reload. */
export default function AutoRefresh({ seconds = 120 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, seconds * 1000);
    return () => clearInterval(t);
  }, [router, seconds]);
  return null;
}
