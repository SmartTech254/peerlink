export function starSummary(avg: number, count: number) {
  if (count < 1) return 'No reviews yet'
  return `${avg.toFixed(1)} / 5 · ${count} ${count === 1 ? 'review' : 'reviews'}`
}
