const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const data = require('../data.json');
const katex = require('../vendor/katex/katex.min.js');

const expected = {
  'chem-1-5': {chapters:[1,2,3,4,5], letters:'BACABDCCCADABCACBCDA'},
  'chem-6-8': {chapters:[6,7,8], letters:'DBDCDBCBBDCCAABBACAC'}
};
assert.equal(new Set(data.questions.map(q=>q.id)).size, data.questions.length);
assert.deepEqual(data.reviews.filter(r=>r.course==='CHEM 107'&&r.id!=='chem-final').map(r=>r.id), Object.keys(expected));
assert(!data.questions.some(q=>q.review==='chem-9'));

for (const [id, {chapters, letters}] of Object.entries(expected)) {
  const questions = data.questions.filter(q=>q.review===id).sort((a,b)=>a.sourceQuestion-b.sourceQuestion);
  assert.equal(questions.length,20);
  assert.equal(new Set(questions.map(q=>q.title)).size,20);
  assert.deepEqual([...new Set(questions.map(q=>q.section))].sort(),chapters.map(n=>'CHEM '+n));
  questions.forEach((q,i)=>{
    assert.equal(q.sourceQuestion, i+1, q.id);
    assert.equal(q.choices.length,4,q.id);
    const answer=letters.charCodeAt(i)-65;
    assert.deepEqual(q.correctChoices,[answer],q.id);
    assert.equal(q.answer.blocks[0],letters[i]+'. '+q.choices[answer],q.id);
    assert.equal(q.answer.blocks.length,['CHEM-E1-11','CHEM-E2-01'].includes(q.id)?2:1,q.id);
    for(const choice of q.choices){
      for(const match of choice.matchAll(/\\\((.*?)\\\)/g))katex.renderToString(match[1],{throwOnError:true,strict:'ignore'});
    }
    if(q.figure) {
      assert(q.figureAlt,q.id);
      const image=fs.readFileSync(path.resolve(__dirname,'..',q.figure));
      assert.equal(image.subarray(1,4).toString(),'PNG',q.id);
    }
  });
  assert.deepEqual(data.guides.filter(g=>g.review===id).map(g=>g.section),chapters.map(n=>'CHEM '+n));
}
const chapter7 = data.guides.find(g=>g.section==='CHEM 7');
const table = chapter7.sections.flatMap(s=>s.body).find(b=>b.table).table;
assert.equal(table.rows.length,13);
assert(table.rows.every(row=>row.length===table.headers.length));
console.log('PASS: 40 keyed exam questions, chapter tags, figure assets, 8 guides and the Chapter 7 table.');
