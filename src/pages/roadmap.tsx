// src/pages/roadmap.tsx — 预备月与 12 个月学习路线时间轴
import React, { useState } from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import BrowserOnly from '@docusaurus/BrowserOnly';
import { MONTHS, PHASES, LESSONS, nextIncomplete } from '@site/src/data/course';
import { load } from '@site/src/components/progress/progressStore';
import s from './learning.module.css';

function Inner() {
  const [{completed}] = useState(load);
  const current = nextIncomplete(completed)?.month;
  let lastPhase = -1;

  return (
    <div className={s.wrap}>
      <h1 className={s.h1}>学习路线</h1>
      <p className={s.lead}>预备月 + 12 个学习月。{current ? <b>下一站 · Month {current} · {MONTHS[current].zh}</b> : '全部课程已完成。'}</p>
      <div className={s.timeline} style={{ marginTop: 22 }}>
        <div className={s.tlSpine} />
        {MONTHS.map((m) => {
          const done = LESSONS.filter(l => l.month === m.n && completed[l.id]).length;
          const state = m.n && done === m.lessons ? 'done' : m.n === current ? 'cur' : 'open';
          const showPhase = m.phase !== lastPhase; lastPhase = m.phase;
          return (
            <div key={m.n}>
              {showPhase && <div className={s.phaseHead}><span>{PHASES[m.phase]}</span><span /></div>}
              <div className={s.tlRow}>
                <div className={`${s.tlNode} ${state === 'cur' ? s.tlNodeCur : ''} ${state === 'done' ? s.tlNodeDone : ''}`}>
                  {state === 'done' ? '✓' : ('0' + m.n).slice(-2)}
                </div>
                <Link className={s.tlCard} to={m.overview}>
                  <div className={s.badgeRow}>
                    <span className={s.muted} style={{ fontFamily: 'var(--ifm-font-family-monospace)' }}>MONTH {('0' + m.n).slice(-2)}</span>
                    <span className={s.badgeAccent}>{state === 'done' ? '已完成' : done ? '进行中' : state === 'cur' ? '下一站' : '可学习'}</span>
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 620, letterSpacing: '-0.02em', margin: '3px 0 2px', color: 'var(--comp-text)' }}>
                    {m.zh} <span className={s.muted}>· {m.en}</span>
                  </div>
                  <div className={s.muted}>{m.topics}</div>
                  <div className={s.muted} style={{ marginTop: 8 }}>{m.n ? done + "/" + m.lessons + " 节课" : "预备月"} · 约 {m.hours}</div>
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function RoadmapPage() {
  return (<Layout title="学习路线" description="预备月与 12 个月学习路线"><BrowserOnly>{() => <Inner />}</BrowserOnly></Layout>);
}
