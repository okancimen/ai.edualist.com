/** Edua's opening line. Shown on the page and quoted in the system prompt, so both stay the same. */
export function greeting(partnerName?: string): string {
  const intro = partnerName
    ? `Hello! I'm Edua, AI assistant of Edualist. ${partnerName} offers me to its clients to help with choosing a school in Dubai.`
    : "Hello! I'm Edua, AI assistant of Edualist.";
  return `${intro} I can chat in English, Turkish, Arabic, French, German and Russian. Other languages are also possible, so just write in the one you prefer. May I have your name to start?`;
}
