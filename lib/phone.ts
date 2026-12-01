export function normalizePhone(value: string) {
  return value.replace(/\s+/g, "");
}

export function isZimMobile(value: string) {
  return /^(\+263|0)7\d{8}$/.test(normalizePhone(value));
}
