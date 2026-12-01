export const visitKey = "customer-pilot-arcade-visit-v3";
export const firstLevel = () => ({
  index: 0,
  found: [],
  bonuses: [],
  revealed: {},
  order: null,
  hints: 3,
  completed: false,
});

export const newVisit = () => ({
  word: firstLevel(),
  nativeScore: 0,
  points: 0,
  rounds: 0,
  lastAward: null,
});

export function readVisit() {
  try {
    const raw = sessionStorage.getItem(visitKey);
    if (raw) return JSON.parse(raw);
    const previous = JSON.parse(sessionStorage.getItem("customer-pilot-arcade-visit-v2") ?? "null");
    if (previous) return { ...newVisit(), points: Number(previous.points) || 0 };
  } catch {
    // The arcade can still run in memory when storage is unavailable.
  }
  return newVisit();
}

export function finishRound(visit, { native, competitive, now = Date.now(), multiplayer = false }) {
  const nativeScore = visit.nativeScore + native;
  const points = Math.max(0, Math.min(100, Math.floor(competitive)));
  if (!points || multiplayer || visit.rounds >= 10 ||
      (visit.lastAward !== null && now - visit.lastAward < 20_000)) {
    return { ...visit, nativeScore };
  }
  return {
    ...visit,
    nativeScore,
    points: visit.points + points,
    rounds: visit.rounds + 1,
    lastAward: now,
  };
}

export function tableScores(visit) {
  return { word: visit.points, ...visit.otherPoints };
}

export function tableTotal(visit) {
  return Object.values(tableScores(visit)).reduce((sum, points) => sum + points, 0);
}

export function startNewVisit(visit) {
  return { ...newVisit(), points: visit.points, otherPoints: visit.otherPoints };
}

export function saveGame(visit, id, value, award, now = Date.now()) {
  const next = { ...visit, games: { ...visit.games, [id]: value } };
  const gate = visit.awards?.[id] ?? { rounds: 0, last: null };
  const previous = visit.games?.[id];
  const ended = previous?.over || previous?.complete || previous?.result ||
    previous?.win?.length || previous?.draw;
  const points = ended ? 0 : Math.max(0, Math.min(100, Math.floor(award || 0)));
  if (!points || gate.rounds >= 10 || (gate.last !== null && now - gate.last < 20_000)) return next;
  return {
    ...next,
    awards: { ...visit.awards, [id]: { rounds: gate.rounds + 1, last: now } },
    otherPoints: { ...visit.otherPoints, [id]: (visit.otherPoints?.[id] ?? 0) + points },
  };
}
