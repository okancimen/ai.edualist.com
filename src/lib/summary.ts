// Shared by the share panel and the API routes.
export const MAX_SUMMARY_CHARS = 2000;

const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
const PHONE = /^\+?[\d\s().-]{7,25}$/;

export function isEmail(value: string): boolean {
  return value.length <= 254 && EMAIL.test(value);
}

export function isContact(value: string): boolean {
  return isEmail(value) || (PHONE.test(value) && value.replace(/\D/g, "").length >= 7);
}
