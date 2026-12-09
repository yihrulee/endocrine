(function () {
  'use strict';
  const page = Number(location.pathname.match(/\/(\d+)\.html$/)?.[1]);
  if (!Number.isInteger(page) || page < 1 || page > 9) return;
  if (!window.CourseSession?.requireSession()) return;
  const checks = [...document.querySelectorAll('button')].filter(button => button.textContent.trim() === '檢查答案');
  const scorePanel = document.createElement('aside');
  scorePanel.className = 'course-score-panel';
  scorePanel.setAttribute('aria-label', '學習評量即時積分');
  scorePanel.setAttribute('aria-live', 'polite');
  scorePanel.innerHTML = '<span class="course-score-title">學習積分</span>' +
    '<span>本頁 <strong data-score="page">0</strong>／' + (checks.length * 3) + '</span>' +
    '<span>累計 <strong data-score="total">0</strong>／171</span>';
  document.body.append(scorePanel);

  function updateScore() {
    const progress = window.CourseSession.progress();
    const pageScore = window.CourseSession.pageResult(page, checks.length).score;
    const totalScore = Object.values(progress.attempts || {})
      .reduce((sum, attempt) => sum + (Number(attempt.points) || 0), 0);
    scorePanel.querySelector('[data-score="page"]').textContent = String(pageScore);
    scorePanel.querySelector('[data-score="total"]').textContent = String(totalScore);
  }
  updateScore();

  function findScope(button) {
    for (let node = button.parentElement; node && node !== document.body; node = node.parentElement) {
      const count = [...node.querySelectorAll('button')].filter(item => item.textContent.trim() === '檢查答案').length;
      if (count !== 1) continue;
      if (node.querySelector('.feedback, .feedback-msg, [id*="feedback"]')) return node;
    }
    return button.parentElement;
  }

  function outcome(scope) {
    if (scope.classList.contains('correct') || scope.dataset.correct === 'true') return 'correct';
    if (scope.classList.contains('incorrect')) return 'incorrect';
    const feedbacks = [...scope.querySelectorAll('.feedback, .feedback-msg, [id*="feedback"]')]
      .filter(node => getComputedStyle(node).display !== 'none' && node.textContent.trim());
    for (const node of feedbacks) {
      if (node.classList.contains('show-correct') || node.classList.contains('correct')) return 'correct';
      if (node.classList.contains('show-incorrect') || node.classList.contains('incorrect')) return 'incorrect';
      const text = node.textContent.trim();
      if (/不正確|錯誤|答錯|再試|再想|重做|尚未|部分/.test(text)) return 'incorrect';
      if (/正確|答對|全對|太棒|恭喜|全部完成|完全正確/.test(text)) return 'correct';
    }
    return null;
  }

  function badge(scope, result) {
    if (!result?.points) return;
    let node = scope.querySelector(':scope > .course-score-badge');
    if (!node) {
      node = document.createElement('div');
      node.className = 'course-score-badge';
      scope.append(node);
    }
    node.textContent = `第 ${result.attempts} 次答對，本題獲得 ${result.points} 分。`;
  }

  checks.forEach((button, index) => {
    const questionId = `q${index + 1}`;
    const scope = findScope(button);
    button.addEventListener('click', () => {
      if (button.disabled) return;
      setTimeout(() => {
        const result = window.CourseSession.recordAttempt(page, questionId, outcome(scope));
        if (result?.points) badge(scope, result);
        if (result) updateScore();
      }, 0);
    }, true);
  });

  document.addEventListener('click', async event => {
    const target = event.target.closest('a, button');
    if (!target || !/下一頁/.test(target.textContent)) return;
    if (target.classList.contains('disabled') || target.getAttribute('aria-disabled') === 'true' || target.disabled) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (target.dataset.saving === 'true') return;
    target.dataset.saving = 'true';
    const oldText = target.textContent;
    target.textContent = '正在儲存成績……';
    try {
      await window.CourseSession.saveLessonPage(page, checks.length);
      location.href = `./${page + 1}.html`;
    } catch (error) {
      target.textContent = oldText;
      target.dataset.saving = 'false';
      alert(error.message);
    }
  }, true);

  const style = document.createElement('style');
  style.textContent = `
    .course-score-badge{margin:10px 0;padding:8px 12px;border-radius:8px;background:#e4f7ec;color:#126146;font:700 15px/1.5 "Microsoft JhengHei",sans-serif}
    .course-score-panel{position:fixed;right:max(12px,env(safe-area-inset-right));bottom:max(12px,env(safe-area-inset-bottom));z-index:1000;display:grid;gap:3px;min-width:145px;padding:10px 14px;border-radius:14px;background:#123f4d;color:#fff;box-shadow:0 4px 18px #0003;font:600 15px/1.5 "Microsoft JhengHei",sans-serif;pointer-events:none}
    .course-score-panel .course-score-title{font-size:13px;color:#c5eef2}
    .course-score-panel strong{font-size:18px;color:#fff}
    @media(max-width:600px){.course-score-panel{right:8px;bottom:max(8px,env(safe-area-inset-bottom));min-width:124px;padding:8px 10px;font-size:13px}.course-score-panel strong{font-size:16px}}
  `;
  document.head.append(style);
})();
