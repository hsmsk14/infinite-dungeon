import { createRng } from '../world/DungeonMap.js';

// 5×7 도트 레터링. 같은 글자에 돌출된 금속 테두리와 그림자를 겹친다.
const glyph = {
  I: [31,14,14,14,14,14,31], N: [17,25,29,31,23,19,17], F: [31,24,24,30,24,24,24],
  T: [31,31,14,14,14,14,14], E: [31,24,24,30,24,24,31], D: [30,27,27,27,27,27,30],
  U: [27,27,27,27,27,27,14], G: [15,24,24,23,19,27,15], O: [14,27,27,27,27,27,14],
};

function lettering() {
  const c = document.querySelector('#title').getContext('2d');
  c.clearRect(0, 0, 220, 80);
  function word(text, y, size) {
    const x = Math.floor((220 - (text.length * 6 - 1) * size) / 2);
    for (const [offset, pad, tint] of [[3, 2, '#0b081b'], [2, 1, '#713319'], [0, 1, '#30152e'], [0, 0, null]]) {
      [...text].forEach((letter, i) => glyph[letter].forEach((bits, row) => {
        c.fillStyle = tint || ['#fffbd5','#fff1af','#ffe38a','#ffcd5a','#ffac39','#f38a2e','#ffc754'][row];
        for (let j = 0; j < 5; j++) {
          if (bits & (16 >> j)) c.fillRect(x + (i * 6 + j) * size - pad, y + row * size + offset - pad, size + pad * 2, size + pad * 2);
        }
      }));
    }
  }
  word('INFINITE', 3, 3);
  word('DUNGEON', 31, 5);
  for (const sign of [-1, 1]) {
    c.fillStyle = '#edaa51';
    for (let i = 0; i < 3; i++) c.fillRect(109 + sign * (78 + i * 5), 9 + i * 2, 2, 13 - i * 4);
    c.fillRect(sign < 0 ? 48 : 118, 75, 54, 1);
  }
  c.fillStyle = '#ffba57';
  c.fillRect(106, 74, 8, 3);
  c.fillRect(108, 72, 4, 7);
  c.fillStyle = '#fff4b4';
  c.fillRect(109, 74, 2, 2);
}

export function drawTitle() {
  lettering();
  const canvas = document.querySelector('#scenery');
  const h = canvas.height = 216;
  const w = canvas.width = Math.max(90, Math.round(h * innerWidth / innerHeight));
  const c = canvas.getContext('2d');
  const rng = createRng(82);
  const rect = (x, y, a, b, color) => {
    c.fillStyle = color;
    c.fillRect(Math.floor(x), Math.floor(y), a, b);
  };
  const sky = c.createLinearGradient(0, 0, 0, h);
  ['#0c0a25','#29205c','#67458c','#c16787','#372347'].forEach((color, i) => sky.addColorStop(i / 4, color));
  rect(0, 0, w, h, sky);
  for (let i = 0; i < w; i++) {
    const x = rng() * w, y = rng() * 126;
    rect(x, y, 1, 1, '#fff0cf88');
    if (i % 23 === 0) {
      rect(x - 1, y, 3, 1, '#ffdeb6');
      rect(x, y - 2, 1, 5, '#ffdeb6');
    }
  }
  const moon = Math.floor(.77 * w);
  for (let i = -17; i <= 17; i++) {
    const r = Math.round(Math.sqrt(290 - i * i));
    rect(moon - r, 51 + i, 2 * r, 1, i < 3 ? '#ffe9be' : '#ffcea6');
  }
  for (let i = 0; i < 72; i++) rect(rng() * w, 55 + rng() * 80, Math.round(5 + rng() * 45), 2, '#976aae55');
  for (let layer = 0; layer < 3; layer++) {
    const color = ['#593978','#3b285d','#211834'][layer];
    let d = 0;
    for (let x = 0; x < w; x += 2) {
      d = d * .94 + (rng() - .5) * 7;
      const y = 123 + layer * 26 + 13 * Math.sin(x / 32 + layer) + d;
      rect(x, y, 2, 216, color);
    }
  }
  // 멀리 보이는 탑과 성벽
  for (const [x, y, r] of [[.19, 98, 9],[.24, 76, 7],[.28, 107, 6],[.74, 112, 8],[.8, 96, 6]]) {
    const mid = Math.floor(x * w);
    rect(mid - r, y, r * 2, 72, '#241837');
    for (let i = 0; i <= r + 2; i++) rect(mid - i, y - (r + 2 - i) * 3, i * 2, 3, '#1a1531');
    for (let i = 0; i < 3; i++) rect(mid - 1, y + 4 + i * 11, 2, 4, '#ffa961');
  }
  for (let i = 0; i < 12; i++) {
    const width = Math.round(w * (.28 + i * .056));
    rect((w - width) / 2, 174 + i * 4, width, 4, '#151128');
    rect((w - width) / 2, 174 + i * 4, width, 1, '#50345e');
  }
  for (const right of [false, true]) {
    c.save();
    if (right) { c.translate(w, 0); c.scale(-1, 1); }
    const edge = Math.floor(w * .115);
    rect(0, 181, edge + 46, 35, '#0d0a19');
    rect(0, 180, edge + 46, 2, '#785074');
    for (let row = 0; row < 22; row++) {
      const end = edge + Math.floor(Math.max(0, 7 - row) ** 2 * w * .003);
      rect(0, row * 10, end, 10, '#0b0919');
      for (let x = end - 18; x > -18; x -= 18) {
        rect(x, row * 10, 17, 9, rng() < .5 ? '#201833' : '#19142b');
        rect(x, row * 10, 16, 1, '#36274a');
      }
      rect(end - 3, row * 10, 2, 9, '#55385b');
    }
    for (const y of [63, 72, 161, 170]) rect(edge - 22, y, 29, 7, '#392951');
    rect(edge - 3, 125, 16, 5, '#130e20');
    rect(edge + 8, 108, 5, 20, '#281124');
    const glow = c.createRadialGradient(edge + 10, 104, 0, edge + 10, 104, 36);
    glow.addColorStop(0, '#ff8537ba');
    glow.addColorStop(1, '#ff492000');
    rect(edge - 26, 68, 72, 72, glow);
    for (let i = -6; i <= 6; i++) {
      const flame = Math.round((1 - Math.abs(i / 7)) * 19 + rng() * 7);
      rect(edge + 10 + i, 111 - flame, 1, flame, '#ff6726');
      rect(edge + 10 + i, 111 - flame * .6, 1, Math.ceil(flame * .6), '#ffdf53');
    }
    rect(edge + 8, 103, 5, 8, '#fffcc7');
    rect(edge + 2, 111, 17, 4, '#432039');
    for (let i = 0; i < 15; i++) rect(edge + rng() * 22, 83 + rng() * 18, 1, 2, '#ffc35e');
    c.restore();
  }
}
