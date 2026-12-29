const assert = require('node:assert/strict');
const {categories,questions} = require('./questions.json');
assert.equal(categories.length, 15);
assert.equal(questions.length, 240);
assert.equal(new Set(questions.map(q => q.question.trim())).size, 240);
questions.forEach((q,i) => {
  assert.equal(q.id, i + 1);
  assert.equal(q.number, i + 1);
  assert.equal(q.category, 1 + Math.floor(i / 16));
  assert.ok(q.question.trim() && q.rule.trim());
  assert.equal(q.options.length, 4);
  assert.equal(new Set(q.options.map(o => o.text.trim())).size, 4);
  assert.deepEqual(q.options.map(o => o.id).sort(), ['a','b','c','d']);
  assert.equal(q.options.filter(o => o.id === q.correctId).length, 1);
  for (const o of q.options) assert.ok(o.text.trim() && o.explanation.trim());
});
console.log('OK: 15 × 16 = 240, 960 options');
