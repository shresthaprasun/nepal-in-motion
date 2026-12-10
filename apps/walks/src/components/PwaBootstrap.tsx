"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { captureAffiliateRef } from "../lib/entitlementClient";

export function PwaBootstrap() {
  const searchParams = useSearchParams();
  const searchStr = searchParams.toString();

  useEffect(() => {
    if (searchStr) {
      captureAffiliateRef(`?${searchStr}`);
    }
  }, [searchStr]);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      process.env.NODE_ENV === "production"
    ) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Service worker registration failure should not block rendering
      });
    }
  }, []);

  return null;
}
