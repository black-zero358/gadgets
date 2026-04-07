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
    summary: '图像转换、PDF 导出和密码分析的本地工作台。',
    detail: '从首页选定工作区后直接导入文件，所有数据都留在当前浏览器。',
    eyebrow: 'Local Toolbox',
  },
  {
    id: 'image',
    path: '/image',
    shortLabel: '图像处理',
    title: '图像处理',
    summary: '批量转换格式、控制尺寸，并在导出前查看输出体积估算。',
    detail: '适合压缩素材、统一规格，以及快速导出 WebP / PNG / JPG。',
    eyebrow: 'Image Lab',
  },
  {
    id: 'pdf',
    path: '/pdf',
    shortLabel: 'PDF 转换',
    title: 'PDF 转换',
    summary: '把 PDF 页面转成图片，保留逐页导出、长图拼接和清晰度控制。',
    detail: '适合文档截图、内容拆页，以及本地整理可下载的图像结果。',
    eyebrow: 'PDF Raster',
  },
  {
    id: 'password',
    path: '/password',
    shortLabel: '密码比对',
    title: '密码比对',
    summary: '对比两份密码库、整理重复条目，并定位同密码复用。',
    detail: '支持 Chrome 与 Bitwarden CSV，本地完成分析、筛选和导出。',
    eyebrow: 'Password Audit',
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
