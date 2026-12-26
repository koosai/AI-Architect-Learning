// src/theme/DocItem/Content/index.tsx
// Wrapper swizzle：在原课程正文上方注入 AI 助手工具条。不改动 Docusaurus 原渲染。
import { useDoc } from '@docusaurus/plugin-content-docs/client';
import Link from '@docusaurus/Link';
import { LESSONS, nextIncomplete } from '@site/src/data/course';
import { completeLesson, load, save } from '@site/src/components/progress/progressStore';
import React from 'react';
import Content from '@theme-original/DocItem/Content';
import type ContentType from '@theme/DocItem/Content';
import type { WrapperProps } from '@docusaurus/types';
import LessonToolbar from '@site/src/components/llm/LessonToolbar';

type Props = WrapperProps<typeof ContentType>;

function LessonCompletion({id}: {id: string}) {
  const [progress, setProgress] = React.useState<ReturnType<typeof load>>();
  const [error, setError] = React.useState(false);
  React.useEffect(() => setProgress(load()), []);
  if (!progress || !LESSONS.some(l => l.id === id)) return null;
  const done = !!progress.completed[id];
  const next = nextIncomplete(progress.completed);

  function finish() {
    const updated = completeLesson(load(), id);
    if (save(updated)) {
      setProgress(updated);
      setError(false);
    } else setError(true);
  }

  return <div className="margin-vert--lg">
    {done ? <><strong>✓ 本节已完成</strong> · <Link to={next?.slug ?? '/progress'}>
      {next ? '继续学习 · ' + next.zh : '查看学习成果'}
    </Link></> : <button className="button button--primary" onClick={finish}>标记本节完成 · +40 XP</button>}
    {error && <p role="alert">保存失败，请检查浏览器存储权限。</p>}
  </div>;
}

export default function ContentWrapper(props: Props): JSX.Element {
  const {metadata: {id}} = useDoc();
  return (
    <>
      <LessonToolbar />
      <Content key={id} {...props} />
      <LessonCompletion key={id} id={id} />
    </>
  );
}
