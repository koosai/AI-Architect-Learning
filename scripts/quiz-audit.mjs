// Read static QuizCard literals only. Never evaluate expressions from a tutorial.
const literal = /(['"`])(?:\\[\s\S]|(?!\1)[^\\])*\1/g;

function unquote(text) {
  return text.slice(1, -1).replace(/\\(['"`\\])/g, '$1');
}

function readQuestions(raw) {
  // Tokenize strings first: punctuation inside a question is not MDX syntax.
  const strings = [];
  const body = raw.replace(literal, token => {
    strings.push(unquote(token));
    return '@' + (strings.length - 1);
  });
  const field = (text, key) => strings[text.match(new RegExp('\\b' + key + '\\s*:\\s*@(\\d+)'))?.[1]];
  const questions = [];
  for (const item of body.matchAll(/\{([^{}]*)\}/g)) {
    const text = item[1];
    const list = text.match(/\boptions\s*:\s*\[([^\]]*)\]/)?.[1];
    const number = text.match(/\banswer\s*:\s*(-?\d+)\s*(?:,|$)/);
    questions.push({
      q: field(text, 'q'),
      explain: field(text, 'explain'),
      options: list?.split(',').map(s => s.trim()).filter(Boolean).map(s => /^@\d+$/.test(s) ? strings[s.slice(1)] : undefined),
      answer: number ? Number(number[1]) : field(text, 'answer'),
      offset: body.slice(0, item.index).split('\n').length - 1,
    });
  }
  return questions;
}

function answerIndex(options, answer) {
  if (typeof answer === 'number') return answer;
  if (typeof answer !== 'string') return -1;
  const text = answer.trim();
  const exact = options.findIndex(opt => opt.trim() === text);
  if (exact >= 0 || !/^[A-Za-z]$/.test(text)) return exact;
  const prefix = new RegExp('^' + text + '\\s*[.)、．]', 'i');
  return options.findIndex(opt => prefix.test(opt.trim()));
}

export function auditQuizzes(content, file, stats) {
  const errors = [];
  for (const match of content.matchAll(/<QuizCard\b[^>]*?\bquestions\s*=\s*\{\s*(\[[\s\S]*?\])\s*\}\s*\/>/g)) {
    const start = match.index + match[0].indexOf(match[1]);
    const line = content.slice(0, start).split('\n').length;
    const questions = readQuestions(match[1]);
    if (!questions.length) errors.push(`[QUIZ] ${file}:${line} — 未找到静态题目`);
    for (const {q, explain, options, answer, offset} of questions) {
      const location = `[QUIZ] ${file}:${line + offset}`;
      if (![q, explain].every(s => typeof s === 'string' && s.trim()))
        errors.push(`${location} — 缺少题干或解析`);
      if (!Array.isArray(options) || options.length < 2 || !options.every(s => typeof s === 'string')) {
        errors.push(`${location} — 至少需要两个文本选项`);
        continue;
      }
      const labels = options.map(s => s.replace(/^[A-D][.、．)]\s*/, '').trim());
      if (labels.includes('') || new Set(labels).size !== labels.length)
        errors.push(`${location} — 去除选项编号后存在空白或重复选项`);
      const index = answerIndex(options, answer);
      if (!Number.isInteger(index) || index < 0 || index >= options.length) {
        errors.push(`${location} — 正确答案无法对应到选项`);
        continue;
      }
      const sizes = labels.map(s => [...s].length);
      const row = stats.get(labels.length) ?? {total: 0, longest: 0, shortest: 0};
      row.total++;
      if (sizes[index] === Math.max(...sizes)) row.longest++;
      if (sizes[index] === Math.min(...sizes)) row.shortest++;
      stats.set(labels.length, row);
    }
  }
  return errors;
}
