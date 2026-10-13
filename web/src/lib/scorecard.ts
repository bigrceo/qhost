"use client";
/** Draws a shareable 1200×675 score card in the browser and downloads it as a PNG. Nothing is uploaded. */
const G: [number, number][] = [[3,1],[4,1],[5,1],[6,1],[7,1],[2,2],[3,2],[4,2],[5,2],[6,2],[7,2],[8,2],[2,3],[3,3],[4,3],[5,3],[6,3],[7,3],[8,3],[2,4],[3,4],[4,4],[5,4],[6,4],[7,4],[8,4],[2,5],[3,5],[4,5],[5,5],[6,5],[7,5],[8,5],[2,6],[3,6],[4,6],[5,6],[6,6],[7,6],[8,6],[2,7],[3,7],[4,7],[5,7],[6,7],[7,7],[8,7],[2,8],[3,8],[5,8],[7,8],[8,8],[2,9],[5,9],[8,9]];

export function downloadScoreCard(o: { score: number; verdict: string; chain: string; address: string; holds: string }) {
  const W = 1200, H = 675, c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d"); if (!x) return;
  const sans = getComputedStyle(document.body).fontFamily || "sans-serif";
  const col = o.score >= 70 ? "#ff5a5f" : o.score >= 35 ? "#ffcc66" : "#b9c8ff";
  x.fillStyle = "#000"; x.fillRect(0, 0, W, H);
  const g = x.createRadialGradient(880, 300, 20, 880, 300, 620); g.addColorStop(0, o.score >= 70 ? "#3a1418" : "#1c2646"); g.addColorStop(1, "#000"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = "#ffffff18"; for (let i = 0; i < W; i += 28) for (let j = 0; j < H; j += 28) x.fillRect(i, j, 2, 2);
  // brand
  const u = 4; x.fillStyle = "#eceef0"; for (const [a, b] of G) x.fillRect(64 + a * u, 44 + b * u, u, u); x.fillStyle = "#000"; x.fillRect(64 + 3 * u, 44 + 3 * u, u, u); x.fillRect(64 + 6 * u, 44 + 3 * u, u, u);
  x.fillStyle = "#eceef0"; x.font = `700 30px ${sans}`; x.fillText("qHOST", 120, 76);
  // score
  x.font = `500 20px ui-monospace, Menlo, monospace`; x.fillStyle = "#b9c8ff"; x.fillText("Q-DAY EXPOSURE SCORE", 64, 190);
  x.font = `700 260px ${sans}`; x.fillStyle = col; x.fillText(String(o.score), 54, 430);
  const w = x.measureText(String(o.score)).width; x.font = `600 64px ${sans}`; x.fillStyle = "#717780"; x.fillText("/100", 70 + w, 430);
  x.font = `700 62px ${sans}`; x.fillStyle = "#eceef0"; x.fillText(o.verdict, 64, 520);
  x.font = `500 24px ui-monospace, Menlo, monospace`; x.fillStyle = "#b2b8bf"; x.fillText(`${o.holds} · ${o.chain}`, 64, 566);
  x.fillStyle = "#717780"; x.fillText(`${o.address.slice(0, 6)}…${o.address.slice(-4)}`, 64, 602);
  x.fillStyle = "#717780"; x.fillText("scan yours: qhost.world/scan", W - 64 - x.measureText("scan yours: qhost.world/scan").width, 636);
  // big ghost
  const U = 34, ox = 760, oy = 150; x.shadowColor = col; x.shadowBlur = 60; x.fillStyle = "#eceef0"; for (const [a, b] of G) x.fillRect(ox + a * U, oy + b * U, U + 1, U + 1); x.shadowBlur = 0;
  x.fillStyle = "#000"; x.fillRect(ox + 3 * U, oy + 3 * U, U, U); x.fillRect(ox + 6 * U, oy + 3 * U, U, U);
  const a = document.createElement("a"); a.href = c.toDataURL("image/png"); a.download = `qhost-score-${o.score}.png`; a.click();
}
