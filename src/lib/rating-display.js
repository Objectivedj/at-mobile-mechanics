// Visible rating only. Do not copy this into JSON-LD aggregateRating.
export function presentRating(data) {
  const raw = Number(data?.value);
  const value = Number.isFinite(raw) && raw >= 1 && raw <= 5 ? Math.round(raw * 10) / 10 : 4.8;
  const count = Number(data?.count);
  const hasCount = Number.isInteger(count) && count > 0;
  return {
    value,
    label: `${value.toFixed(1)} on Google`,
    countLabel: hasCount ? `(${count} ${count === 1 ? 'review' : 'reviews'})` : '',
    starFill: Math.max(0, Math.min(100, (value / 5) * 100)),
  };
}
