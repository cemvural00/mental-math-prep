/**
 * Configuration screen: form handling and API call to generate questions.
 */

import { showScreen } from './app.js';

/** @type {HTMLFormElement} */
let formEl;

/** @type {HTMLButtonElement} */
let submitBtn;

/**
 * Initialize config screen and attach event listeners.
 * @param {HTMLElement} container - Config screen container
 */
export function init(container) {
  formEl = container.querySelector('#config-form');
  submitBtn = container.querySelector('#start-btn');
  if (!formEl || !submitBtn) return;

  formEl.addEventListener('submit', handleSubmit);
}

async function handleSubmit(e) {
  e.preventDefault();
  if (!formEl) return;

  const operations = Array.from(formEl.querySelectorAll('input[name="operations"]:checked'))
    .map(el => el.value);
  if (operations.length === 0) {
    alert('Please select at least one operation type.');
    return;
  }

  const includeDecimals = formEl.querySelector('#decimals').checked;
  const includePercentages = formEl.querySelector('#percentages').checked;
  const format = formEl.querySelector('input[name="format"]:checked')?.value || 'multiple_choice';
  const numQuestions = parseInt(formEl.querySelector('#num-questions').value, 10) || 20;
  const timeValue = parseInt(formEl.querySelector('#time-value').value, 10) || 5;
  const timeUnit = formEl.querySelector('#time-unit').value;
  const totalTimeSeconds = timeUnit === 'minutes' ? timeValue * 60 : timeValue;

  submitBtn.disabled = true;
  submitBtn.textContent = 'Generating...';

  try {
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        operations,
        include_decimals: includeDecimals,
        include_percentages: includePercentages,
        format,
        num_questions: numQuestions,
        total_time_seconds: totalTimeSeconds
      })
    });
    if (!res.ok) throw new Error('Failed to generate questions');
    const questions = await res.json();
    window.__mentalMath = {
      questions,
      config: {
        operations,
        include_decimals: includeDecimals,
        include_percentages: includePercentages,
        format,
        num_questions: numQuestions,
        total_time_seconds: totalTimeSeconds
      },
      answers: {},
      reactionTimes: {},
      questionStates: {} // 'answered' | 'skipped' | 'unanswered'
    };
    showScreen('test');
  } catch (err) {
    console.error(err);
    alert('Failed to generate questions. Please try again.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Start Test';
  }
}
