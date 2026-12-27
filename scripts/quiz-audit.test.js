const {test} = require('node:test');
const assert = require('node:assert/strict');

const question = {q: "What's in {a,b}?", options: ['A. X', 'B. Y, Z'], explain: '列表 [X, Y]'};
const asCard = rows => '<QuizCard questions={' + JSON.stringify(rows).replace(/"(q|answer|explain|options)":/g, '$1:') + '} />';

test('matches indices, labels and option text without including unrelated arrays', async () => {
  const {auditQuizzes} = await import('./quiz-audit.mjs');
  const stats = new Map();
  const input = '<TradeoffExplorer options={[{name:"other"}]} />\n' +
    asCard([0, 'B', 'B. Y, Z'].map(answer => ({...question, answer})));
  assert.deepEqual(auditQuizzes(input, 'example', stats), []);
  assert.deepEqual(stats.get(2), {total: 3, longest: 2, shortest: 1});
});

test('flags invalid answers, duplicate rendered labels and empty fields', async () => {
  const {auditQuizzes} = await import('./quiz-audit.mjs');
  for (const invalid of [
    {answer: -1}, {answer: 2}, {answer: 'Z'}, {options: ['A. X', 'B. X']},
    {options: ['A. ', 'B. value']}, {explain: ' '}, {q: ''},
  ]) {
    const errors = auditQuizzes(asCard([{...question, answer: 0, ...invalid}]), 'example', new Map());
    assert.equal(errors.length, 1);
    assert.match(errors[0], /example:1/);
  }
});
