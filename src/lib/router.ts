import { useEffect, useEffectEvent, useState } from 'react';

export type RouteId = 'home' | 'image' | 'pdf' | 'password';

export interface AppRoute {
  id: RouteId;
  path: string;
  shortLabel: string;
  title: string;
  summary: string;
  detail: string;
  eyebrow: string;
}

export const appRoutes: AppRoute[] = [
  {
    id: 'home',
    path: '/',
    shortLabel: '首页',
    title: '工具箱',
    summary: '一个纯前端、本地处理、面向 Cloudflare Pages 的轻量工具站。',
    detail: '把图像转换、PDF 转图片和密码比对整合成统一体验。',
    eyebrow: 'Toolbox',
  },
  {
    id: 'image',
    path: '/image',
    shortLabel: '图像处理',
    title: '图像处理',
    summary: '批量转换格式、调整尺寸，并在导出前直接看到预测体积。',
    detail: 'JPG / PNG / WebP 本地转换，适合快速压缩、统一输出规格与批量导出。',
    eyebrow: 'Image Lab',
  },
  {
    id: 'pdf',
    path: '/pdf',
    shortLabel: 'PDF 转换',
    title: 'PDF 转换',
    summary: '保留 PDF2IMG 的核心能力，在浏览器本地把 PDF 转成可下载的图片。',
    detail: '支持多页批量导出、长图拼接、清晰度和宽度控制。',
    eyebrow: 'PDF Studio',
  },
  {
    id: 'password',
    path: '/password',
    shortLabel: '密码比对',
    title: '密码比对',
    summary: '整合双库对比、重复项合并与同密码复用审计。',
    detail: '支持 Chrome / Bitwarden CSV，本地完成差异分析与风险排查。',
    eyebrow: 'Vault Audit',
  },
];

function normalizePath(pathname: string): string {
  if (!pathname || pathname === '/') {
    return '/';
  }

  const trimmed = pathname.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
}

function getRouteForPath(pathname: string): AppRoute {
  const normalized = normalizePath(pathname);
  return appRoutes.find((route) => route.path === normalized) ?? appRoutes[0];
}

export function useCurrentRoute() {
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(() =>
    getRouteForPath(window.location.pathname),
  );

  const syncRoute = useEffectEvent(() => {
    setCurrentRoute(getRouteForPath(window.location.pathname));
  });

  useEffect(() => {
    syncRoute();

    const handlePopState = () => {
      syncRoute();
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  function navigate(path: string) {
    const normalized = normalizePath(path);
    if (normalized === normalizePath(window.location.pathname)) {
      return;
    }

    window.history.pushState({}, '', normalized);
    setCurrentRoute(getRouteForPath(normalized));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return { currentRoute, navigate };
}
