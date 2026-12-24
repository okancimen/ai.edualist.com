"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { GA_ID, startAnalytics, track } from "@/lib/analytics";

/** Loads Google Analytics on the live chat pages. */
export function Analytics() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the queue must exist before the script loads
    setReady(startAnalytics());
    // Covers the header button and the WhatsApp links in Edua's replies
    const onClick = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest('a[href*="wa.me/"]')) track("whatsapp_click");
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return ready ? <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" /> : null;
}
