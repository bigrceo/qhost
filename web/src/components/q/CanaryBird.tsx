/** Pixel canary with a heartbeat line. */
export function CanaryBird({ dead = false }: { dead?: boolean }) {
  const c = dead ? "#717780" : "#fc6";
  const px: [number, number][] = [
    [5,1],[6,1],[7,1],[4,2],[5,2],[6,2],[7,2],[8,2],[4,3],[5,3],[6,3],[7,3],[8,3],[9,3],
    [1,4],[2,4],[3,4],[4,4],[5,4],[6,4],[7,4],[8,4],[0,5],[1,5],[2,5],[3,5],[4,5],[5,5],[6,5],[7,5],
    [1,6],[2,6],[3,6],[4,6],[5,6],[6,6],[2,7],[3,7],[4,7],[5,7],[4,8],[4,9],[3,10],[4,10],[5,10],
  ];
  return (
    <svg viewBox="0 0 200 110" className="canary-svg" aria-hidden>
      <g transform="translate(60 4) scale(7)">
        {px.map(([x, y], i) => <rect key={i} x={x} y={y} width="1" height="1" fill={c} />)}
        <rect x="7" y="2" width="1" height="1" fill="#000" />
        <rect x="9" y="3" width="1.4" height="1" fill={dead ? "#555" : "#f93"} />
      </g>
      <path className={dead ? "" : "pulse"} stroke={dead ? "#3a3d42" : undefined} d={dead ? "M0 92 H200" : "M0 92 H60 L70 92 L76 78 L84 106 L90 92 H200"} />
    </svg>
  );
}
