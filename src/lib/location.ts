export type VisitorLocation = { city: string | null; country: string | null };

/** Vercel's estimate of where a visitor is, based on their connection. Empty on a local computer. */
export function visitorLocation(headers: Headers): VisitorLocation {
  const country = headers.get("x-vercel-ip-country");
  let city = headers.get("x-vercel-ip-city");
  try {
    city = city && decodeURIComponent(city);
  } catch {
    // Not encoded as expected: keep it as it came
  }
  return {
    city: city?.trim().slice(0, 100) || null,
    country: country && /^[A-Z]{2}$/.test(country) ? country : null,
  };
}

const countries = new Intl.DisplayNames("en", { type: "region" });

/** "Dubai, United Arab Emirates", or null if nothing is known. */
export function formatLocation({ city, country }: VisitorLocation): string | null {
  return [city, country && countries.of(country)].filter(Boolean).join(", ") || null;
}
