// Keep the three vertical intervals equal even for small portfolios.
export function scaleStep(peak: number, whole = false) {
  if (!peak) return 1
  const target = (peak * 1.03) / 3
  const magnitude = 10 ** Math.floor(Math.log10(target))
  const unit =
    [1, 1.2, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9, 10].find((m) => m * magnitude >= target) ?? 10
  return whole ? Math.ceil(unit * magnitude) : unit * magnitude
}
