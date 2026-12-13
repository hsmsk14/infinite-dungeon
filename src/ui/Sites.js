export const sites = {
  shop: ['상점', '#ffab7c', 'S'], rest: ['휴식', '#83efac', '+'],
  treasure: ['보물', '#ffcf51', 'T'], event: ['제단', '#d68cff', '?'], exit: ['계단', '#5af1ea', '>'],
};

export function drawSites(ctx, g) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 11px monospace';
  for (const { x, y, kind } of g.map.sites) {
    const used = g.done.includes(kind);
    const [name, color] = sites[kind];
    ctx.save();
    ctx.translate(x, y);
    if (used) ctx.globalAlpha = .38;
    const rect = (x, y, w, h, fill) => {
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, w, h);
    };
    const ink = '#161324';
    rect(-15, -4, 30, 6, ink);
    rect(-14, -1, 28, 2, color);
    if (kind === 'exit') {
      rect(-15, -24, 30, 23, ink);
      for (let i = 0; i < 4; i++) rect(-10 + i * 2, -20 + i * 5, 20 - 4 * i, 3, color);
    } else if (kind === 'shop') {
      rect(-13, -24, 26, 22, '#6f4236');
      rect(-10, -20, 20, 12, ink);
      for (let i = 0; i < 5; i++) rect(-15 + i * 6, -27, 6, 10 - (i % 2) * 3, i % 2 ? '#ca4747' : '#ffdc95');
    } else if (kind === 'rest') {
      rect(-7, -19, 14, 15, '#c25738');
      rect(-3, -24, 6, 20, '#ffb137');
      rect(-3, -12, 6, 8, '#fff4ab');
      rect(-12, -6, 24, 4, '#966140');
    } else if (kind === 'treasure') {
      rect(-13, -20, 26, 18, '#8f4633');
      rect(-13, -14, 26, 3, color);
      rect(-3, -15, 6, 8, '#fff2b1');
    } else {
      rect(-10, -8, 20, 5, '#998abb');
      for (let i = -3; i <= 3; i++) {
        const size = 8 - Math.abs(i) * 2;
        rect(-size, -20 + i * 3, size * 2, 3, color);
      }
      rect(-2, -23, 4, 8, '#fff3ff');
    }
    rect(-21, -47, 42, 15, ink);
    ctx.fillStyle = color;
    ctx.fillText(used ? '완료' : kind === 'exit' && g.boss ? '봉인' : name, 0, -36);
    ctx.restore();
  }
  ctx.restore();
}
