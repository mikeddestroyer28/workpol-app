export function estMonthlyNet(payU26, isU26 = true) {
  return Math.round(payU26 * 40 * 4.33 * (isU26 ? 0.87 : 0.7));
}
export const formatZl = (n) => `${Math.round(n).toLocaleString()} zł`;
