/**
 * End screen: final stats, accuracy, avg response time, correct/incorrect/skipped.
 */

import { showScreen } from './app.js';
import { getStats } from './storage.js';

let containerEl;
let statsSectionEl;

/**
 * Initialize results screen.
 * @param {HTMLElement} container - End screen container
 */
export function init(container) {
  containerEl = container;
  statsSectionEl = container.querySelector('#stats-display');

  container.querySelector('#new-test-btn')?.addEventListener('click', () => {
    showScreen('config');
  });

  container.querySelector('#view-stats-btn')?.addEventListener('click', () => {
    showStatsPanel();
  });
}

/**
 * Show end screen with session results.
 */
export function show() {
  const data = window.__mentalMath;
  const results = data?.results;
  if (!results) return;

  containerEl.querySelector('#final-score').textContent = results.score;
  containerEl.querySelector('#accuracy').textContent =
    results.accuracy.toFixed(1) + '%';
  const avgSec = (results.avgResponseTimeMs / 1000).toFixed(2);
  containerEl.querySelector('#avg-response-time').textContent = avgSec + ' s';
  containerEl.querySelector('#correct-count').textContent = results.correct;
  containerEl.querySelector('#incorrect-count').textContent = results.incorrect;
  containerEl.querySelector('#skipped-count').textContent = results.skipped;

  // Hide stats panel if visible
  if (statsSectionEl) {
    statsSectionEl.classList.add('hidden');
  }
}

function showStatsPanel() {
  const stats = getStats();
  if (!statsSectionEl) return;

  statsSectionEl.classList.remove('hidden');
  const agg = stats.aggregate;

  statsSectionEl.innerHTML = `
    <h3>Your Statistics</h3>
    <ul class="stats-list">
      <li>Total sessions: ${agg.totalSessions}</li>
      <li>Best score: ${agg.bestScore != null ? agg.bestScore : '—'}</li>
      <li>Average accuracy: ${agg.avgAccuracy != null ? agg.avgAccuracy.toFixed(1) + '%' : '—'}</li>
    </ul>
    ${Object.keys(agg.byOperation).length ? `
      <h4>By Operation</h4>
      <ul class="stats-by-op">
        ${Object.entries(agg.byOperation).map(([op, d]) => {
          const pct = d.total > 0 ? ((d.correct / d.total) * 100).toFixed(1) : '—';
          const avgMs = d.total > 0 ? (d.totalTimeMs / d.total / 1000).toFixed(2) : '—';
          return `<li>${op}: ${d.correct}/${d.total} correct (${pct}%), avg ${avgMs}s</li>`;
        }).join('')}
      </ul>
    ` : ''}
  `;
}
