import { sound } from './Audio.js';

export const slots = { weapon: '무기', armor: '방어구', charm: '장신구' };
export const grades = ['일반', '고급', '희귀', '영웅', '전설'];
export const colors = ['#ebe4d3', '#80df86', '#78baff', '#d095ff', '#ffbe50'];
export const labels = { atk: '공격', def: '방어', maxHp: '체력', maxMp: '마나' };
const bases = [
  ['weapon', '달빛 장검', 'atk', 3], ['weapon', '화산 도끼', 'atk', 4],
  ['weapon', '별빛 지팡이', 'atk', 2], ['armor', '수호 갑옷', 'def', 2],
  ['armor', '순례자의 로브', 'maxHp', 18], ['charm', '심연의 반지', 'maxMp', 12],
  ['charm', '여명의 목걸이', 'maxHp', 12],
];

export function rollItem(floor, min = 0, rng = Math.random) {
  const [slot, name, main, base] = bases[Math.floor(rng() * bases.length)];
  const roll = rng();
  const grade = Math.max(min, roll < .02 ? 4 : roll < .09 ? 3 : roll < .26 ? 2 : roll < .56 ? 1 : 0);
  const power = 1 + grade * .38 + (floor - 1) * .13;
  const stats = { [main]: Math.round(base * power) };
  if (name === '별빛 지팡이') stats.maxMp = 10;
  const bonus = Object.keys(labels).filter(key => key !== main);
  const key = bonus[Math.floor(rng() * bonus.length)];
  stats[key] = (stats[key] || 0) + Math.ceil((key.startsWith('max') ? 5 : 1) * power * (.5 + rng()));
  return { slot, name, grade, stats, price: 18 + grade * 12 + floor * 3 };
}

export function newHero() {
  return { level: 1, xp: 0, gold: 25, points: 0, ranks: [1, 1, 1], bag: [], gear: {} };
}

export const requiredXp = level => 50 + 24 * level;

export function recalc(p) {
  const n = p.level - 1;
  p.atk = 13 + n * 2;
  p.def = Math.floor(n / 2);
  p.maxHp = 100 + 10 * n;
  p.maxMp = 50 + 4 * n;
  for (const item of Object.values(p.gear)) {
    for (const key of Object.keys(labels)) p[key] += item.stats[key] || 0;
  }
  p.hp = Math.min(p.hp, p.maxHp);
  p.mp = Math.min(p.mp, p.maxMp);
}

export function equip(p, item) {
  const index = p.bag.indexOf(item);
  if (index < 0) return;
  const old = p.gear[item.slot];
  p.bag.splice(index, 1);
  if (old) p.bag.push(old);
  p.gear[item.slot] = item;
  recalc(p);
}

export function loot(game, item) {
  const p = game.player;
  sound.play('item');
  if (p.bag.length >= 36) {
    const gold = Math.floor(item.price / 2);
    p.gold += gold;
    game.notify(`가방 가득 참 · ${item.name} 자동 판매 +${gold} G`);
    return;
  }
  p.bag.push(item);
  game.notify(`${grades[item.grade]} · ${item.name} 획득`, colors[item.grade]);
}

export function reward(game, m) {
  const p = game.player;
  const factor = m.boss ? 6 : m.elite ? 2 : 1;
  const xp = (15 + game.floor * 2) * factor;
  const gold = (5 + game.floor) * factor;
  p.xp += xp;
  p.gold += gold;
  game.combat.addText(m.x, m.y - 14, `+${xp} XP  +${gold} G`, '#ffda73');
  const before = p.level;
  while (p.xp >= requiredXp(p.level)) {
    p.xp -= requiredXp(p.level);
    p.level++;
    p.points++;
    recalc(p);
    p.hp = Math.min(p.maxHp, p.hp + 30);
    p.mp = p.maxMp;
    game.notify(`LEVEL UP  ◆  LV ${p.level}  ·  스킬 포인트 +1`, '#fff086');
  }
  if (p.level > before) sound.play('levelup');
  if (m.boss || m.elite || Math.random() < .22) loot(game, rollItem(game.floor, m.boss ? 3 : m.elite ? 1 : 0));
  if (m.boss) game.notify(`${m.type.name} 격파 · 출구 개방`);
}
