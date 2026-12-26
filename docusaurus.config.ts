import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {themes as prismThemes} from 'prism-react-renderer';
import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

// React 18 may insert NUL padding at UTF-8 chunk boundaries in streamed HTML.
async function normalizeHtml(directory: string): Promise<void> {
  for (const entry of await readdir(directory, {withFileTypes: true})) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await normalizeHtml(path);
    else if (entry.name.endsWith('.html')) {
      const html = await readFile(path, 'utf8');
      if (html.includes('\0')) await writeFile(path, html.replaceAll('\0', ''));
    }
  }
}

const siteUrl = process.env.SITE_URL || 'http://localhost:3000';
if (process.env.npm_lifecycle_event === 'deploy' && !process.env.SITE_URL) {
  throw new Error('Set SITE_URL to your public origin before deployment.');
}
const config: Config = {
  title: '从零到 AI Architect',
  tagline: 'AI 架构师交互式学习站',
  favicon: 'img/favicon.ico',

  // Disable future.v4 to avoid running into SWC native binding block on Windows Host Application Control
  future: {},

  url: siteUrl,
  baseUrl: process.env.BASE_URL || '/',

  onBrokenLinks: 'throw',

  i18n: {
    defaultLocale: 'zh-Hans',
    locales: ['zh-Hans'],
  },

  markdown: {
    mermaid: true,
    hooks: {
      onBrokenMarkdownLinks: 'throw',
    },
  },

  themes: ['@docusaurus/theme-mermaid'],

  plugins: [
    () => ({
      name: 'normalize-static-html',
      postBuild: ({outDir}) => normalizeHtml(outDir),
    }),
    [
      require.resolve('@easyops-cn/docusaurus-search-local'),
      {
        hashed: true,
        language: ['zh', 'en'],
        docsRouteBasePath: '/',
        indexBlog: false,
        highlightSearchTermsOnTargetPage: true,
      },
    ],
  ],

  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: './sidebars.ts',
          routeBasePath: '/',
          editUrl: undefined,
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    colorMode: {
      defaultMode: 'dark',
      respectPrefersColorScheme: true,
    },
    navbar: {
      title: '从零到 AI Architect',
      logo: {
        alt: 'AI Architect Logo',
        src: 'img/logo.svg',
      },
      items: [
        {
          type: 'docSidebar',
          sidebarId: 'tutorialSidebar',
          position: 'left',
          label: '课程目录',
        },
        {to: '/dashboard', label: '仪表盘', position: 'left'},
        {to: '/roadmap', label: '路线', position: 'left'},
        {to: '/progress', label: '进度', position: 'right'},
        {to: '/achievements', label: '成就', position: 'right'},
        {to: '/profile', label: '我的', position: 'right'},
      ],
    },
    footer: {
      style: 'dark',
      copyright: `Copyright © ${new Date().getFullYear()} 从零到 AI Architect. Built with Docusaurus.`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
