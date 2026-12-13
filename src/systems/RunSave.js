import { MAP_COLS, MAP_ROWS, MAP_W, MAP_H } from '../core/Constants.js';
import { colors, newHero, slots } from './Progression.js';

const KEY = 'infinite-dungeon:run:1';
const validPoint = p => Number.isFinite(p.x) && Number.isFinite(p.y) && p.x > 0 && p.x < MAP_W && p.y > 0 && p.y < MAP_H;
function validItem(item) {
  return Object.hasOwn(slots, item.slot) && typeof item.name === 'string' && colors[item.grade] &&
    Number.isSafeInteger(item.price) && item.price > 0 && Object.values(item.stats).every(Number.isFinite);
}

export function readRun() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    if (!data) return null;
    const p = data.player;
    if (!Number.isSafeInteger(data.seed) || !Number.isSafeInteger(data.floor) || data.floor < 1 ||
        !validPoint(p) || p.hp <= 0 || ![p.level, p.xp, p.points, p.gold, p.hp, p.mp, data.kills].every(Number.isFinite) ||
        p.level < 1 || !Array.isArray(p.ranks) || p.ranks.length !== 3 || !p.ranks.every(Number.isInteger) ||
        !Array.isArray(p.bag) || !Array.isArray(data.stock) || ![...p.bag, ...Object.values(p.gear), ...data.stock].every(validItem) ||
        !Array.isArray(data.done) || !Array.isArray(data.enemies) || !data.enemies.every(m => validPoint(m) && Number.isFinite(m.hp)) ||
        !Array.isArray(data.timers) || data.timers.length !== 3 || !data.timers.every(Number.isFinite) ||
        !Array.isArray(data.seen) || data.seen.length !== MAP_COLS * MAP_ROWS) return null;
    // 플레이어 메서드나 장비 외 속성은 저장 데이터로 덮어쓰지 않는다.
    if (!['left', 'right', 'up', 'down'].includes(p.dir) || !Number.isFinite(data.dash) ||
        p.ranks.some(rank => rank < 1 || rank > 8) || p.bag.length > 36 ||
        !data.enemies.every(m => [m.id, m.turn, m.attackCd].every(Number.isFinite)) ||
        !Object.entries(p.gear).every(([slot, item]) => slot === item.slot)) return null;
    const player = { x: p.x, y: p.y, dir: p.dir, hp: p.hp, mp: p.mp };
    for (const key of Object.keys(newHero())) player[key] = p[key];
    return { ...data, player };
  } catch { return null; }
}

export function saveRun(game) {
  try {
    const p = game.player;
    if (p.hp <= 0) {
      localStorage.removeItem(KEY);
      return true;
    }
    const player = { x: p.x, y: p.y, dir: p.dir, hp: p.hp, mp: p.mp };
    for (const key of Object.keys(newHero())) player[key] = p[key];
    const enemies = game.monsters.list.filter(m => m.hp > 0).map(({ id, x, y, hp, attackCd, turn }) =>
      ({ id, x, y, hp, attackCd, turn }));
    localStorage.setItem(KEY, JSON.stringify({
      seed: game.seed, floor: game.floor, player, enemies, seen: Array.from(game.minimap.explored),
      kills: game.combat.kills, timers: game.combat.timers, dash: game.dash.cd, done: game.done, stock: game.stock,
    }));
    return true;
  } catch { return false; }
}
