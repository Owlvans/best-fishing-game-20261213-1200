// fish-art.js — draws each species as itself: body plan, pattern, fins.
// One function, used for the leaping fish, the catch card and the log.

export function drawFish(ctx, species, x, y, size, flip = 1, wiggle = 0, silhouette = false) {
  const long = species.pattern === 'long' || species.pattern === 'plates';
  const disc = species.pattern === 'disc';
  const len = size * (long ? 1.5 : disc ? 0.85 : 1.15);
  const hgt = size * (disc ? 0.95 : long ? 0.34 : 0.52);
  const body = silhouette ? 'rgba(120,175,190,0.42)' : species.body;
  const belly = silhouette ? 'rgba(120,175,190,0.28)' : species.belly;
  const fin = silhouette ? 'rgba(120,175,190,0.38)' : species.fin;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.rotate(Math.sin(wiggle) * 0.08);

  // Tail, sweeping with the wiggle.
  const tailSweep = Math.sin(wiggle * 2.2) * size * 0.12;
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.72, -hgt * 0.55 + tailSweep, -len * 0.78, -hgt * 0.72 + tailSweep);
  ctx.quadraticCurveTo(-len * 0.62, 0, -len * 0.78, hgt * 0.72 + tailSweep);
  ctx.quadraticCurveTo(-len * 0.72, hgt * 0.55 + tailSweep, -len * 0.42, 0);
  ctx.fill();

  // Body: a tapered almond, nose to the right.
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, body); grad.addColorStop(0.62, body); grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.52, 0);
  ctx.quadraticCurveTo(len * 0.28, -hgt * 0.58, -len * 0.18, -hgt * 0.5);
  ctx.quadraticCurveTo(-len * 0.48, -hgt * 0.34, -len * 0.48, 0);
  ctx.quadraticCurveTo(-len * 0.48, hgt * 0.34, -len * 0.18, hgt * 0.5);
  ctx.quadraticCurveTo(len * 0.28, hgt * 0.58, len * 0.52, 0);
  ctx.fill();

  if (!silhouette) drawPattern(ctx, species, len, hgt);

  // Dorsal + pectoral fins.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.05, -hgt * 0.48);
  ctx.quadraticCurveTo(len * 0.08, -hgt * 0.95, len * 0.24, -hgt * 0.44);
  ctx.quadraticCurveTo(len * 0.08, -hgt * 0.34, -len * 0.05, -hgt * 0.48);
  ctx.fill();
  ctx.save();
  ctx.translate(len * 0.12, hgt * 0.22);
  ctx.rotate(0.7 + Math.sin(wiggle * 2.2) * 0.25);
  ctx.beginPath(); ctx.ellipse(0, size * 0.12, size * 0.07, size * 0.17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Gill curve, eye, mouth.
  ctx.strokeStyle = 'rgba(6,34,43,0.35)'; ctx.lineWidth = Math.max(1.5, size * 0.02);
  ctx.beginPath(); ctx.arc(len * 0.3, 0, hgt * 0.42, -1.1, 1.1); ctx.stroke();
  if (!silhouette) {
    ctx.fillStyle = '#10222b';
    ctx.beginPath(); ctx.arc(len * 0.38, -hgt * 0.14, Math.max(2, size * 0.045), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff8e6';
    ctx.beginPath(); ctx.arc(len * 0.395, -hgt * 0.17, Math.max(1, size * 0.016), 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(6,34,43,0.5)';
  ctx.beginPath(); ctx.arc(len * 0.5, hgt * 0.06, size * 0.05, 0.4, 2.4); ctx.stroke();

  if (species.pattern === 'whiskers' && !silhouette) {
    ctx.strokeStyle = species.belly; ctx.lineWidth = Math.max(1.5, size * 0.018);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.48, hgt * 0.1 * s);
      ctx.quadraticCurveTo(len * 0.72, hgt * 0.34 * s, len * 0.86, hgt * 0.2 * s);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawPattern(ctx, species, len, hgt) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(len * 0.52, 0);
  ctx.quadraticCurveTo(len * 0.28, -hgt * 0.58, -len * 0.18, -hgt * 0.5);
  ctx.quadraticCurveTo(-len * 0.48, -hgt * 0.34, -len * 0.48, 0);
  ctx.quadraticCurveTo(-len * 0.48, hgt * 0.34, -len * 0.18, hgt * 0.5);
  ctx.quadraticCurveTo(len * 0.28, hgt * 0.58, len * 0.52, 0);
  ctx.clip();
  const ink = 'rgba(10,38,48,0.38)';
  if (species.pattern === 'bars') {
    ctx.fillStyle = ink;
    for (let i = 0; i < 5; i++) ctx.fillRect(-len * 0.34 + i * len * 0.16, -hgt / 2, len * 0.055, hgt);
  } else if (species.pattern === 'stripe') {
    ctx.fillStyle = 'rgba(255,244,200,0.55)';
    ctx.fillRect(-len / 2, -hgt * 0.09, len, hgt * 0.18);
    ctx.fillStyle = ink; ctx.fillRect(-len / 2, -hgt * 0.16, len, hgt * 0.05);
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = 'rgba(217,111,78,0.85)';
    const spots = [[-0.3, -0.18], [-0.12, 0.1], [0.02, -0.24], [0.14, 0.16], [-0.22, 0.24], [0.24, -0.1], [-0.4, 0.05]];
    for (const [sx, sy] of spots) { ctx.beginPath(); ctx.arc(len * sx, hgt * sy, hgt * 0.09, 0, Math.PI * 2); ctx.fill(); }
  } else if (species.pattern === 'patches') {
    ctx.fillStyle = '#e4572e';
    const patches = [[-0.25, -0.15, 0.2], [0.08, 0.12, 0.24], [0.3, -0.18, 0.14]];
    for (const [sx, sy, r] of patches) { ctx.beginPath(); ctx.ellipse(len * sx, hgt * sy, len * r * 0.6, hgt * r, 0.4, 0, Math.PI * 2); ctx.fill(); }
  } else if (species.pattern === 'plates') {
    ctx.strokeStyle = 'rgba(240,246,250,0.7)'; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(-len * 0.4 + i * len * 0.15, -hgt * 0.3);
      ctx.lineTo(-len * 0.34 + i * len * 0.15, hgt * 0.05);
      ctx.stroke();
    }
  } else if (species.pattern === 'disc') {
    ctx.fillStyle = 'rgba(160,60,70,0.5)';
    ctx.beginPath(); ctx.ellipse(len * 0.05, 0, len * 0.16, hgt * 0.42, 0, 0, Math.PI * 2); ctx.fill();
  } else if (species.pattern === 'long') {
    ctx.fillStyle = 'rgba(240,240,200,0.6)';
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(-len * 0.4 + i * len * 0.13, (i % 2 ? -1 : 1) * hgt * 0.16, hgt * 0.1, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
}

// A row of scale sparkles for the catch card.
export function drawSparkles(ctx, x, y, spread, t, color = '#ffd98a') {
  ctx.save(); ctx.fillStyle = color;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + t * 0.7;
    const r = spread * (0.75 + 0.25 * Math.sin(t * 3 + i));
    const sx = x + Math.cos(a) * r, sy = y + Math.sin(a) * r * 0.55;
    const s = 3 + 2.5 * Math.abs(Math.sin(t * 4 + i * 1.7));
    ctx.beginPath();
    ctx.moveTo(sx, sy - s); ctx.lineTo(sx + s * 0.35, sy); ctx.lineTo(sx, sy + s); ctx.lineTo(sx - s * 0.35, sy);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
