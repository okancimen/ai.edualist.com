/** Edua's opening line. Shown on the page and quoted in the system prompt, so both stay the same. */
export function greeting(partner?: { name: string; readerDemo?: boolean }): string {
  let intro = "Hello! I'm Edua, AI assistant of Edualist.";
  if (partner?.readerDemo) {
    intro += ` This is a demo for ${partner.name}, showing how I could help its readers choose a school in Dubai.`;
  } else if (partner) {
    intro += ` ${partner.name} offers me to its clients to help with choosing a school in Dubai.`;
  }
  return `${intro} I can chat in English, Turkish, Arabic, French, German and Russian. Other languages are also possible, so just write in the one you prefer. May I have your name to start?`;
}
