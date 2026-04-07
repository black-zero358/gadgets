import { useEffect, useRef, useState } from 'react';
import { Download, FileImage, Layers3, LoaderCircle, Trash2 } from 'lucide-react';
import { FileDropzone } from '../../components/FileDropzone';
import { downloadBlob, downloadZip } from '../../lib/download';
import { formatBytes } from '../../lib/format';
import {
  getPdfOutputExtension,
  loadPdfFile,
  renderPdfPage,
  revokeRenderedPages,
  type PdfConversionSettings,
  type RenderedPdfPage,
} from './pdf-utils';

const DEFAULT_SETTINGS: PdfConversionSettings = {
  format: 'image/png',
  quality: 0.92,
  scale: 2,
};

export function PdfToolPage() {
  const [file, setFile] = useState<File | null>(null);
  const [documentProxy, setDocumentProxy] = useState<Awaited<ReturnType<typeof loadPdfFile>> | null>(null);
  const [pages, setPages] = useState<RenderedPdfPage[]>([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [maxWidthInput, setMaxWidthInput] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'processing' | 'done' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const pagesRef = useRef<RenderedPdfPage[]>([]);

  useEffect(() => {
    pagesRef.current = pages;
  }, [pages]);

  useEffect(() => {
    return () => {
      revokeRenderedPages(pagesRef.current);
    };
  }, []);

  function clearRenderedPages() {
    setPages((current) => {
      revokeRenderedPages(current);
      return [];
    });
  }

  async function handlePdfSelection(files: File[]) {
    const nextFile = files[0];
    if (!nextFile) {
      return;
    }

    clearRenderedPages();
    setFile(nextFile);
    setError('');
    setStatus('loading');
    setProgress(0);

    try {
      const nextDocument = await loadPdfFile(nextFile);
      setDocumentProxy(nextDocument);
      setStatus('idle');
    } catch (loadError) {
      setDocumentProxy(null);
      setStatus('error');
      setError(loadError instanceof Error ? loadError.message : 'PDF 解析失败');
    }
  }

  async function handleConvert() {
    if (!documentProxy || !file) {
      return;
    }

    clearRenderedPages();
    setStatus('processing');
    setProgress(0);
    setError('');

    try {
      const nextPages: RenderedPdfPage[] = [];

      for (let page = 1; page <= documentProxy.numPages; page += 1) {
        const rendered = await renderPdfPage(documentProxy, page, settings);
        nextPages.push(rendered);
        setPages((current) => [...current, rendered]);
        setProgress(Math.round((page / documentProxy.numPages) * 100));
      }

      setPages(nextPages);
      setStatus('done');
    } catch (conversionError) {
      setStatus('error');
      setError(conversionError instanceof Error ? conversionError.message : '转换失败');
    }
  }

  async function downloadPages() {
    if (!pages.length || !file) {
      return;
    }

    const extension = getPdfOutputExtension(settings.format);

    if (pages.length === 1) {
      downloadBlob(pages[0].blob, `${file.name.replace(/\.pdf$/i, '')}-page-1.${extension}`);
      return;
    }

    await downloadZip(
      pages.map((page) => ({
        name: `${file.name.replace(/\.pdf$/i, '')}-page-${page.page}.${extension}`,
        blob: page.blob,
      })),
      `${file.name.replace(/\.pdf$/i, '')}-images.zip`,
    );
  }

  async function downloadLongImage() {
    if (!pages.length || !file) {
      return;
    }

    const totalWidth = Math.max(...pages.map((page) => page.width));
    const totalHeight = pages.reduce((sum, page) => sum + page.height, 0);
    const canvas = document.createElement('canvas');
    canvas.width = totalWidth;
    canvas.height = totalHeight;

    const context = canvas.getContext('2d');
    if (!context) {
      setError('当前浏览器不支持长图拼接');
      return;
    }

    let offsetY = 0;
    for (const page of pages) {
      const imageBitmap = await createImageBitmap(page.blob);
      context.drawImage(imageBitmap, 0, offsetY, page.width, page.height);
      offsetY += page.height;
      imageBitmap.close();
    }

    const merged = await new Promise<Blob>((resolve, reject) => {
      const quality =
        settings.format === 'image/png' ? undefined : Math.min(Math.max(settings.quality, 0.1), 1);

      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('长图导出失败'));
          return;
        }

        resolve(blob);
      }, settings.format, quality);
    });

    downloadBlob(
      merged,
      `${file.name.replace(/\.pdf$/i, '')}-stitched.${getPdfOutputExtension(settings.format)}`,
    );
  }

  const totalOutputSize = pages.reduce((sum, page) => sum + page.size, 0);

  return (
    <section className="workspace-grid animate-rise delayed-one">
      <aside className="panel control-panel">
        <div className="panel-heading">
          <div className="panel-copy">
            <p className="page-eyebrow">PDF Pipeline</p>
            <h2>导入与渲染</h2>
            <p className="panel-note">选择输出格式、渲染倍率和宽度限制，再把页面批量导出。</p>
          </div>
          <span className="status-pill">PDF.js</span>
        </div>

        <FileDropzone
          title="选择或拖拽 PDF"
          hint="转换在浏览器本地完成，不上传文件。"
          accept=".pdf,application/pdf"
          selectedText={file ? `已载入 ${file.name}` : undefined}
          onFilesSelected={handlePdfSelection}
        />

        <div className="field-group">
          <label className="field-label" htmlFor="pdf-format">
            输出格式
          </label>
          <div className="segmented">
            {[
              { label: 'PNG', value: 'image/png' },
              { label: 'JPEG', value: 'image/jpeg' },
              { label: 'WebP', value: 'image/webp' },
            ].map((option) => (
              <button
                key={option.value}
                className={settings.format === option.value ? 'active' : ''}
                onClick={() =>
                  setSettings((current) => ({
                    ...current,
                    format: option.value as PdfConversionSettings['format'],
                  }))
                }
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="pdf-scale">
            清晰度
          </label>
          <input
            id="pdf-scale"
            type="range"
            min="1"
            max="4"
            step="0.5"
            value={settings.scale}
            onChange={(event) =>
              setSettings((current) => ({
                ...current,
                scale: Number(event.target.value),
              }))
            }
          />
          <p className="field-note">{settings.scale.toFixed(1)}x 渲染倍率</p>
        </div>

        <div className="field-row">
          <div className="field-group">
            <label className="field-label" htmlFor="pdf-quality">
              质量
            </label>
            <input
              id="pdf-quality"
              type="range"
              min="10"
              max="100"
              disabled={settings.format === 'image/png'}
              value={Math.round(settings.quality * 100)}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  quality: Number(event.target.value) / 100,
                }))
              }
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="pdf-max-width">
              最大宽度
            </label>
            <input
              id="pdf-max-width"
              className="text-input"
              inputMode="numeric"
              placeholder="不限制"
              value={maxWidthInput}
              onChange={(event) => {
                setMaxWidthInput(event.target.value);
                setSettings((current) => ({
                  ...current,
                  maxWidth: event.target.value ? Number(event.target.value) : undefined,
                }));
              }}
            />
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <span>页数</span>
            <strong>{documentProxy?.numPages ?? 0}</strong>
          </div>
          <div className="stat-card">
            <span>输出体积</span>
            <strong>{formatBytes(totalOutputSize)}</strong>
          </div>
        </div>

        <div className="action-stack">
          <button className="primary-action compact" onClick={handleConvert} disabled={!documentProxy || status === 'processing'}>
            {status === 'processing' ? <LoaderCircle size={16} className="spin" /> : <FileImage size={16} />}
            开始转换
          </button>
          <button className="secondary-action compact" onClick={downloadPages} disabled={!pages.length}>
            <Download size={16} />
            下载全部
          </button>
          <button className="secondary-action compact" onClick={downloadLongImage} disabled={pages.length < 2}>
            <Layers3 size={16} />
            下载长图
          </button>
          <button className="secondary-action compact" onClick={clearRenderedPages} disabled={!pages.length}>
            <Trash2 size={16} />
            清空结果
          </button>
        </div>
      </aside>

      <section className="panel result-panel">
        <div className="panel-heading">
          <div className="panel-copy">
            <p className="page-eyebrow">Preview</p>
            <h2>转换结果</h2>
            <p className="panel-note">这里保留每页预览、尺寸信息和单页下载入口。</p>
          </div>
          {status === 'processing' && (
            <div className="inline-status">
              <LoaderCircle size={15} className="spin" />
              进度 {progress}%
            </div>
          )}
        </div>

        {error ? <p className="error-text">{error}</p> : null}

        {!pages.length ? (
          <div className="empty-state">
            <p>导入 PDF 后即可开始转换。多页结果会自动整理为可批量下载的图片集合。</p>
          </div>
        ) : (
          <div className="pdf-grid">
            {pages.map((page) => (
              <article key={page.page} className="pdf-card">
                <img src={page.previewUrl} alt={`第 ${page.page} 页预览`} className="pdf-preview" />
                <div className="file-meta">
                  <strong>第 {page.page} 页</strong>
                  <div className="metric-row">
                    <span>
                      {page.width} × {page.height}
                    </span>
                    <strong>{formatBytes(page.size)}</strong>
                  </div>
                  <button
                    className="secondary-action compact fit-content"
                    onClick={() =>
                      downloadBlob(
                        page.blob,
                        `${file?.name.replace(/\.pdf$/i, '')}-page-${page.page}.${getPdfOutputExtension(settings.format)}`,
                      )
                    }
                  >
                    <Download size={15} />
                    下载此页
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </section>
  );
}
