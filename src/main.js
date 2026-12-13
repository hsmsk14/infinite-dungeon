import { Game } from './core/Game.js';

const canvas = document.getElementById('game');
const menu = document.getElementById('menu');
const game = new Game(canvas);
window.game = game;

// 시작 화면에서 조작 모드를 고르면 게임을 시작한다
function begin(mode) {
  game.setMode(mode);
  menu.style.display = 'none';
  game.start();
  canvas.focus();
  if (mode === 'mobile' && document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().catch(() => {});
  }
}

document.getElementById('btn-mobile').addEventListener('click', () => begin('mobile'));
document.getElementById('btn-pc').addEventListener('click', () => begin('pc'));

// 터치 기기는 모바일 버튼을 눈에 띄게 한다
if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
  document.getElementById('btn-mobile').classList.add('recommend');
} else {
  document.getElementById('btn-pc').classList.add('recommend');
}
