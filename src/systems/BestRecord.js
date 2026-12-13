const KEY = 'infinite-dungeon:best';

export function readBest() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    if (Number.isFinite(data?.floor) && Number.isFinite(data?.kills)) return { floor: data.floor, kills: data.kills };
  } catch {}
  return null;
}

// 새 기록이면 저장하고 true를 돌려준다
export function updateBest(floor, kills) {
  const best = readBest();
  if (best && (floor < best.floor || (floor === best.floor && kills <= best.kills))) return false;
  try {
    localStorage.setItem(KEY, JSON.stringify({ floor, kills }));
  } catch {}
  return true;
}
