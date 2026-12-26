// src/data/course.ts — 课程结构（真实标题，来自仓库 docs/ 与 sidebars.ts）
import lessons from './lessons.json';
export const LESSONS = lessons;
export interface Month { n: number; zh: string; en: string; topics: string; dir: string; lessons: number; hours: string; phase: 0 | 1 | 2; }

const months: Omit<Month, "lessons">[] = [
  { n: 0, zh: '开启学习之旅', en: 'Getting Started', topics: '学习方法 · 路线 · 环境', dir: '00-start', hours: '6h', phase: 0 },
  { n: 1, zh: '编程系统基石', en: 'Foundations', topics: '边界 · 幂等 · 并发 · 请求链路 · p99', dir: '01-foundations', hours: '28h', phase: 0 },
  { n: 2, zh: '系统设计之桥', en: 'System Design', topics: '接口契约 · C4 · 演进式架构', dir: '02-system-design-bridge', hours: '26h', phase: 0 },
  { n: 3, zh: '数据、缓存与队列', en: 'Data · Cache · Queue', topics: '读写分离 · 缓存失效 · MQ 削峰', dir: '03-data-cache-queue', hours: '27h', phase: 1 },
  { n: 4, zh: '设计模式与 LLD', en: 'Patterns & LLD', topics: 'DDD · 设计模式 · 业务重构', dir: '04-design-patterns-lld', hours: '25h', phase: 1 },
  { n: 5, zh: '核心组件', en: 'Core Components', topics: '负载均衡 · 网关 · 限流 · 熔断 · 复制 · 分片 · 共识', dir: '05-core-components', hours: '30h', phase: 1 },
  { n: 6, zh: '云原生与企业级架构', en: 'Cloud Native', topics: 'Service Mesh · 微服务 · 容器编排', dir: '06-cloud-enterprise-industrial', hours: '28h', phase: 1 },
  { n: 7, zh: 'LLM 系统', en: 'LLM Systems', topics: 'Tokenizer · KV Cache · 显存 · 量化', dir: '07-llm-systems', hours: '30h', phase: 2 },
  { n: 8, zh: 'RAG 检索增强', en: 'RAG', topics: '向量库 · Hybrid Search · GraphRAG', dir: '08-rag', hours: '26h', phase: 2 },
  { n: 9, zh: 'Agent 智能体架构', en: 'Agents', topics: 'ReAct · Function Calling · 记忆规划', dir: '09-agent-architectures', hours: '27h', phase: 2 },
  { n: 10, zh: 'Multi-Agent 协议', en: 'Multi-Agent', topics: '多智能体协同 · Supervisor 编排', dir: '10-multi-agent-protocols', hours: '24h', phase: 2 },
  { n: 11, zh: '生产级 AI 平台', en: 'Production AI', topics: 'Guardrails · 评估系统 · 成本工程', dir: '11-production-ai-platform', hours: '29h', phase: 2 },
  { n: 12, zh: '毕业设计 Capstone', en: 'Capstone', topics: '端到端生产级 AI 架构 + ADR', dir: '12-capstone', hours: '40h', phase: 2 },
];

export const PHASES = ['工程地基 Engineering Foundations', '分布式核心 Distributed Core', 'AI 架构 AI Architecture'];

export const MONTHS = months.map(m => ({
  ...m,
  overview: m.n ? '/' + m.dir.slice(3) + '/overview' : '/',
  lessons: LESSONS.filter(l => l.month === m.n).length,
}));

export function nextIncomplete(completed: Record<string, number>) {
  return LESSONS.find(l => !completed[l.id]);
}
