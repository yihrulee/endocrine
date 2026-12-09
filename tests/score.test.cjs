const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(__dirname + '/../course-session.js','utf8');
function create() {
  const map = new Map();
  const sandbox = {
    window:{COURSE_API_BASE:'https://example.test'},
    sessionStorage:{getItem:key=>map.get(key)||null,setItem:(key,value)=>map.set(key,value)},
    crypto:{randomUUID:(()=>{let n=0;return ()=>'00000000-0000-4000-8000-'+String(++n).padStart(12,'0')})()},
    location:{replace:()=>{throw Error('unexpected redirect')}},
    fetch:async()=>new Response('{"ok":true}',{status:200}),
    Response,JSON,Number,String,Error,Promise
  };
  vm.runInNewContext(source,sandbox);
  sandbox.window.CourseSession.start({classCode:'701',seat:12,name:'測試學生'});
  return sandbox.window.CourseSession;
}
test('第一次 3 分、第二次 2 分、第三次以後 1 分',()=>{
  for (const [misses,expected] of [[0,3],[1,2],[2,1],[5,1]]) {
    const api=create();
    for(let i=0;i<misses;i++) api.recordAttempt(1,'q1','incorrect');
    const row=api.recordAttempt(1,'q1','correct');
    assert.equal(row.points,expected);
    assert.equal(row.attempts,misses+1);
  }
});
test('答對後才可完成頁面，雲端提交編號會保留',async()=>{
  const api=create();
  api.recordAttempt(1,'q1','correct');
  api.recordAttempt(1,'q2','incorrect');
  assert.equal(api.pageResult(1,2).complete,false);
  api.recordAttempt(1,'q2','correct');
  await api.saveLessonPage(1,2);
  assert.equal(api.progress().pages[1].score,5);
  assert.ok(api.progress().submissions['lesson:1']);
});
