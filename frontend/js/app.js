/**
 * App entry: screen routing and shared state.
 */

import { init as initConfig } from './config.js';
import { init as initTest, startTest } from './test.js';
import { init as initResults, show as showResults } from './results.js';

const screens = {
  config: null,
  test: null,
  end: null
};

/**
 * Show a screen by id and hide others.
 * @param {string} id - 'config' | 'test' | 'end'
 */
export function showScreen(id) {
  for (const [key, el] of Object.entries(screens)) {
    if (el) {
      el.classList.toggle('hidden', key !== id);
    }
  }
  if (id === 'test') {
    startTest();
  } else if (id === 'end') {
    showResults();
  }
}

function init() {
  screens.config = document.getElementById('config-screen');
  screens.test = document.getElementById('test-screen');
  screens.end = document.getElementById('end-screen');

  initConfig(screens.config);
  initTest(screens.test);
  initResults(screens.end);

  // Show config by default
  showScreen('config');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
