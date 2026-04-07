import type { PropsWithChildren } from 'react';
import { ArrowRight, LockKeyhole, Sparkles, WandSparkles } from 'lucide-react';
import { appRoutes, type AppRoute } from '../lib/router';

interface AppShellProps extends PropsWithChildren {
  currentRoute: AppRoute;
  onNavigate: (path: string) => void;
}

export function AppShell({ currentRoute, onNavigate, children }: AppShellProps) {
  const isHome = currentRoute.id === 'home';
  const actionLabel = isHome ? '进入图像处理' : '返回首页';
  const actionTarget = currentRoute.id === 'home' ? '/image' : '/';

  return (
    <div className={`app-shell route-${currentRoute.id}`}>
      <div className="page-backdrop" aria-hidden="true">
        <div className="backdrop-grid" />
        <div className="backdrop-glow glow-one" />
        <div className="backdrop-glow glow-two" />
        <div className="backdrop-glow glow-three" />
        <div className="backdrop-beam beam-one" />
        <div className="backdrop-beam beam-two" />
      </div>

      <header className="site-header">
        <div className="brand-area">
          <button className="brand-lockup" onClick={() => onNavigate('/')}>
            <span className="brand-mark">
              <Sparkles size={18} />
            </span>
            <span className="brand-copy">
              <strong>工具箱</strong>
              <small>Image / PDF / Password</small>
            </span>
          </button>
          <p className="brand-summary">图像转换、PDF 导出与密码审计，全都留在当前浏览器。</p>
        </div>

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

        <div className="header-actions">
          <div className="header-kicker">
            <span>
              <LockKeyhole size={14} />
              本地处理
            </span>
            <span>
              <WandSparkles size={14} />
              静态前端
            </span>
          </div>
          <button className="header-shortcut" onClick={() => onNavigate(actionTarget)}>
            {actionLabel}
            <ArrowRight size={14} />
          </button>
        </div>
      </header>

      <main className="page-main">
        <div className="page-inner">{children}</div>
      </main>

      <footer className="site-footer">
        <p>所有处理都留在浏览器内，构建结果可直接作为静态站点部署。</p>
        <div className="footer-meta" aria-label="产品属性">
          <span>{currentRoute.eyebrow}</span>
          <span>{isHome ? '3 个工作区' : '本地工作台'}</span>
        </div>
      </footer>
    </div>
  );
}
