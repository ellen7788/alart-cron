export const BREAKS = {
  eye: {
    type: 'eye',
    label: '20-20-20',
    intervalMs: 20 * 60 * 1000,
    durationMs: 20 * 1000,
    distanceMeters: 6,
    priority: 1,
  },
  movement: {
    type: 'movement',
    label: '起立 / 散歩',
    intervalMs: 30 * 60 * 1000,
    durationMs: 150 * 1000,
    priority: 2,
  },
};

export function nextDueAt(startedAt, now, intervalMs) {
  const elapsed = Math.max(0, now - startedAt);
  const completedIntervals = Math.floor(elapsed / intervalMs) + 1;
  return startedAt + completedIntervals * intervalMs;
}

export function getUpcomingBreaks({ startedAt, now = Date.now(), count = 4 }) {
  const breaks = Object.values(BREAKS);
  const candidates = [];

  for (const item of breaks) {
    let dueAt = nextDueAt(startedAt, now, item.intervalMs);
    let occurrences = 0;

    while (occurrences < count) {
      candidates.push({ ...item, dueAt });
      dueAt += item.intervalMs;
      occurrences += 1;
    }
  }

  return candidates
    .sort((a, b) => a.dueAt - b.dueAt || a.priority - b.priority)
    .slice(0, count);
}

export function formatDuration(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export function createBreakMessage(type) {
  if (type === BREAKS.eye.type) {
    return {
      title: '20秒、6m先を見ましょう',
      body: '20-20-20ルールの時間です。画面から目を離して遠くを見てください。',
    };
  }

  return {
    title: '2分30秒、立って歩きましょう',
    body: '座りっぱなしを区切る時間です。立つ、伸びる、少し歩くのがおすすめです。',
  };
}
