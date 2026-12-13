import { skills } from '../systems/CombatSystem.js';
import { colors, grades, labels, slots, loot, equip, requiredXp, rollItem } from '../systems/Progression.js';
import { sites } from './Sites.js';
import { sound } from '../systems/Audio.js';

const names = { bag: '가방', skills: '스킬', pause: '탐험 기록' };
const keys = { KeyI: 'bag', KeyB: 'bag', KeyU: 'skills', Escape: 'pause', KeyE: 'use' };

export class Panels {
  constructor(game) {
    this.game = game;
    this.controls = document.querySelector('#controls');
    this.dialog = document.querySelector('#panel');
    this.content = this.dialog.querySelector('section');
    this.dialog.querySelector('button').onclick = () => this.close();
    this.dialog.oncancel = e => { e.preventDefault(); this.close(); };
    this.use = document.querySelector('#use');
    this.use.onclick = () => this.show('use');
    this.tools = [...this.controls.querySelectorAll('[data-panel]')];
    for (const button of this.tools) button.onclick = () => this.show(button.dataset.panel);
    this.tools[2].setAttribute('aria-label', '일시정지');
    this.casts = skills.map((skill, i) => {
      const button = document.createElement('button');
      button.style.setProperty('--accent', skill.color);
      button.onpointerdown = e => { e.preventDefault(); this.cast(i); };
      button.onclick = e => { if (e.detail === 0) this.cast(i); };
      document.querySelector('#casts').append(button);
      return button;
    });
    window.addEventListener('keydown', e => {
      if (game.state !== 'playing' || this.open || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      if (keys[e.code]) {
        e.preventDefault();
        this.show(keys[e.code]);
      } else if (/^Digit[123]$/.test(e.code)) this.cast(Number(e.code.at(-1)) - 1);
    });
  }

  get open() { return this.dialog.open; }

  resize(w, h) {
    this.controls.style.width = w + 'px';
    this.controls.style.height = h + 'px';
  }

  cast(i) {
    if (!this.open && this.game.state === 'playing') {
      this.game.canvas.focus({ preventScroll: true });
      this.game.pendingSkill = i;
    }
  }

  sync() {
    const g = this.game;
    const mobile = g.touch.enabled;
    if (this.controls.hidden !== (g.state !== 'playing')) this.controls.hidden = g.state !== 'playing';
    this.controls.classList.toggle('mobile', mobile);
    const set = (button, text) => { if (button.textContent !== text) button.textContent = text; };
    set(this.tools[0], mobile ? '가방' : '가방 I');
    set(this.tools[1], (mobile ? '스킬' : '스킬 U') + (g.player.points ? ' +' : ''));
    const site = g.nearby;
    if (this.use.hidden === !!site) this.use.hidden = !site;
    if (site) set(this.use, sites[site.kind][0] + (mobile ? ' 사용' : ' [E]'));
    this.casts.forEach((button, i) => {
      const cd = Math.ceil(g.combat.timers[i]);
      const skill = skills[i];
      button.classList.toggle('dim', cd > 0 || g.player.mp < skill.cost);
      set(button, (mobile ? '' : `${i+1} `) + skill.name + '\n' + (cd ? `${cd}s` : `${skill.cost} MP`));
    });
  }

  close() {
    const g = this.game;
    this.dialog.close();
    g.input.clear();
    g.input.suspended = false;
    g.canvas.focus();
    g.save();
  }

  row(text, color) {
    const row = document.createElement('div');
    const span = document.createElement('span');
    span.textContent = text;
    if (color) span.style.color = color;
    row.append(span);
    this.content.append(row);
    return row;
  }

  action(row, text, fn, disabled = false) {
    const b = document.createElement('button');
    b.textContent = text;
    b.disabled = disabled;
    b.onclick = () => {
      fn();
      if (this.open) {
        this.game.save();
        this.show(this.kind);
      }
    };
    row.append(b);
  }

  item(item, compare = false) {
    const gear = this.game.player.gear[item.slot];
    const stats = [], diff = [];
    for (const [key, label] of Object.entries(labels)) {
      const value = item.stats[key] || 0;
      const change = value - (gear?.stats[key] || 0);
      if (value) stats.push(`${label} +${value}`);
      if (change) diff.push(`${label} ${change > 0 ? '+' : ''}${change}`);
    }
    const title = `${slots[item.slot]} · ${grades[item.grade]} ${item.name}`;
    const detail = compare ? `\n장착 시  ${diff.join('  ') || '변화 없음'}` : '';
    return this.row(`${title}\n${stats.join('  ')}${detail}`, colors[item.grade]);
  }

  show(kind) {
    const g = this.game, p = g.player;
    if (g.state !== 'playing') return;
    if (kind === 'use') kind = g.nearby?.kind;
    if (!kind) {
      g.canvas.focus({ preventScroll: true });
      return;
    }
    this.kind = kind;
    if (!this.open) {
      g.touch.reset();
      g.input.clear();
      g.input.suspended = true;
      g.pendingSkill = null;
      this.dialog.showModal();
      this.content.scrollTop = 0;
    }
    this.dialog.querySelector('strong').textContent = `${names[kind] || sites[kind][0]}  ·  ${g.floor}층   ${p.gold} G`;
    this.content.replaceChildren();
    if (kind === 'bag') {
      this.row(`LV ${p.level}   XP ${p.xp}/${requiredXp(p.level)}   공격 ${p.atk}   방어 ${p.def}   HP ${p.maxHp}   MP ${p.maxMp}`);
      this.row('장착 중');
      for (const [slot, title] of Object.entries(slots)) {
        if (p.gear[slot]) this.item(p.gear[slot]);
        else this.row(`${title} · 비어 있음`);
      }
      this.row(`보관함 ${p.bag.length}/36  ·  가득 차면 새 장비는 자동 판매`);
      for (const item of p.bag) {
        const row = this.item(item, true);
        this.action(row, '장착', () => equip(p, item));
        const price = Math.floor(item.price / 2);
        this.action(row, `판매 ${price} G`, () => {
          p.gold += price;
          p.bag.splice(p.bag.indexOf(item), 1);
        });
      }
    } else if (kind === 'skills') {
      this.row(`스킬 포인트  ${p.points}  ·  레벨업마다 1 획득`);
      skills.forEach((s, i) => {
        const rank = p.ranks[i];
        const row = this.row(`${i+1}. ${s.name}  Lv.${rank}   ${s.cost} MP  /  ${s.cd}초\n${s.text}`, s.color);
        this.action(row, rank >= 8 ? '최대' : '강화 +1', () => { p.points--; p.ranks[i]++; }, !p.points || rank >= 8);
      });
    } else if (kind === 'pause') {
      this.row(`LV ${p.level}  ·  누적 처치 ${g.combat.kills}  ·  사망 시 이번 탐험 종료`);
      this.row('방에 다가가 사용 버튼 또는 E를 누르세요. 5층마다 보스 처치 후 계단이 열립니다.');
      for (const [id, [name, color]] of Object.entries(sites)) this.row(`◆  ${name} ${g.done.includes(id) ? '· 완료' : ''}`, color);
      const row = this.row(g.saveFailed ? '저장 공간을 확인하세요' : '4초마다 자동 저장');
      this.action(row, '저장 후 타이틀', () => { if (g.save()) location.reload(); });
      const audio = this.row(sound.muted ? '효과음 꺼짐' : '효과음 켜짐');
      this.action(audio, sound.muted ? '소리 켜기' : '음소거', () => sound.setMuted(!sound.muted));
    } else if (kind === 'shop') {
      this.row('층마다 바뀌는 상품 · 장비 판매는 가방에서 가능합니다.');
      for (const item of g.stock) {
        this.action(this.item(item, true), `구매 ${item.price} G`, () => {
          p.gold -= item.price;
          g.stock.splice(g.stock.indexOf(item), 1);
          loot(g, item);
        }, p.gold < item.price || p.bag.length >= 36);
      }
      this.action(this.row('물약 · 즉시 HP 40 회복'), '구매 12 G', () => {
        p.hp = Math.min(p.hp + 40, p.maxHp);
        p.gold -= 12;
      }, p.hp === p.maxHp || p.gold < 12);
    } else if (kind === 'exit') {
      if (g.boss) this.row(`${g.boss.type.name} 처치 후 봉인이 풀립니다.`);
      else this.action(this.row('한 번 내려가면 돌아올 수 없습니다.'), `${g.floor + 1}층으로`, () => {
        g.enterFloor(g.floor + 1);
        this.close();
      });
    } else {
      const claim = fn => {
        fn();
        g.done.push(kind);
        this.close();
      };
      if (kind === 'treasure') this.action(this.row('빛나는 상자 · 고급 이상 장비 1개'), '열기', () => claim(() => loot(g, rollItem(g.floor, 1))));
      if (kind === 'rest') this.action(this.row('모닥불 · 체력과 마나 완전 회복'), '쉬기', () => claim(() => {
        p.hp = p.maxHp;
        p.mp = p.maxMp;
      }));
      if (kind === 'event') {
        const cost = Math.ceil(p.maxHp * .25);
        this.action(this.row(`피의 계약 · HP ${cost}을 바치고 희귀 이상 장비 획득`), '계약', () => claim(() => {
          p.hp -= cost;
          loot(g, rollItem(g.floor, 2));
        }), p.hp <= cost);
        this.action(this.row('제단의 주머니 · 30 골드 획득'), '챙기기', () => claim(() => { p.gold += 30; }));
      }
    }
  }
}
