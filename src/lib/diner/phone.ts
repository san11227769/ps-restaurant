export function normalizeDinerPhone(value: string) {
  const compact = value.trim().replace(/[\s().-]/g, "");
  if (!/^\+?\d+$/.test(compact)) return null;

  let normalized = compact;
  if (!normalized.startsWith("+")) {
    if (/^\d{10}$/.test(normalized)) {
      if (!/^[6-9]\d{9}$/.test(normalized)) return null;
      normalized = `+91${normalized}`;
    } else if (/^91\d{10}$/.test(normalized)) {
      if (!/^91[6-9]\d{9}$/.test(normalized)) return null;
      normalized = `+${normalized}`;
    } else {
      return null;
    }
  }

  const digits = normalized.slice(1);
  if (!/^[1-9]\d{7,14}$/.test(digits)) return null;
  if (digits.startsWith("91") && !/^91[6-9]\d{9}$/.test(digits)) return null;
  return `+${digits}`;
}
