import {
  ArrowRight,
  ArrowUpRight,
  Image,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  SplitSquareHorizontal,
} from 'lucide-react';
import { appRoutes } from '../../lib/router';

interface HomePageProps {
  onNavigate: (path: string) => void;
}

const toolHighlights = [
  {
    id: 'image',
    icon: Image,
    title: '图像处理',
    summary: '批量转换 JPG / PNG / WebP，调整尺寸，并在导出前先看目标体积。',
    focus: '格式转换 / 尺寸 / 预估',
    tags: ['批量导入', '尺寸控制', '即时导出'],
  },
  {
    id: 'pdf',
    icon: SplitSquareHorizontal,
    title: 'PDF 转换',
    summary: '把 PDF 页面拆成图片，也可以拼成长图，适合截图导出和内容整理。',
    focus: '逐页导出 / 长图 / 清晰度',
    tags: ['多页输出', '长图拼接', '本地渲染'],
  },
  {
    id: 'password',
    icon: KeyRound,
    title: '密码比对',
    summary: '双库对比、重复项合并和同密码复用审计放在同一个工作区里处理。',
    focus: 'CSV 对比 / 合并 / 审计',
    tags: ['双库对比', '重复清理', '复用审计'],
  },
];

const workflowNotes = [
  {
    title: '选定工作区',
    detail: '首页只负责导航和定位，不堆放说明性段落。',
  },
  {
    title: '导入文件并调参数',
    detail: '每个工具页都保持左侧控制、右侧结果的固定节奏。',
  },
  {
    title: '看结果再导出',
    detail: '体积预估、分页结果和风险分组都直接在当前页完成。',
  },
];

const heroStats = [
  { label: 'Run', value: 'Browser' },
  { label: '工具区', value: '3' },
  { label: 'Upload', value: '0' },
];

const stageRows = [
  { label: 'image lab', value: '格式转换 · 尺寸控制 · 输出预估' },
  { label: 'pdf raster', value: '逐页转图 · 长图拼接 · 清晰度调节' },
  { label: 'password audit', value: '双库对比 · 重复清理 · 复用审计' },
];

export function HomePage({ onNavigate }: HomePageProps) {
  return (
    <div className="home-page">
      <section className="home-hero animate-rise">
        <div className="home-hero-copy">
          <p className="page-eyebrow">Browser Utility Suite</p>
          <h1 className="hero-title">本地工具，一页分流，直接开始处理。</h1>
          <p className="hero-summary">
            选择图像、PDF 或密码工作区。上传、调整、预览、导出，全部留在当前浏览器，不需要切站，也不需要上传。
          </p>

          <div className="hero-actions">
            <button className="primary-action" onClick={() => onNavigate('/image')}>
              进入图像处理
              <ArrowRight size={16} />
            </button>
            <button className="secondary-action" onClick={() => onNavigate('/pdf')}>
              打开 PDF 工具
            </button>
          </div>

          <div className="hero-stats">
            {heroStats.map((item) => (
              <div key={item.label} className="hero-stat">
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>
        </div>

        <div className="hero-stage" aria-hidden="true">
          <div className="stage-panel stage-panel-main">
            <div className="stage-panel-head">
              <span className="stage-badge">
                <Sparkles size={14} />
                live index
              </span>
              <span className="stage-caption">choose a workspace</span>
            </div>

            <div className="stage-flow">
              {stageRows.map((item, index) => (
                <div key={item.label} className={`stage-row ${index === 0 ? 'highlight' : ''}`}>
                  <span>{item.label}</span>
                  <strong>{item.value}</strong>
                </div>
              ))}
            </div>
          </div>

          <div className="stage-panel stage-panel-side">
            <div className="stage-mini-block">
              <Lock size={16} />
              <div>
                <strong>Zero Upload</strong>
                <p>文件始终停留在当前浏览器</p>
              </div>
            </div>
            <div className="stage-mini-block">
              <ShieldCheck size={16} />
              <div>
                <strong>Static Deploy</strong>
                <p>保持纯前端，可直接静态部署</p>
              </div>
            </div>
            <div className="stage-mini-block">
              <Sparkles size={16} />
              <div>
                <strong>Direct Output</strong>
                <p>结果先看清，再决定是否导出</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-block animate-rise delayed-one">
        <div className="section-heading section-heading-split">
          <div>
            <p className="page-eyebrow">Workspace Index</p>
            <h2>三个工作区，按任务直接进入。</h2>
          </div>
          <p className="section-summary">入口页只做分流和定位，真正的参数面板、预览结果和导出动作都放在对应工作区里。</p>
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

                <div className="tool-band-copy">
                  <div className="tool-band-top">
                    <strong>{item.title}</strong>
                    <span>{item.focus}</span>
                  </div>
                  <p>{item.summary}</p>
                  <div className="tool-tag-row">
                    {item.tags.map((tag) => (
                      <span key={tag} className="tool-tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <span className="tool-band-arrow">
                  <ArrowUpRight size={18} />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="home-detail-grid animate-rise delayed-two">
        <article className="detail-panel">
          <p className="page-eyebrow">Flow</p>
          <h2>路径很短，反馈直接。</h2>
          <div className="detail-list">
            {workflowNotes.map((item) => (
              <div key={item.title} className="detail-item">
                <strong>{item.title}</strong>
                <p>{item.detail}</p>
              </div>
            ))}
          </div>
        </article>

        <article className="detail-panel detail-panel-contrast">
          <p className="page-eyebrow">Privacy</p>
          <h2>隐私边界明确，动作集中。</h2>
          <p className="detail-copy">
            页面文案只负责说明你正在做什么，不解释实现原理。真正的文件处理、差异分析和导出动作都在对应工作区里本地完成。
          </p>

          <div className="trust-row">
            <span>
              <Lock size={15} />
              无需上传
            </span>
            <span>
              <ShieldCheck size={15} />
              本地浏览器完成
            </span>
          </div>
        </article>
      </section>
    </div>
  );
}
