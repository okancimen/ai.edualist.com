type GreetingPartner = { name: string; readerDemo?: boolean };

type Text = {
  /** The language's English name, for Edua's instructions. */
  name: string;
  intro: string;
  /** For an agency that offers Edua to its clients. */
  agency: (partner: string) => string;
  /** For a preview: must not claim a partnership. */
  preview: (partner: string) => string;
  languages: string;
  askName: string;
};

const TEXTS = {
  en: {
    name: "English",
    intro: "Hello! I'm Edua, AI assistant of Edualist.",
    agency: (p) => `${p} offers me to its clients to help with choosing a school in Dubai.`,
    preview: (p) => `I can help clients of ${p} choose a school in Dubai.`,
    languages:
      "I can chat in English, Turkish, Arabic, French, German, Russian and Spanish. Other languages are also possible, so just write in the one you prefer.",
    askName: "May I have your name to start?",
  },
  tr: {
    name: "Turkish",
    intro: "Merhaba! Ben Edua, Edualist'in yapay zekâ asistanıyım.",
    agency: (p) => `${p}, Dubai'de okul seçiminde yardımcı olmam için beni müşterilerine sunuyor.`,
    preview: (p) => `${p} müşterilerine Dubai'de okul seçiminde yardımcı olabilirim.`,
    languages:
      "Türkçe, İngilizce, Arapça, Fransızca, Almanca, Rusça ve İspanyolca sohbet edebilirim. Diğer diller de mümkün, tercih ettiğiniz dilde yazmanız yeterli.",
    askName: "Başlamak için adınızı öğrenebilir miyim?",
  },
  ar: {
    name: "Arabic",
    intro: "مرحبًا! أنا Edua، مساعدة الذكاء الاصطناعي لدى Edualist.",
    agency: (p) => `تقدّم ${p} خدمتي لعملائها لمساعدتهم في اختيار مدرسة في دبي.`,
    preview: (p) => `يمكنني مساعدة عملاء ${p} في اختيار مدرسة في دبي.`,
    languages:
      "يمكنني الدردشة بالعربية والإنجليزية والتركية والفرنسية والألمانية والروسية والإسبانية. ويمكن استخدام لغات أخرى أيضًا، فاكتبوا باللغة التي تفضلونها.",
    askName: "هل لي أن أعرف اسمكم لنبدأ؟",
  },
  fr: {
    name: "French",
    intro: "Bonjour ! Je suis Edua, l'assistante IA d'Edualist.",
    agency: (p) => `${p} me propose à ses clients pour les aider à choisir une école à Dubaï.`,
    preview: (p) => `Je peux aider les clients de ${p} à choisir une école à Dubaï.`,
    languages:
      "Je peux échanger en français, anglais, turc, arabe, allemand, russe et espagnol. D'autres langues sont aussi possibles : écrivez simplement dans celle que vous préférez.",
    askName: "Pour commencer, puis-je avoir votre nom ?",
  },
  de: {
    name: "German",
    intro: "Hallo! Ich bin Edua, die KI-Assistentin von Edualist.",
    agency: (p) => `Über ${p} helfe ich Kunden bei der Schulwahl in Dubai.`,
    preview: (p) => `Ich kann Kunden von ${p} bei der Schulwahl in Dubai helfen.`,
    languages:
      "Ich kann auf Deutsch, Englisch, Türkisch, Arabisch, Französisch, Russisch und Spanisch chatten. Andere Sprachen sind auch möglich: Schreiben Sie einfach in der Sprache, die Sie bevorzugen.",
    askName: "Darf ich zu Beginn Ihren Namen erfahren?",
  },
  ru: {
    name: "Russian",
    intro: "Здравствуйте! Я Edua, ИИ-ассистент Edualist.",
    agency: (p) => `${p} предлагает своим клиентам мою помощь в выборе школы в Дубае.`,
    preview: (p) => `Я могу помочь клиентам ${p} выбрать школу в Дубае.`,
    languages:
      "Я могу общаться на русском, английском, турецком, арабском, французском, немецком и испанском языках. Можно писать и на других языках: просто выберите удобный для вас.",
    askName: "Как вас зовут?",
  },
  es: {
    name: "Spanish",
    intro: "¡Hola! Soy Edua, la asistente de IA de Edualist.",
    agency: (p) => `${p} me ofrece a sus clientes para ayudarles a elegir colegio en Dubái.`,
    preview: (p) => `Puedo ayudar a los clientes de ${p} a elegir colegio en Dubái.`,
    languages:
      "Puedo chatear en español, inglés, turco, árabe, francés, alemán y ruso. También es posible usar otros idiomas: escriba en el que prefiera.",
    askName: "Para empezar, ¿me dice su nombre?",
  },
} satisfies Record<string, Text>;

export type GreetingLanguage = keyof typeof TEXTS;

/** Turns a browser language such as "tr-TR" into a greeting language, or English if there is none. */
export function greetingLanguage(browserLanguage: unknown): GreetingLanguage {
  const code = typeof browserLanguage === "string" ? browserLanguage.toLowerCase().split("-")[0] : "";
  return Object.hasOwn(TEXTS, code) ? (code as GreetingLanguage) : "en";
}

export function textDirection(language: GreetingLanguage): "rtl" | "ltr" {
  return language === "ar" ? "rtl" : "ltr";
}

export function languageName(language: GreetingLanguage): string {
  return TEXTS[language].name;
}

/** Edua's opening line. Shown on the page and quoted in the system prompt, so both stay the same. */
export function greeting(partner?: GreetingPartner, language: GreetingLanguage = "en"): string {
  const t: Text = TEXTS[language];
  const about = partner && (partner.readerDemo ? t.preview(partner.name) : t.agency(partner.name));
  const lineBreak = partner?.readerDemo ? "\n" : " ";
  return [t.intro, about, t.languages].filter(Boolean).join(" ") + lineBreak + t.askName;
}
