import type { GreetingLanguage } from "@/lib/greeting";

type UiText = {
  name: string;
  email: string;
  continue: string;
  question: string;
  send: string;
  /** Shown on an agency's page. */
  privacy: (partner: string) => string;
  shareWithAgent: string;
  shareWithEdualist: string;
  preparing: string;
  reviewFirst: string;
  reviewTitle: (receiver: string) => string;
  summary: string;
  contact: string;
  agreeAgent: (name: string, partner: string) => string;
  agreeEdualist: (name: string) => string;
  sending: string;
  cancel: string;
  sent: (receiver: string) => string;
  errorEmpty: string;
  errorLimit: string;
  errorContact: string;
  errorOther: string;
};

/** The chat page's own wording. Turkish avoids endings on company names, because they change with each name. */
export const UI_TEXT: Record<GreetingLanguage, UiText> = {
  en: {
    name: "Your name",
    email: "Email (optional)",
    continue: "Continue",
    question: "Type your question...",
    send: "Send",
    privacy: (p) => `Edualist runs this chat. ${p} sees only what you choose to share.`,
    shareWithAgent: "Share summary with my agent",
    shareWithEdualist: "Share summary with Edualist",
    preparing: "Preparing your summary...",
    reviewFirst: "You can review and edit it before anything is sent.",
    reviewTitle: (r) => `Review your summary for ${r}`,
    summary: "Summary (edit or delete anything you like)",
    contact: "Your phone number or email",
    agreeAgent: (n, p) => `I agree that Edualist sends this summary, my name (${n}) and my contact details to ${p}.`,
    agreeEdualist: (n) => `I agree to send this summary, my name (${n}) and my contact details to Edualist.`,
    sending: "Sending...",
    cancel: "Cancel",
    sent: (r) => `Your summary has been sent to ${r}. You may resume your conversation.`,
    errorEmpty: "There isn't enough to summarise yet. Tell Edua a little more about what you need.",
    errorLimit: "The limit for today has been reached. Please try again tomorrow.",
    errorContact: "Please enter a valid phone number or email.",
    errorOther: "Something went wrong. Please try again.",
  },
  tr: {
    name: "Adınız",
    email: "E-posta (isteğe bağlı)",
    continue: "Devam",
    question: "Sorunuzu yazın...",
    send: "Gönder",
    privacy: (p) => `Bu sohbeti Edualist yürütür. ${p} yalnızca paylaşmayı seçtiğiniz bilgileri görür.`,
    shareWithAgent: "Özeti emlak danışmanımla paylaş",
    shareWithEdualist: "Özeti Edualist ile paylaş",
    preparing: "Özetiniz hazırlanıyor...",
    reviewFirst: "Gönderilmeden önce özeti inceleyip düzenleyebilirsiniz.",
    reviewTitle: (r) => `${r} için hazırlanan özetinizi inceleyin`,
    summary: "Özet (dilediğiniz yeri düzenleyin veya silin)",
    contact: "Telefon numaranız veya e-posta adresiniz",
    agreeAgent: (n, p) =>
      `Bu özetin, adımın (${n}) ve iletişim bilgilerimin Edualist tarafından ${p} ile paylaşılmasını kabul ediyorum.`,
    agreeEdualist: (n) => `Bu özetin, adımın (${n}) ve iletişim bilgilerimin Edualist ile paylaşılmasını kabul ediyorum.`,
    sending: "Gönderiliyor...",
    cancel: "Vazgeç",
    sent: (r) => `Özetiniz ${r} ile paylaşıldı. Sohbetinize devam edebilirsiniz.`,
    errorEmpty: "Özetlemek için henüz yeterli bilgi yok. Edua'ya ihtiyacınızı biraz daha anlatın.",
    errorLimit: "Bugünkü sınıra ulaşıldı. Lütfen yarın tekrar deneyin.",
    errorContact: "Lütfen geçerli bir telefon numarası veya e-posta adresi girin.",
    errorOther: "Bir hata oluştu. Lütfen tekrar deneyin.",
  },
  ar: {
    name: "الاسم",
    email: "البريد الإلكتروني (اختياري)",
    continue: "متابعة",
    question: "اكتبوا سؤالكم...",
    send: "إرسال",
    privacy: (p) => `تدير Edualist هذه الدردشة. لا ترى ${p} إلا ما تختارون مشاركته.`,
    shareWithAgent: "مشاركة الملخص مع وكيلي العقاري",
    shareWithEdualist: "مشاركة الملخص مع Edualist",
    preparing: "جارٍ إعداد الملخص...",
    reviewFirst: "يمكنكم مراجعته وتعديله قبل إرسال أي شيء.",
    reviewTitle: (r) => `راجعوا الملخص المُعدّ لإرساله إلى ${r}`,
    summary: "الملخص (يمكنكم تعديل أو حذف ما تشاؤون)",
    contact: "رقم هاتفكم أو بريدكم الإلكتروني",
    agreeAgent: (n, p) => `أوافق على أن ترسل Edualist هذا الملخص واسمي (${n}) وبيانات الاتصال الخاصة بي إلى ${p}.`,
    agreeEdualist: (n) => `أوافق على إرسال هذا الملخص واسمي (${n}) وبيانات الاتصال الخاصة بي إلى Edualist.`,
    sending: "جارٍ الإرسال...",
    cancel: "إلغاء",
    sent: (r) => `تم إرسال الملخص إلى ${r}. يمكنكم متابعة المحادثة.`,
    errorEmpty: "لا توجد معلومات كافية للتلخيص بعد. أخبروا Edua بالمزيد عمّا تحتاجون إليه.",
    errorLimit: "تم بلوغ الحد المسموح به اليوم. يُرجى المحاولة مرة أخرى غدًا.",
    errorContact: "يُرجى إدخال رقم هاتف أو بريد إلكتروني صحيح.",
    errorOther: "حدث خطأ ما. يُرجى المحاولة مرة أخرى.",
  },
  fr: {
    name: "Votre nom",
    email: "E-mail (facultatif)",
    continue: "Continuer",
    question: "Écrivez votre question...",
    send: "Envoyer",
    privacy: (p) => `Edualist gère cette conversation. ${p} ne voit que ce que vous choisissez de partager.`,
    shareWithAgent: "Partager le résumé avec mon agent immobilier",
    shareWithEdualist: "Partager le résumé avec Edualist",
    preparing: "Préparation de votre résumé...",
    reviewFirst: "Vous pouvez le relire et le modifier avant tout envoi.",
    reviewTitle: (r) => `Relisez votre résumé destiné à ${r}`,
    summary: "Résumé (modifiez ou supprimez ce que vous voulez)",
    contact: "Votre numéro de téléphone ou e-mail",
    agreeAgent: (n, p) => `J'accepte qu'Edualist envoie ce résumé, mon nom (${n}) et mes coordonnées à ${p}.`,
    agreeEdualist: (n) => `J'accepte d'envoyer ce résumé, mon nom (${n}) et mes coordonnées à Edualist.`,
    sending: "Envoi en cours...",
    cancel: "Annuler",
    sent: (r) => `Votre résumé a été envoyé à ${r}. Vous pouvez reprendre votre conversation.`,
    errorEmpty: "Il n'y a pas encore assez d'informations à résumer. Dites-en un peu plus à Edua sur vos besoins.",
    errorLimit: "La limite du jour est atteinte. Veuillez réessayer demain.",
    errorContact: "Veuillez saisir un numéro de téléphone ou un e-mail valide.",
    errorOther: "Une erreur s'est produite. Veuillez réessayer.",
  },
  de: {
    name: "Ihr Name",
    email: "E-Mail (optional)",
    continue: "Weiter",
    question: "Ihre Frage...",
    send: "Senden",
    privacy: (p) => `Edualist betreibt diesen Chat. ${p} sieht nur, was Sie teilen möchten.`,
    shareWithAgent: "Zusammenfassung an meinen Makler senden",
    shareWithEdualist: "Zusammenfassung an Edualist senden",
    preparing: "Ihre Zusammenfassung wird erstellt...",
    reviewFirst: "Sie können sie prüfen und bearbeiten, bevor etwas gesendet wird.",
    reviewTitle: (r) => `Prüfen Sie Ihre Zusammenfassung für ${r}`,
    summary: "Zusammenfassung (Sie können alles ändern oder löschen)",
    contact: "Ihre Telefonnummer oder E-Mail-Adresse",
    agreeAgent: (n, p) =>
      `Ich bin damit einverstanden, dass Edualist diese Zusammenfassung, meinen Namen (${n}) und meine Kontaktdaten an ${p} sendet.`,
    agreeEdualist: (n) =>
      `Ich bin damit einverstanden, dass diese Zusammenfassung, mein Name (${n}) und meine Kontaktdaten an Edualist gesendet werden.`,
    sending: "Wird gesendet...",
    cancel: "Abbrechen",
    sent: (r) => `Ihre Zusammenfassung wurde an ${r} gesendet. Sie können Ihr Gespräch fortsetzen.`,
    errorEmpty: "Für eine Zusammenfassung reicht es noch nicht. Erzählen Sie Edua etwas mehr darüber, was Sie suchen.",
    errorLimit: "Das Limit für heute ist erreicht. Bitte versuchen Sie es morgen erneut.",
    errorContact: "Bitte geben Sie eine gültige Telefonnummer oder E-Mail-Adresse ein.",
    errorOther: "Etwas ist schiefgelaufen. Bitte versuchen Sie es erneut.",
  },
  ru: {
    name: "Ваше имя",
    email: "Эл. почта (необязательно)",
    continue: "Продолжить",
    question: "Напишите ваш вопрос...",
    send: "Отправить",
    privacy: (p) => `Этот чат ведёт Edualist. ${p} видит только то, чем вы решите поделиться.`,
    shareWithAgent: "Отправить сводку моему риелтору",
    shareWithEdualist: "Отправить сводку в Edualist",
    preparing: "Готовим сводку...",
    reviewFirst: "Вы сможете проверить и изменить её перед отправкой.",
    reviewTitle: (r) => `Проверьте сводку для ${r}`,
    summary: "Сводка (можно изменить или удалить что угодно)",
    contact: "Ваш телефон или эл. почта",
    agreeAgent: (n, p) =>
      `Я даю согласие на то, чтобы Edualist передал эту сводку, моё имя (${n}) и мои контактные данные компании ${p}.`,
    agreeEdualist: (n) => `Я даю согласие на отправку этой сводки, моего имени (${n}) и моих контактных данных в Edualist.`,
    sending: "Отправляем...",
    cancel: "Отмена",
    sent: (r) => `Ваша сводка отправлена в ${r}. Вы можете продолжить разговор.`,
    errorEmpty: "Пока недостаточно информации для сводки. Расскажите Edua немного больше о том, что вам нужно.",
    errorLimit: "Лимит на сегодня исчерпан. Пожалуйста, попробуйте завтра.",
    errorContact: "Пожалуйста, введите действительный телефон или адрес эл. почты.",
    errorOther: "Что-то пошло не так. Пожалуйста, попробуйте ещё раз.",
  },
  es: {
    name: "Su nombre",
    email: "Correo electrónico (opcional)",
    continue: "Continuar",
    question: "Escriba su pregunta...",
    send: "Enviar",
    privacy: (p) => `Edualist gestiona este chat. ${p} solo ve lo que usted decida compartir.`,
    shareWithAgent: "Compartir el resumen con mi agente inmobiliario",
    shareWithEdualist: "Compartir el resumen con Edualist",
    preparing: "Preparando su resumen...",
    reviewFirst: "Puede revisarlo y editarlo antes de que se envíe nada.",
    reviewTitle: (r) => `Revise su resumen para ${r}`,
    summary: "Resumen (edite o elimine lo que quiera)",
    contact: "Su teléfono o correo electrónico",
    agreeAgent: (n, p) => `Acepto que Edualist envíe este resumen, mi nombre (${n}) y mis datos de contacto a ${p}.`,
    agreeEdualist: (n) => `Acepto enviar este resumen, mi nombre (${n}) y mis datos de contacto a Edualist.`,
    sending: "Enviando...",
    cancel: "Cancelar",
    sent: (r) => `Su resumen se ha enviado a ${r}. Puede continuar su conversación.`,
    errorEmpty: "Todavía no hay suficiente información para resumir. Cuéntele a Edua un poco más sobre lo que necesita.",
    errorLimit: "Se ha alcanzado el límite de hoy. Vuelva a intentarlo mañana.",
    errorContact: "Introduzca un teléfono o correo electrónico válido.",
    errorOther: "Algo ha salido mal. Inténtelo de nuevo.",
  },
};
