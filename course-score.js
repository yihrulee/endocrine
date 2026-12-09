(function () {
  'use strict';
  const page = Number(location.pathname.match(/\/(\d+)\.html$/)?.[1]);
  if (!Number.isInteger(page) || page < 1 || page > 9) return;
  if (!window.CourseSession?.requireSession()) return;
  const checks = [...document.querySelectorAll('button')].filter(button => button.textContent.trim() === '檢查答案');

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
      if (/正確|答對|太棒|恭喜|全部完成|完全正確/.test(text)) return 'correct';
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
  style.textContent = '.course-score-badge{margin:10px 0;padding:8px 12px;border-radius:8px;background:#e4f7ec;color:#126146;font:700 15px/1.5 "Microsoft JhengHei",sans-serif}';
  document.head.append(style);
})();
