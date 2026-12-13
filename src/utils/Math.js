// 수학 보조 함수
export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// 방향 벡터를 길이 1로 맞춘다 (대각선 속도 보정용)
export function normalize(dx, dy) {
  const len = Math.hypot(dx, dy);
  if (len === 0) return { x: 0, y: 0 };
  return { x: dx / len, y: dy / len };
}

// 좌표 기반의 고정된 의사 난수 (0 이상 1 미만). 타일 무늬를 항상 같게 만든다.
export function hash2(x, y, seed = 0) {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}
