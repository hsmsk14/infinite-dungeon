import { Game } from './core/Game.js';
import { readRun } from './systems/RunSave.js';
import { drawTitle } from './ui/Title.js';

const canvas = document.getElementById('game');
const menu = document.getElementById('menu');
const game = new Game(canvas);
window.game = game;

const saved = readRun();
let mode;
const buttons = document.querySelectorAll('[data-mode]');
function select(value) {
  mode = value;
  for (const b of buttons) b.setAttribute('aria-pressed', b.dataset.mode === mode);
  document.querySelector('#hint').textContent = mode === 'mobile' ? '가로 화면 · 가상 조이스틱과 터치 버튼' : 'WASD 이동  ·  Space 공격  ·  Shift 대시';
}
for (const b of buttons) b.onclick = () => select(b.dataset.mode);
select(matchMedia('(pointer: coarse)').matches ? 'mobile' : 'pc');
drawTitle();
window.addEventListener('resize', drawTitle);

function begin(data) {
  if (game.state !== 'menu') return;
  window.removeEventListener('resize', drawTitle);
  game.setMode(mode);
  game.start(data);
  menu.remove();
  canvas.focus();
  if (mode === 'mobile' && document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
  }
}

document.querySelector('#new').onclick = () => {
  if (!saved || confirm('저장된 탐험을 지우고 새 게임을 시작할까요?')) begin(null);
};
if (saved) {
  const resume = document.querySelector('#continue');
  resume.hidden = false;
  resume.textContent = `이어하기   ·   ${saved.floor}층   LV ${saved.player.level}`;
  resume.onclick = () => begin(saved);
}
