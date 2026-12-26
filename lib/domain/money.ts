// Price formatting. Money is integer agorot; Western digits (45 ₪).

export function formatPrice(agorot: number): string {
  const shekels = agorot / 100;
  return `${Number.isInteger(shekels) ? shekels : shekels.toFixed(2)} ₪`;
}
