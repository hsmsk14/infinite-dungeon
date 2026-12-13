import { TILE, TILE_TYPE, MONSTER, DUNGEON_SEED } from '../core/Constants.js';
import { getTile } from '../world/DungeonMap.js';
import { Monster } from '../entities/Monster.js';
import { moveWithCollision } from './CollisionSystem.js';

// 몬스터 배치용 시드 난수 (mulberry32). 같은 시드면 같은 배치.
function createRng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 몬스터 목록을 관리한다: 생성/배치, 갱신, 겹침 방지, 사망 처리
export class MonsterSystem {
  constructor(map) {
    this.map = map;
    this.list = [];
    this.nextId = 1;
    this.spawnAll();
  }

  get aliveCount() {
    let n = 0;
    for (const m of this.list) if (m.state !== 'dying') n++;
    return n;
  }

  // 시작 방을 제외한 모든 방에 몬스터를 배치한다
  spawnAll() {
    const map = this.map;
    const rng = createRng((DUNGEON_SEED ^ map.seed) >>> 0);
    const floor = map.floor;
    const others = map.rooms.slice(1); // 첫 방(시작 방)은 비워 둔다
    const pool = others.length > 0 ? others : map.rooms;
    for (const room of pool) {
      if (room.kind === 'exit' && floor % 5 === 0) {
        const site = map.sites.find(s => s.kind === 'exit');
        const id = floor % 10 === 0 ? 'oracle' : 'guardian';
        this.list.push(new Monster(this.nextId++, id, site.x, site.y, floor));
        continue;
      }
      if (room.kind === 'shop' || room.kind === 'rest') continue;
      let count = 1 + Math.floor(rng() * 2); // 1~2마리
      if (room.w * room.h >= 90) count++; // 큰 방은 한 마리 더
      for (let k = 0; k < count; k++) {
        for (let attempt = 0; attempt < 30; attempt++) {
          const c = room.x + 1 + Math.floor(rng() * Math.max(1, room.w - 2));
          const r = room.y + 1 + Math.floor(rng() * Math.max(1, room.h - 2));
          if (getTile(map, c, r) !== TILE_TYPE.FLOOR) continue;
          const x = c * TILE + TILE / 2;
          const y = r * TILE + TILE / 2 + 5;
          if (Math.hypot(x - map.spawn.x, y - map.spawn.y) < MONSTER.minSpawnDist) continue;
          if (this.list.some((m) => Math.hypot(m.x - x, m.y - y) < 40)) continue;
          const roll = rng();
          const typeId = roll < .39 ? 'slime' : roll < .75 ? 'goblin' : 'shade';
          const elite = (k === 0 && room.kind === 'treasure') || (floor > 1 && rng() < .12);
          this.list.push(new Monster(this.nextId++, typeId, x, y, floor, elite));
          break;
        }
      }
    }
  }

  // w = { player, map, flow, onHitPlayer }
  update(dt, w) {
    const list = this.list;
    for (const m of list) m.update(dt, w);

    // 몬스터끼리 한 곳에 뭉치지 않게 살짝 밀어낸다
    const minD = MONSTER.separation;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a.state === 'dying') continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (b.state === 'dying') continue;
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        if (d >= minD) continue;
        if (d < 0.01) {
          dx = 1;
          dy = 0;
          d = 1;
        }
        const push = (minD - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        moveWithCollision(a, -nx * push, -ny * push, this.map);
        moveWithCollision(b, nx * push, ny * push, this.map);
      }
    }

    // 사망 연출이 끝난 몬스터는 목록에서 제거 (사라짐)
    this.list = list.filter((m) => !(m.state === 'dying' && m.deathTime >= MONSTER.deathTime));
  }
}
