const MONTH = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?";
const DATE = `(?:(?:in|since|during|for)\\s+)?(?:${MONTH}\\s+)?20\\d\\d(?:\\s*[-–/]\\s*\\d{2,4})?`;
const NUMBER = "one|two|three|four|five|six|seven|eight|nine|ten|several|\\d+";
const LEVEL = "(?:grade|year|kg|fs)\\s*\\d+";

const PLACEMENT = /\bplac(?:ed|ing)\b|\bplacements? (?:for|of)\b|yerleştir/i;
const CHILD = /\b(?:student|pupil|child|boy|girl|son|daughter|sibling|brother|sister|twin)|öğrenci|çocuk/i;
/** Anything that could still say who, when or how many. "One of the best" is harmless. */
const DETAIL = new RegExp(
  `\\d|\\b(?:${NUMBER}|grade|kindergarten|boy|girl|son|daughter|sibling|brother|sister|twin)s?\\b(?! of (?!them))|\\b${MONTH}(?=\\s|$)|sınıf`,
  "i"
);

const GENERAL = "Edualist has placed students at this school.";

function hide(sentence: string): string {
  if (!PLACEMENT.test(sentence) || !CHILD.test(sentence)) return sentence;
  const text = sentence
    .replace(/^most recently,?\s*/i, "")
    .replace(new RegExp(`^${DATE},?\\s*`, "i"), "")
    .replace(new RegExp(`,?\\s*\\b${DATE}`, "gi"), "")
    .replace(new RegExp(`\\s*[—–][^—–]*\\b${LEVEL}[^—–]*[—–]\\s*`, "gi"), ", ")
    .replace(/\ba (?:mid-year )?placement for\b/gi, "placements for")
    .replace(new RegExp(`\\b(?:a|an|${NUMBER})\\s+(?:${LEVEL}\\s+)?(?:student|pupil|child)(?:s|ren)?\\b`, "gi"), "students");
  return DETAIL.test(text) ? GENERAL : text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Removes the grade, date and number of placed students from a school note, so that no child
 * can be recognised. A sentence it can't clean fully is replaced by a general one.
 */
export function hidePlacementDetails(text: string): string {
  return text.split(/(?<=[.!?])\s+(?!\p{Ll})|\n+/u).map(hide).join(" ");
}
