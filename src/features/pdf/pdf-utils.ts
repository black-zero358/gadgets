import { GlobalWorkerOptions, getDocument, type PDFDocumentProxy } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export type PdfOutputFormat = 'image/png' | 'image/jpeg' | 'image/webp';

export interface PdfConversionSettings {
  format: PdfOutputFormat;
  quality: number;
  scale: number;
  maxWidth?: number;
}

export interface RenderedPdfPage {
  page: number;
  blob: Blob;
  previewUrl: string;
  width: number;
  height: number;
  size: number;
}

export async function loadPdfFile(file: File): Promise<PDFDocumentProxy> {
  const data = await file.arrayBuffer();
  const loadingTask = getDocument({
    data,
    isEvalSupported: false,
  });

  return loadingTask.promise;
}

export async function renderPdfPage(
  documentProxy: PDFDocumentProxy,
  pageNumber: number,
  settings: PdfConversionSettings,
): Promise<RenderedPdfPage> {
  const page = await documentProxy.getPage(pageNumber);

  let viewport = page.getViewport({ scale: settings.scale });

  if (settings.maxWidth && viewport.width > settings.maxWidth) {
    const ratio = settings.maxWidth / viewport.width;
    viewport = page.getViewport({ scale: settings.scale * ratio });
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);

  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('当前浏览器不支持 PDF 渲染');
  }

  await page.render({ canvas, canvasContext: context, viewport }).promise;

  const blob = await new Promise<Blob>((resolve, reject) => {
    const quality =
      settings.format === 'image/png' ? undefined : Math.min(Math.max(settings.quality, 0.1), 1);

    canvas.toBlob((output) => {
      if (!output) {
        reject(new Error(`第 ${pageNumber} 页导出失败`));
        return;
      }

      resolve(output);
    }, settings.format, quality);
  });

  return {
    page: pageNumber,
    blob,
    previewUrl: URL.createObjectURL(blob),
    width: canvas.width,
    height: canvas.height,
    size: blob.size,
  };
}

export function revokeRenderedPages(pages: RenderedPdfPage[]) {
  pages.forEach((page) => URL.revokeObjectURL(page.previewUrl));
}

export function getPdfOutputExtension(format: PdfOutputFormat): string {
  switch (format) {
    case 'image/png':
      return 'png';
    case 'image/jpeg':
      return 'jpg';
    default:
      return 'webp';
  }
}
