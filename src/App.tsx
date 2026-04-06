import { Suspense, lazy } from 'react';
import { AppShell } from './components/AppShell';
import { HomePage } from './features/home/HomePage';
import { useCurrentRoute } from './lib/router';

const ImageToolPage = lazy(() =>
  import('./features/image/ImageToolPage').then((module) => ({
    default: module.ImageToolPage,
  })),
);

const PdfToolPage = lazy(() =>
  import('./features/pdf/PdfToolPage').then((module) => ({
    default: module.PdfToolPage,
  })),
);

const PasswordToolPage = lazy(() =>
  import('./features/password/PasswordToolPage').then((module) => ({
    default: module.PasswordToolPage,
  })),
);

export default function App() {
  const { currentRoute, navigate } = useCurrentRoute();

  return (
    <AppShell currentRoute={currentRoute} onNavigate={navigate}>
      {currentRoute.id === 'home' ? null : (
        <section className="page-hero animate-rise">
          <p className="page-eyebrow">{currentRoute.eyebrow}</p>
          <div className="page-hero-copy">
            <div>
              <h1 className="page-title">{currentRoute.title}</h1>
              <p className="page-description">{currentRoute.summary}</p>
            </div>
            <p className="page-detail">{currentRoute.detail}</p>
          </div>
        </section>
      )}

      {currentRoute.id === 'home' ? (
        <HomePage onNavigate={navigate} />
      ) : (
        <Suspense
          fallback={
            <section className="panel result-panel animate-rise delayed-one">
              <div className="empty-state">
                <p>正在加载工具模块…</p>
              </div>
            </section>
          }
        >
          {currentRoute.id === 'image' && <ImageToolPage />}
          {currentRoute.id === 'pdf' && <PdfToolPage />}
          {currentRoute.id === 'password' && <PasswordToolPage />}
        </Suspense>
      )}
    </AppShell>
  );
}
