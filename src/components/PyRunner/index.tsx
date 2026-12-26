import useBaseUrl from '@docusaurus/useBaseUrl';
import React, { useState, useEffect, useRef } from 'react';
import styles from './styles.module.css';

interface PyRunnerProps {
  code: string;
  rows?: number;
  expect?: string;
}

export default function PyRunner({ code: initialCode, rows = 12, expect }: PyRunnerProps): JSX.Element {
  const cleanCode = initialCode.replace(/^\r?\n/, '').trimEnd();
  const [code, setCode] = useState(cleanCode);
  const [output, setOutput] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'running' | 'completed' | 'error'>('idle');
  const workerUrl = useBaseUrl('/pyodide/runner.js');
  const active = useRef<Worker | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const verifyPassed = status === 'completed' && expect && output.toLowerCase().includes(expect.toLowerCase());
  const busy = status === 'loading' || status === 'running';

  function stop() {
    window.clearTimeout(timer.current);
    active.current?.terminate();
    active.current = null;
  }
  useEffect(() => stop, []);

  function resetCode() {
    stop();
    setCode(cleanCode);
    setOutput('');
    setStatus('idle');
  }

  function fail(message: string) {
    stop();
    setStatus('error');
    setOutput(message);
  }

  function runCode() {
    stop();
    setStatus('loading');
    setOutput('正在加载 Python…');
    try {
      const worker = new Worker(workerUrl);
      active.current = worker;
      timer.current = window.setTimeout(() => fail('加载超时，请检查网络后重试。'), 60000);
      worker.onerror = e => {
        if (worker === active.current) fail(e.message || '无法启动 Python 运行环境');
      };
      worker.onmessage = ({data}) => {
        if (worker !== active.current) return;
        if (data.status === 'running') {
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => fail('运行超过 30 秒，已停止。'), 30000);
          setStatus('running');
          setOutput('运行中…');
        } else if (data.status === 'completed') {
          stop();
          setStatus('completed');
          setOutput(data.output || '代码运行成功，无输出。');
        } else {
          fail(data.output || '运行失败');
        }
      };
      worker.postMessage(code);
    } catch (error) { fail(String(error)); }
  }

  const areaRows = Math.max(rows, code.split('\n').length);
  const lineNumbers = Array.from({ length: areaRows }, (_, i) => i + 1);
  return (
    <div className={styles.runnerContainer}>
      <div className={styles.editorHeader}>
        <div className={styles.editorTitle}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="5 3 19 12 5 21 5 3"></polygon>
          </svg>
          交互式 Python 实验环境
        </div>
        <div className={styles.buttonGroup}>
          {status === 'loading' && (
            <div className={styles.loadingSpinner}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="animate-spin" style={{ animation: 'spin 1s linear infinite' }}>
                <circle cx="12" cy="12" r="10" strokeDasharray="30" strokeDashoffset="10"></circle>
              </svg>
              正在加载
            </div>
          )}
          <button
            className={`${styles.actionBtn} ${styles.runBtn}`}
            onClick={busy ? () => fail('已手动停止。') : runCode}
          >
            {busy ? '停止运行' : '运行代码'}
          </button>
          <button className={`${styles.actionBtn} ${styles.resetBtn}`} onClick={resetCode}>
            重置
          </button>
        </div>
      </div>

      <div className={styles.editorArea}>
        <div className={styles.lineNumberCol}>
          {lineNumbers.map((n) => (
            <div key={n}>{n}</div>
          ))}
        </div>
        <textarea
          className={styles.textarea}
          value={code}
          readOnly={busy}
          onChange={(e) => { setCode(e.target.value); setStatus('idle'); setOutput(''); }}
          rows={areaRows}
          spellCheck={false}
        />
      </div>

      <div className={styles.console}>
        <div className={styles.consoleHeader}>
          <span>运行输出 Console</span>
          {status === 'completed' && <span style={{ color: 'var(--brand-green)' }}>● 执行结束</span>}
          {status === 'error' && <span style={{ color: 'var(--brand-red)' }}>● 执行中止</span>}
        </div>
        <div className={styles.consoleOutput}>{output || '点击“运行代码”查看输出结果...'}</div>

        {status === 'completed' && expect && !verifyPassed &&
          <p role="alert">未达到目标，输出中应包含「{expect}」。</p>}
        {verifyPassed && expect && (
          <div className={styles.successBanner}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            <span>输出匹配目标： <strong>{expect}</strong></span>
          </div>
        )}
      </div>
    </div>
  );
}
