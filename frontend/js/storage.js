/**
 * localStorage utilities for session and aggregate statistics.
 */

const STORAGE_KEY = 'mentalMathStats';

const DEFAULT_STATS = {
  sessions: [],
  aggregate: {
    bestScore: null,
    avgAccuracy: null,
    totalSessions: 0,
    byOperation: {}
  }
};

/**
 * Get stored stats from localStorage.
 * @returns {Object} Stats object with sessions and aggregate.
 */
export function getStats() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return JSON.parse(JSON.stringify(DEFAULT_STATS));
    const data = JSON.parse(raw);
    return {
      sessions: data.sessions || [],
      aggregate: data.aggregate || DEFAULT_STATS.aggregate
    };
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_STATS));
  }
}

/**
 * Save a session and update aggregate stats.
 * @param {Object} sessionData - Session result.
 * @param {number} sessionData.score - Final score
 * @param {number} sessionData.accuracy - Accuracy percentage (0-100)
 * @param {number} sessionData.avgResponseTimeMs - Average response time in ms
 * @param {number} sessionData.correct - Number correct
 * @param {number} sessionData.incorrect - Number incorrect
 * @param {number} sessionData.skipped - Number skipped (unanswered at end)
 * @param {Array} sessionData.questions - Per-question data: { operation, correct, reactionTimeMs }
 */
export function saveSession(sessionData) {
  const stats = getStats();
  stats.sessions.push({
    ...sessionData,
    timestamp: Date.now()
  });

  // Update aggregate
  const agg = stats.aggregate;
  agg.totalSessions = stats.sessions.length;

  const scores = stats.sessions.map(s => s.score).filter(n => n != null);
  agg.bestScore = scores.length ? Math.max(...scores) : null;

  const accuracies = stats.sessions.map(s => s.accuracy).filter(n => n != null);
  agg.avgAccuracy = accuracies.length
    ? accuracies.reduce((a, b) => a + b, 0) / accuracies.length
    : null;

  // By operation
  const byOp = agg.byOperation;
  for (const s of stats.sessions) {
    if (!s.questions) continue;
    for (const q of s.questions) {
      const op = q.operation || 'unknown';
      if (!byOp[op]) {
        byOp[op] = { correct: 0, total: 0, totalTimeMs: 0 };
      }
      byOp[op].total += 1;
      if (q.correct) byOp[op].correct += 1;
      if (q.reactionTimeMs != null) byOp[op].totalTimeMs += q.reactionTimeMs;
    }
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch (e) {
    console.error('Failed to save session:', e);
  }
}
