(function () {
  'use strict';
  const SESSION_KEY = 'endocrine-course-session-v1';
  const PROGRESS_KEY = 'endocrine-course-progress-v1';

  function read(key, fallback) {
    try { return JSON.parse(sessionStorage.getItem(key)) || fallback; }
    catch { return fallback; }
  }

  function session() { return read(SESSION_KEY, null); }
  function progress() { return read(PROGRESS_KEY, { attempts: {}, pages: {}, submissions: {} }); }
  function saveProgress(value) { sessionStorage.setItem(PROGRESS_KEY, JSON.stringify(value)); }
  function apiBase() {
    const value = window.COURSE_API_BASE || '';
    if (!/^https:\/\//.test(value)) throw new Error('雲端成績接收服務尚未設定，請聯絡老師。');
    return value.replace(/\/$/, '');
  }

  async function request(path, data) {
    const response = await fetch(apiBase() + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    let result;
    try { result = await response.json(); } catch { throw new Error('雲端沒有回傳確認，請稍後重試。'); }
    if (!response.ok || result.ok !== true) throw new Error(result.error || '成績尚未送達雲端，請稍後重試。');
    return result;
  }

  function start(identity) {
    const classCode = String(identity.classCode || '').trim();
    const seat = Number(identity.seat);
    const name = String(identity.name || '').trim();
    if (!/^\d{2,4}$/.test(classCode) || !Number.isInteger(seat) || seat < 1 || seat > 50 || name.length < 2 || name.length > 30) {
      throw new Error('請填入 2～4 位數的班級、1～50 的座號及姓名。');
    }
    const value = { sessionId: crypto.randomUUID(), classCode, seat, name };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(value));
    saveProgress({ attempts: {}, pages: {}, submissions: {} });
    return value;
  }

  function requireSession() {
    const value = session();
    if (!value) {
      location.replace('./index.html');
      return null;
    }
    return value;
  }

  function submissionId(key) {
    const value = progress();
    if (!value.submissions[key]) {
      value.submissions[key] = crypto.randomUUID();
      saveProgress(value);
    }
    return value.submissions[key];
  }

  function recordAttempt(page, questionId, outcome) {
    if (outcome !== 'correct' && outcome !== 'incorrect') return null;
    const value = progress();
    const key = `${page}:${questionId}`;
    if (value.attempts[key]?.points) return value.attempts[key];
    const attempts = (value.attempts[key]?.attempts || 0) + 1;
    const points = outcome === 'correct' ? Math.max(1, 4 - attempts) : null;
    value.attempts[key] = { attempts, points };
    saveProgress(value);
    return value.attempts[key];
  }

  function pageResult(page, count) {
    const value = progress();
    const details = Array.from({ length: count }, (_, i) => {
      const id = `q${i + 1}`;
      return { id, ...(value.attempts[`${page}:${id}`] || { attempts: 0, points: null }) };
    });
    return { details, score: details.reduce((sum, row) => sum + (row.points || 0), 0), max: count * 3,
      complete: details.every(row => row.points !== null) };
  }

  async function submit(kind, payload, key = kind) {
    const value = requireSession();
    if (!value) return null;
    const result = await request('/api/submit', { kind, recordId: submissionId(key), ...value, payload });
    return result;
  }

  async function saveLessonPage(page, count) {
    const value = progress();
    const result = pageResult(page, count);
    if (!result.complete) throw new Error('仍有題目的得分未記錄，請重新檢查作答結果。');
    if (!value.pages[page]) {
      await submit('lesson', { page, ...result }, `lesson:${page}`);
      const latest = progress();
      latest.pages[page] = { score: result.score, max: result.max };
      saveProgress(latest);
    }
    return result;
  }

  async function summary() {
    const value = requireSession();
    if (!value) return null;
    return request('/api/summary', { sessionId: value.sessionId, classCode: value.classCode, seat: value.seat, name: value.name });
  }

  window.CourseSession = { start, session, requireSession,
    progress, recordAttempt, pageResult, submit, saveLessonPage, summary, apiBase };
})();





