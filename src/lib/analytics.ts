// Google Analytics. Never pass names, contact details or chat text to track().

export const GA_ID = "G-5KG3GY4CNJ";
/** Tests and preview sites must not add visits to the live reports. */
const LIVE_HOST = "ai.edualist.com";

type AnalyticsEvent = "chat_started" | "summary_shared" | "whatsapp_click";
type GtagWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };
const gaWindow = () => window as GtagWindow;

/** Prepares the queue Google's script reads. Returns false where analytics must not run. */
export function startAnalytics(): boolean {
  if (location.hostname !== LIVE_HOST) return false;
  const w = gaWindow();
  if (!w.gtag) {
    const queue = (w.dataLayer ??= []);
    // Google's script only reads "arguments" objects, not arrays
    w.gtag = function () {
      // eslint-disable-next-line prefer-rest-params
      queue.push(arguments);
    };
    // Visit statistics only, nothing for advertising
    w.gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
    w.gtag("js", new Date());
    w.gtag("config", GA_ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
  }
  return true;
}

export function track(event: AnalyticsEvent) {
  gaWindow().gtag?.("event", event);
}
