(function () {
  'use strict';
  if (!window.CourseSession?.requireSession()) return;
  let currentRoundKey = 'game:' + crypto.randomUUID();
  const originalStartGame = window.startGame;
  window.startGame = function () { currentRoundKey = 'game:' + crypto.randomUUID(); return originalStartGame(); };
  window.showUploadForm = async function () {
    const button = document.querySelector('.btn-upload');
    if (button?.disabled) return;
    if (button) { button.disabled = true; button.textContent = '正在儲存成績……'; }
    let status = document.getElementById('course-game-status');
    if (!status) {
      status = document.createElement('p'); status.id = 'course-game-status'; status.setAttribute('role','status');
      document.getElementById('overlay').append(status);
    }
    try {
      await CourseSession.submit('game',{score},currentRoundKey);
      status.textContent = '遊戲成績已送達雲端。';
      const link = document.createElement('a');
      link.href = './11.html'; link.textContent = '前往總結性評量 →';
      link.style.cssText = 'display:block;padding:15px 25px;background:#ffeb3b;color:#333;border-radius:10px;text-decoration:none;font-weight:bold;font-size:22px';
      status.after(link);
      if (button) button.style.display = 'none';
    } catch (error) {
      status.textContent = error.message;
      if (button) { button.disabled = false; button.textContent = '重新儲存成績'; }
    }
  };
})();

