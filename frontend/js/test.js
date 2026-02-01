/**
 * Test screen: timer, questions, answers, navigation, reaction times.
 */

import { showScreen } from './app.js';
import { saveSession } from './storage.js';

const TOLERANCE = 0.01;

let timerInterval;
let endTime;
let currentQuestionIndex = 0;
let score = 0;
let containerEl;
let timerEl;
let scoreEl;
let questionNumEl;
let questionAreaEl;
let navPanelEl;
let skipBtn;
let nextBtn;
let prevBtn;
let answerAreaEl;
let questionStartTime;

/**
 * Initialize test screen and render questions.
 * @param {HTMLElement} container - Test screen container
 */
export function init(container) {
  containerEl = container;
  timerEl = container.querySelector('#timer');
  scoreEl = container.querySelector('#score');
  questionNumEl = container.querySelector('#question-num');
  questionAreaEl = container.querySelector('#question-area');
  navPanelEl = container.querySelector('#nav-panel');
  skipBtn = container.querySelector('#skip-btn');
  nextBtn = container.querySelector('#next-btn');
  prevBtn = container.querySelector('#prev-btn');
  answerAreaEl = container.querySelector('#answer-area');

  if (!containerEl) return;

  skipBtn?.addEventListener('click', handleSkip);
  nextBtn?.addEventListener('click', () => goToQuestion(currentQuestionIndex + 1));
  prevBtn?.addEventListener('click', () => goToQuestion(currentQuestionIndex - 1));
  container.querySelector('#end-test-btn')?.addEventListener('click', finishTest);
}

/**
 * Start the test: reset state, start timer, render first question.
 */
export function startTest() {
  const data = window.__mentalMath;
  if (!data?.questions?.length) return;

  score = 0;
  currentQuestionIndex = 0;
  endTime = Date.now() + data.config.total_time_seconds * 1000;

  // Initialize state for each question
  data.questions.forEach((q, i) => {
    if (data.questionStates[i] === undefined) {
      data.questionStates[i] = 'unanswered';
    }
  });

  startTimer();
  renderNavPanel();
  goToQuestion(0);
}

function startTimer() {
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = setInterval(updateTimer, 100);
}

function updateTimer() {
  const data = window.__mentalMath;
  if (!data) return;

  const remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  timerEl.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
  timerEl.classList.toggle('low-time', remaining <= 30 && remaining > 0);
  timerEl.classList.toggle('expired', remaining === 0);

  if (remaining === 0) {
    clearInterval(timerInterval);
    finishTest();
  }
}

function renderNavPanel() {
  const data = window.__mentalMath;
  if (!data || !navPanelEl) return;

  navPanelEl.innerHTML = '';
  data.questions.forEach((_, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'nav-btn';
    btn.textContent = i + 1;
    btn.dataset.index = String(i);
    btn.addEventListener('click', () => goToQuestion(i));
    navPanelEl.appendChild(btn);
  });
}

function updateNavPanelStates() {
  const data = window.__mentalMath;
  if (!data || !navPanelEl) return;

  const buttons = navPanelEl.querySelectorAll('.nav-btn');
  buttons.forEach((btn, i) => {
    const state = data.questionStates[i] || 'unanswered';
    btn.className = 'nav-btn ' + state + (i === currentQuestionIndex ? ' current' : '');
  });
}

function goToQuestion(index) {
  const data = window.__mentalMath;
  if (!data || index < 0 || index >= data.questions.length) return;

  // Record reaction time for previous question if we're leaving it (was skipped this view)
  if (questionStartTime != null && data.questionStates[currentQuestionIndex] === 'skipped') {
    data.reactionTimes[currentQuestionIndex] = Date.now() - questionStartTime;
  }
  questionStartTime = null;

  currentQuestionIndex = index;
  const q = data.questions[index];
  questionStartTime = Date.now();

  questionNumEl.textContent = `Question ${index + 1} / ${data.questions.length}`;
  scoreEl.textContent = `Score: ${score}`;
  questionAreaEl.textContent = q.expression;

  // Render answer UI
  answerAreaEl.innerHTML = '';
  if (q.options && q.options.length) {
    const wrap = document.createElement('div');
    wrap.className = 'options-grid';
    q.options.forEach(opt => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-btn';
      btn.textContent = formatAnswer(opt);
      btn.addEventListener('click', () => submitAnswer(index, opt));
      wrap.appendChild(btn);
    });
    answerAreaEl.appendChild(wrap);
  } else {
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'answer-input';
    input.placeholder = 'Enter your answer';
    input.autocomplete = 'off';
    const submit = document.createElement('button');
    submit.type = 'button';
    submit.className = 'submit-answer-btn';
    submit.textContent = 'Submit';
        submit.addEventListener('click', () => {
      const val = parseFloat(String(input.value).replace(/,/g, ''));
      if (!isNaN(val)) submitAnswer(index, val);
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const val = parseFloat(String(input.value).replace(/,/g, ''));
        if (!isNaN(val)) submitAnswer(index, val);
      }
    });
    answerAreaEl.appendChild(input);
    answerAreaEl.appendChild(submit);
  }

  updateNavPanelStates();
  prevBtn.disabled = index === 0;
  nextBtn.disabled = index === data.questions.length - 1;
}

function formatAnswer(n) {
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)));
}

function submitAnswer(index, userAnswer) {
  const data = window.__mentalMath;
  if (!data) return;

  const q = data.questions[index];
  const correct = Math.abs(userAnswer - q.correct_answer) < TOLERANCE;

  if (correct) {
    score += 1;
  } else {
    score -= 1;
  }

  data.answers[index] = { userAnswer, correct };
  data.questionStates[index] = 'answered';
  data.reactionTimes[index] = Date.now() - questionStartTime;
  questionStartTime = null;

  scoreEl.textContent = `Score: ${score}`;
  updateNavPanelStates();

  // Auto-advance to next or finish
  const next = index + 1;
  if (next < data.questions.length) {
    goToQuestion(next);
  } else {
    finishTest();
  }
}

function handleSkip() {
  const data = window.__mentalMath;
  if (!data) return;

  data.questionStates[currentQuestionIndex] = 'skipped';
  if (questionStartTime != null) {
    data.reactionTimes[currentQuestionIndex] = Date.now() - questionStartTime;
  }
  questionStartTime = null;
  updateNavPanelStates();

  const next = currentQuestionIndex + 1;
  if (next < data.questions.length) {
    goToQuestion(next);
  } else {
    finishTest();
  }
}

function finishTest() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }

  const data = window.__mentalMath;
  if (!data) return;

  // Record reaction times for any remaining
  if (questionStartTime != null) {
    data.reactionTimes[currentQuestionIndex] = Date.now() - questionStartTime;
  }

  const questions = data.questions;
  let correct = 0;
  let incorrect = 0;
  let skipped = 0;
  const questionResults = [];

  for (let i = 0; i < questions.length; i++) {
    const ans = data.answers[i];
    if (ans) {
      if (ans.correct) correct++;
      else incorrect++;
      questionResults.push({
        operation: questions[i].operation,
        correct: ans.correct,
        reactionTimeMs: data.reactionTimes[i]
      });
    } else {
      skipped++;
      questionResults.push({
        operation: questions[i].operation,
        correct: false,
        reactionTimeMs: data.reactionTimes[i]
      });
    }
  }

  const answered = correct + incorrect;
  const accuracy = answered > 0 ? (correct / answered) * 100 : 0;
  const answeredTimes = questionResults
    .filter(r => r.reactionTimeMs != null)
    .map(r => r.reactionTimeMs);
  const avgResponseTimeMs = answeredTimes.length
    ? answeredTimes.reduce((a, b) => a + b, 0) / answeredTimes.length
    : 0;

  data.results = {
    score,
    accuracy,
    avgResponseTimeMs,
    correct,
    incorrect,
    skipped,
    questions: questionResults
  };

  saveSession({
    score,
    accuracy,
    avgResponseTimeMs,
    correct,
    incorrect,
    skipped,
    questions: questionResults
  });

  showScreen('end');
}
