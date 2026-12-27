import type { GreetingLanguage } from "@/lib/greeting";

/** "Turkish", "Türkiye", "Turquie", "турецкий", "تركيا"... but not "Turkmenistan" or "turquoise". */
const MENTION =
  /(?<!\p{L})(?:turk(?!men|s and caicos)|turq(?!uoi)|turc|turch|ture[ck]|tyrk|турец|турц|турк(?!мен)|τουρκ|तुर्क)|(?:ترك|ترک)(?:ي|ی|ية|یه|ها)|土耳其|トルコ|터키|튀르키예/u;
const DENIAL = /(?<!\p{L})(?:not|isn t|aren t|non|no) (?:a |from )?turk\p{L}*/gu;

/** Everyday Turkish words that other languages don't share, without their Turkish letters. */
const TURKISH_WORDS =
  /(?<!\p{L})(?:merhaba|evet|hayir|tesekkur\p{L}*|okul\p{L}*|cocu[kg]\p{L}*|icin|istiyor\p{L}*|ariyor\p{L}*|nedir|nasil|hangi\p{L}*|lutfen|yasinda\p{L}*|ucret\p{L}*|sinif\p{L}*|tasiniyor\p{L}*|tasinaca\p{L}*|kizim\p{L}*|oglum\p{L}*|degil\p{L}*|bilmiyor\p{L}*|m[iu]s[iu]n[iu]z|var mi|fark etmez|ne kadar|onerir\p{L}*|oneri\p{L}*)(?!\p{L})/u;

function simplify(text: string): string {
  return text
    .toLowerCase()
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
}

/**
 * Whether Turkish topics belong in this chat: the browser is set to Turkish, or the visitor
 * writes in Turkish, says they are Turkish or asks about it. Never guessed from a name.
 */
export function isTurkishRelevant(userMessages: string[], browserLanguage: GreetingLanguage): boolean {
  if (browserLanguage === "tr") return true;
  return userMessages.some((message, i) => {
    const text = simplify(message);
    if (TURKISH_WORDS.test(text)) return true;
    // The first message is the visitor's name, and "Türk" is also a surname
    if (i === 0 && text.split(" ").length <= 4) return false;
    return MENTION.test(text.replace(DENIAL, " "));
  });
}

/** Leaves out the sentences of a school note that bring up Turkish topics. */
export function withoutTurkishSentences(text: string | null): string | undefined {
  return (
    text
      ?.split(/(?<=[.!?])\s+|\n+/)
      .filter((sentence) => !MENTION.test(simplify(sentence)))
      .join(" ")
      .trim() || undefined
  );
}
