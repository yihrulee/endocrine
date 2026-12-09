(async function () {
  'use strict';
  const student = CourseSession.requireSession();
  if (!student) return;
  const classInput = document.getElementById('classInput');
  const seatInput = document.getElementById('seatInput');
  const nameInput = document.getElementById('nameInput');
  for (const [input,value] of [[classInput,student.classCode],[seatInput,student.seat],[nameInput,student.name]]) {
    input.value = value; input.readOnly = true;
  }
  const submit = document.getElementById('submitBtn');
  const result = document.getElementById('resultBox');
  submit.removeEventListener('click', gradeQuiz);
  document.getElementById('resetBtn').addEventListener('click', () => {
    document.querySelectorAll('#skill-items input, #attitude-items input').forEach(input => {input.checked = false;});
  });
  submit.disabled = true;
  submit.textContent = '正在載入技能與態度題……';
  let items;
  try {
    const response = await fetch(CourseSession.apiBase() + '/api/items?phase=post');
    if (!response.ok) throw new Error('題目載入失敗。');
    items = await response.json();
    const skills = document.createElement('section');
    skills.innerHTML = '<h2>科學技能</h2><p>5 題資料判讀與證據推論，每題 5 分。</p><div id="skill-items"></div>';
    const attitudes = document.createElement('section');
    attitudes.innerHTML = '<h2>學習態度</h2><p>請依目前的真實想法作答，沒有標準答案。</p><div id="attitude-items"></div>';
    submit.before(skills,attitudes);
    AssessmentUI.renderChoices(items.skills,document.getElementById('skill-items'),'skill');
    AssessmentUI.renderAttitudes(items.attitudes,document.getElementById('attitude-items'));
    submit.disabled = false; submit.textContent = '送出後測並查看成績';
  } catch (error) {
    submit.textContent = error.message; return;
  }
  submit.addEventListener('click', async () => {
    let payload;
    try {
      const knowledge = [];
      for (let i=1;i<=20;i++) {
        const checked = document.querySelector('input[name="q'+i+'"]:checked');
        if (!checked) {
          document.querySelector('input[name="q'+i+'"]')?.closest('.question')?.scrollIntoView({behavior:'smooth'});
          throw new Error('請完成知識題第 '+i+' 題。');
        }
        knowledge.push('ABCD'.indexOf(checked.value));
      }
      payload = {knowledge,skills:AssessmentUI.readChoices('skill',5),attitudes:AssessmentUI.readChoices('attitude',5)};
    } catch (error) { alert(error.message); return; }
    submit.disabled = true; submit.textContent = '正在送達雲端……';
    try {
      const response = await CourseSession.submit('post',payload,'post');
      const summary = await CourseSession.summary();
      const learning = summary.learning?.score ?? '尚無紀錄';
      const game = summary.game ? summary.game.score+' 分' : '尚無紀錄';
      result.style.display = 'block';
      result.replaceChildren();
      const heading = document.createElement('h2'); heading.textContent = '學習成果';
      const rows = [
        '學習評量：'+learning+'／171 分（已完成 '+(summary.learning?.pages || 0)+'／9 頁）',
        '遊戲成績：'+game,
        '總結性評量：'+response.scores.knowledgeScore+'／100 分',
        '科學技能：'+response.scores.skillScore+'／25 分',
        '學習態度平均：'+response.scores.attitudeMean+'／5'
      ];
      result.append(heading);
      rows.forEach(text => { const p=document.createElement('p');p.textContent=text;result.append(p); });
      const note=document.createElement('p'); note.textContent='成績已送達雲端試算表。'; result.append(note);
      for (let i=1;i<=20;i++) {
        const node=document.getElementById('exp'+i);
        const selected=document.querySelector('input[name="q'+i+'"]:checked').value;
        node.className='explanation '+(selected===answerKey[i].ans?'correct':'wrong');
        node.textContent='正解：'+answerKey[i].ans+'。'+answerKey[i].exp;
        node.style.display='block';
      }
      result.scrollIntoView({behavior:'smooth'});
    } catch (error) {
      result.style.display='block'; result.textContent=error.message;
      submit.disabled=false; submit.textContent='重新送出後測';
    }
  });
})();
