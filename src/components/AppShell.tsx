import type { PropsWithChildren } from 'react';
import { ArrowRight, CloudUpload, LockKeyhole, Sparkles } from 'lucide-react';
import { appRoutes, type AppRoute } from '../lib/router';

interface AppShellProps extends PropsWithChildren {
  currentRoute: AppRoute;
  onNavigate: (path: string) => void;
}

export function AppShell({ currentRoute, onNavigate, children }: AppShellProps) {
  return (
    <div className="app-shell">
      <div className="page-backdrop">
        <div className="backdrop-orb orb-one" />
        <div className="backdrop-orb orb-two" />
        <div className="backdrop-orb orb-three" />
      </div>

      <header className="site-header">
        <button className="brand-lockup" onClick={() => onNavigate('/')}>
          <span className="brand-mark">
            <Sparkles size={18} />
          </span>
          <span>
            <strong>工具箱</strong>
            <small>本地处理 · 轻量高效</small>
          </span>
        </button>

        <nav className="primary-nav" aria-label="主导航">
          {appRoutes.map((route) => (
            <button
              key={route.id}
              className={`nav-link ${currentRoute.id === route.id ? 'active' : ''}`}
              onClick={() => onNavigate(route.path)}
            >
              {route.shortLabel}
            </button>
          ))}
        </nav>

        <div className="header-kicker">
          <span>
            <CloudUpload size={14} />
            Cloudflare Pages
          </span>
          <span>
            <LockKeyhole size={14} />
            Zero Upload
          </span>
        </div>
      </header>

      <main className="page-main">
        <div className="page-inner">{children}</div>
      </main>

      <footer className="site-footer">
        <p>所有文件处理均在浏览器本地执行，站点可以直接构建并部署到 Cloudflare Pages。</p>
        <button className="footer-link" onClick={() => onNavigate(currentRoute.id === 'home' ? '/image' : '/')}>
          {currentRoute.id === 'home' ? '进入工具区' : '返回导航首页'}
          <ArrowRight size={14} />
        </button>
      </footer>
    </div>
  );
}
