import { ArrowRight, Image, KeyRound, Lock, Sparkles, SplitSquareHorizontal } from 'lucide-react';
import { appRoutes } from '../../lib/router';

interface HomePageProps {
  onNavigate: (path: string) => void;
}

const toolHighlights = [
  {
    id: 'image',
    icon: Image,
    title: '图像处理',
    summary: '批量转换 JPG / PNG / WebP，调整尺寸并预估输出体积。',
  },
  {
    id: 'pdf',
    icon: SplitSquareHorizontal,
    title: 'PDF 转换',
    summary: '把 PDF 的每一页转为高清图片，也可以导出成长图。',
  },
  {
    id: 'password',
    icon: KeyRound,
    title: '密码比对',
    summary: '对比差异、识别重复、审计同密码复用，全程本地运行。',
  },
];

export function HomePage({ onNavigate }: HomePageProps) {
  return (
    <div className="home-page">
      <section className="hero-panel animate-rise">
        <div className="hero-copy">
          <p className="page-eyebrow">Local Utility Hub</p>
          <h1 className="hero-title">一个清爽、统一、纯前端的工具箱网站。</h1>
          <p className="hero-summary">
            将原本分散的 Cloudflare Pages 小工具合并成一个统一入口，让图像处理、PDF 转图片、密码比对都能在同一套体验里完成。
          </p>

          <div className="hero-actions">
            <button className="primary-action" onClick={() => onNavigate('/image')}>
              进入图像处理
              <ArrowRight size={16} />
            </button>
            <button className="secondary-action" onClick={() => onNavigate('/password')}>
              打开密码比对
            </button>
          </div>
        </div>

        <div className="hero-aside">
          <div className="hero-note">
            <Sparkles size={18} />
            <span>统一 UI 设计风格</span>
          </div>
          <div className="hero-note">
            <Lock size={18} />
            <span>浏览器本地处理，零上传</span>
          </div>
          <div className="hero-note">
            <SplitSquareHorizontal size={18} />
            <span>面向 Cloudflare Pages 静态部署</span>
          </div>
        </div>
      </section>

      <section className="section-block animate-rise delayed-one">
        <div className="section-heading">
          <p className="page-eyebrow">Tool Map</p>
          <h2>三个工作区，各自专注一个任务。</h2>
        </div>

        <div className="tool-bands">
          {toolHighlights.map((item) => {
            const route = appRoutes.find((routeItem) => routeItem.id === item.id);
            const Icon = item.icon;

            if (!route) {
              return null;
            }

            return (
              <button
                key={item.id}
                className="tool-band"
                onClick={() => onNavigate(route.path)}
              >
                <span className="tool-band-icon">
                  <Icon size={20} />
                </span>
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.summary}</p>
                </div>
                <ArrowRight size={16} />
              </button>
            );
          })}
        </div>
      </section>

      <section className="section-grid animate-rise delayed-two">
        <div className="section-card">
          <p className="page-eyebrow">Workflow</p>
          <h3>首页负责导航，工具页负责执行。</h3>
          <p>
            首页保持简洁，只承担总览、入口和隐私承诺。进入工具页后，界面切换成更高效的工作台布局，减少无关信息干扰。
          </p>
        </div>

        <div className="section-card">
          <p className="page-eyebrow">Deployment</p>
          <h3>静态构建即可部署到 Cloudflare Pages。</h3>
          <p>
            项目不依赖任何后端接口，文件处理、格式转换、CSV 分析和 PDF 渲染全部在浏览器侧完成，适合直接构建后发布。
          </p>
        </div>
      </section>
    </div>
  );
}
