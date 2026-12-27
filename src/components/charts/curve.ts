/** Smooth path through every point. It never rises above or dips below the values it joins. */
export function curvePath(points: Array<[x: number, y: number]>): string {
  const slope = (i: number) =>
    (points[i + 1][1] - points[i][1]) / (points[i + 1][0] - points[i][0]);
  const tangents = points.map((_, i) => {
    if (i === 0 || i === points.length - 1) return 0;
    const [before, after] = [slope(i - 1), slope(i)];
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });
  return points
    .map(([x, y], i) => {
      if (i === 0) return `M${x},${y}`;
      const [px, py] = points[i - 1];
      const third = (x - px) / 3;
      return `C${px + third},${py + tangents[i - 1] * third} ${x - third},${y - tangents[i] * third} ${x},${y}`;
    })
    .join(" ");
}
