import { startTransition, useEffect, useRef, useState } from 'react';
import { Download, ImagePlus, RefreshCcw, Trash2 } from 'lucide-react';
import { FileDropzone } from '../../components/FileDropzone';
import { downloadBlob, downloadZip } from '../../lib/download';
import { formatBytes } from '../../lib/format';
import {
  IMAGE_ACCEPT,
  buildImageFilename,
  convertImageFile,
  outputFormatOptions,
  type ConvertedImageResult,
  type ImageConversionSettings,
} from './image-utils';

interface UploadItem {
  id: number;
  file: File;
  previewUrl: string;
}

interface PredictionState {
  status: 'processing' | 'ready' | 'error';
  result?: ConvertedImageResult;
  error?: string;
}

const DEFAULT_SETTINGS: ImageConversionSettings = {
  format: 'image/webp',
  quality: 0.85,
  keepAspectRatio: true,
};

export function ImageToolPage() {
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [predictions, setPredictions] = useState<Record<number, PredictionState>>({});
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [widthInput, setWidthInput] = useState('');
  const [heightInput, setHeightInput] = useState('');
  const nextId = useRef(0);
  const uploadsRef = useRef<UploadItem[]>([]);

  useEffect(() => {
    uploadsRef.current = uploads;
  }, [uploads]);

  useEffect(() => {
    return () => {
      uploadsRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, []);

  useEffect(() => {
    if (uploads.length === 0) {
      setPredictions({});
      return;
    }

    let active = true;

    startTransition(() => {
      const pending = Object.fromEntries(
        uploads.map((item) => [item.id, { status: 'processing' as const }]),
      );
      setPredictions(pending);
    });

    void (async () => {
      for (const item of uploads) {
        try {
          const result = await convertImageFile(item.file, settings);
          if (!active) {
            return;
          }

          setPredictions((current) => ({
            ...current,
            [item.id]: { status: 'ready', result },
          }));
        } catch (error) {
          if (!active) {
            return;
          }

          setPredictions((current) => ({
            ...current,
            [item.id]: {
              status: 'error',
              error: error instanceof Error ? error.message : '转换失败',
            },
          }));
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [uploads, settings]);

  const readyUploads = uploads.filter((item) => predictions[item.id]?.status === 'ready');
  const originalTotal = uploads.reduce((sum, item) => sum + item.file.size, 0);
  const predictedTotal = readyUploads.reduce((sum, item) => {
    const result = predictions[item.id]?.result;
    return sum + (result?.outputSize ?? 0);
  }, 0);

  function parseDimension(value: string): number | undefined {
    if (!value.trim()) {
      return undefined;
    }

    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : undefined;
  }

  function updateDimensions(nextWidth: string, nextHeight: string) {
    setWidthInput(nextWidth);
    setHeightInput(nextHeight);
    setSettings((current) => ({
      ...current,
      width: parseDimension(nextWidth),
      height: parseDimension(nextHeight),
    }));
  }

  function handleFilesSelected(files: File[]) {
    const nextUploads = files.map((file) => {
      nextId.current += 1;
      return {
        id: nextId.current,
        file,
        previewUrl: URL.createObjectURL(file),
      };
    });

    setUploads((current) => [...current, ...nextUploads]);
  }

  function removeUpload(id: number) {
    setUploads((current) => {
      const match = current.find((item) => item.id === id);
      if (match) {
        URL.revokeObjectURL(match.previewUrl);
      }
      return current.filter((item) => item.id !== id);
    });
  }

  function clearUploads() {
    setUploads((current) => {
      current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      return [];
    });
  }

  async function downloadAllFiles() {
    const files = readyUploads
      .map((item) => {
        const result = predictions[item.id]?.result;
        if (!result) {
          return null;
        }

        return {
          name: buildImageFilename(item.file.name, settings.format),
          blob: result.blob,
        };
      })
      .filter((item): item is { name: string; blob: Blob } => item !== null);

    if (files.length === 0) {
      return;
    }

    if (files.length === 1) {
      downloadBlob(files[0].blob, files[0].name);
      return;
    }

    await downloadZip(files, 'image-toolbox-export.zip');
  }

  return (
    <section className="workspace-grid animate-rise delayed-one">
      <aside className="panel control-panel">
        <div className="panel-heading">
          <div className="panel-copy">
            <p className="page-eyebrow">Image Pipeline</p>
            <h2>导入与设置</h2>
            <p className="panel-note">调整输出格式、尺寸和质量，右侧会持续刷新导出预测。</p>
          </div>
          <span className="status-pill">Live Estimate</span>
        </div>

        <FileDropzone
          title="拖拽或选择图片"
          hint="支持多选导入，适合批量转换。"
          accept={IMAGE_ACCEPT}
          multiple
          selectedText={uploads.length ? `已载入 ${uploads.length} 张图片` : undefined}
          onFilesSelected={handleFilesSelected}
        />

        <div className="field-group">
          <label className="field-label" htmlFor="image-format">
            输出格式
          </label>
          <div className="segmented">
            {outputFormatOptions.map((option) => (
              <button
                key={option.value}
                className={settings.format === option.value ? 'active' : ''}
                onClick={() => setSettings((current) => ({ ...current, format: option.value }))}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="image-quality">
            质量
          </label>
          <input
            id="image-quality"
            type="range"
            min="10"
            max="100"
            value={Math.round(settings.quality * 100)}
            disabled={settings.format === 'image/png'}
            onChange={(event) =>
              setSettings((current) => ({
                ...current,
                quality: Number(event.target.value) / 100,
              }))
            }
          />
          <p className="field-note">
            {settings.format === 'image/png'
              ? 'PNG 输出无损，不使用质量参数。'
              : `当前质量 ${Math.round(settings.quality * 100)}%`}
          </p>
        </div>

        <div className="field-row">
          <div className="field-group">
            <label className="field-label" htmlFor="image-width">
              宽度
            </label>
            <input
              id="image-width"
              className="text-input"
              inputMode="numeric"
              placeholder="保持原始"
              value={widthInput}
              onChange={(event) => updateDimensions(event.target.value, heightInput)}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="image-height">
              高度
            </label>
            <input
              id="image-height"
              className="text-input"
              inputMode="numeric"
              placeholder="保持原始"
              value={heightInput}
              onChange={(event) => updateDimensions(widthInput, event.target.value)}
            />
          </div>
        </div>

        <label className="toggle-row">
          <input
            type="checkbox"
            checked={settings.keepAspectRatio}
            onChange={(event) =>
              setSettings((current) => ({
                ...current,
                keepAspectRatio: event.target.checked,
              }))
            }
          />
          <span>保持原始宽高比</span>
        </label>

        <div className="stats-grid">
          <div className="stat-card">
            <span>源文件总量</span>
            <strong>{formatBytes(originalTotal)}</strong>
          </div>
          <div className="stat-card">
            <span>预测输出总量</span>
            <strong>{formatBytes(predictedTotal)}</strong>
          </div>
        </div>

        <div className="action-row">
          <button className="primary-action compact" onClick={downloadAllFiles} disabled={!readyUploads.length}>
            <Download size={16} />
            下载全部
          </button>
          <button className="secondary-action compact" onClick={clearUploads} disabled={!uploads.length}>
            <Trash2 size={16} />
            清空
          </button>
        </div>
      </aside>

      <section className="panel result-panel">
        <div className="panel-heading">
          <div className="panel-copy">
            <p className="page-eyebrow">Output</p>
            <h2>导出预览</h2>
            <p className="panel-note">每张图片都会显示源文件体积、预测输出体积和尺寸。</p>
          </div>
          <div className="subtle-inline">
            <ImagePlus size={16} />
            <span>导出前先看到目标尺寸和体积</span>
          </div>
        </div>

        {uploads.length === 0 ? (
          <div className="empty-state">
            <p>导入图片后，这里会显示每个文件的预测输出结果。</p>
          </div>
        ) : (
          <div className="result-list">
            {uploads.map((item) => {
              const prediction = predictions[item.id];

              return (
                <article key={item.id} className="file-card">
                  <img className="file-preview" src={item.previewUrl} alt={item.file.name} />
                  <div className="file-meta">
                    <div className="file-header">
                      <div>
                        <strong>{item.file.name}</strong>
                        <p>{formatBytes(item.file.size)}</p>
                      </div>
                      <button className="icon-button" onClick={() => removeUpload(item.id)} aria-label="移除文件">
                        <Trash2 size={15} />
                      </button>
                    </div>

                    {prediction?.status === 'processing' && (
                      <div className="inline-status">
                        <RefreshCcw size={14} className="spin" />
                        正在重新计算输出结果…
                      </div>
                    )}

                    {prediction?.status === 'error' && (
                      <p className="error-text">{prediction.error}</p>
                    )}

                    {prediction?.status === 'ready' && prediction.result && (
                      (() => {
                        const readyResult = prediction.result;
                        return (
                          <>
                        <div className="metric-row">
                          <span>
                            {readyResult.sourceWidth} × {readyResult.sourceHeight}
                          </span>
                          <span>
                            {readyResult.width} × {readyResult.height}
                          </span>
                        </div>
                        <div className="metric-row">
                          <span>预测体积</span>
                          <strong>{formatBytes(readyResult.outputSize)}</strong>
                        </div>
                        <button
                          className="secondary-action compact fit-content"
                          onClick={() =>
                            downloadBlob(
                              readyResult.blob,
                              buildImageFilename(item.file.name, settings.format),
                            )
                          }
                        >
                          <Download size={15} />
                          下载当前文件
                        </button>
                          </>
                        );
                      })()
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </section>
  );
}
