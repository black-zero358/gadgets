import { stripExtension } from '../../lib/format';

export type OutputFormat = 'image/png' | 'image/jpeg' | 'image/webp';

export interface ImageConversionSettings {
  format: OutputFormat;
  quality: number;
  width?: number;
  height?: number;
  keepAspectRatio: boolean;
}

export interface ConvertedImageResult {
  blob: Blob;
  outputSize: number;
  width: number;
  height: number;
  sourceWidth: number;
  sourceHeight: number;
}

export const IMAGE_ACCEPT =
  '.jpg,.jpeg,.png,.gif,.bmp,.svg,.webp,.tiff,.tif,.avif,.ico,.heic,.heif';

export const outputFormatOptions: Array<{ value: OutputFormat; label: string }> = [
  { value: 'image/webp', label: 'WebP' },
  { value: 'image/jpeg', label: 'JPEG' },
  { value: 'image/png', label: 'PNG' },
];

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const objectUrl = URL.createObjectURL(file);

    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`无法读取图片文件：${file.name}`));
    };

    image.src = objectUrl;
  });
}

function resolveDimensions(
  sourceWidth: number,
  sourceHeight: number,
  settings: ImageConversionSettings,
) {
  const { width, height, keepAspectRatio } = settings;

  let targetWidth = sourceWidth;
  let targetHeight = sourceHeight;

  if (!width && !height) {
    return { width: targetWidth, height: targetHeight };
  }

  if (keepAspectRatio) {
    const ratio = sourceWidth / sourceHeight;

    if (width && height) {
      if (width / height > ratio) {
        targetWidth = Math.round(height * ratio);
        targetHeight = height;
      } else {
        targetWidth = width;
        targetHeight = Math.round(width / ratio);
      }
    } else if (width) {
      targetWidth = width;
      targetHeight = Math.round(width / ratio);
    } else if (height) {
      targetHeight = height;
      targetWidth = Math.round(height * ratio);
    }
  } else {
    if (width) {
      targetWidth = width;
    }
    if (height) {
      targetHeight = height;
    }
  }

  return {
    width: Math.max(1, targetWidth),
    height: Math.max(1, targetHeight),
  };
}

export async function convertImageFile(
  file: File,
  settings: ImageConversionSettings,
): Promise<ConvertedImageResult> {
  const image = await loadImageFromFile(file);
  const { width, height } = resolveDimensions(image.naturalWidth, image.naturalHeight, settings);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('当前浏览器不支持 Canvas 图像转换');
  }

  context.drawImage(image, 0, 0, width, height);

  const blob = await new Promise<Blob>((resolve, reject) => {
    const quality =
      settings.format === 'image/png' ? undefined : Math.min(Math.max(settings.quality, 0.1), 1);

    canvas.toBlob((output) => {
      if (!output) {
        reject(new Error('图像编码失败'));
        return;
      }

      resolve(output);
    }, settings.format, quality);
  });

  return {
    blob,
    outputSize: blob.size,
    width,
    height,
    sourceWidth: image.naturalWidth,
    sourceHeight: image.naturalHeight,
  };
}

export function getOutputExtension(format: OutputFormat): string {
  switch (format) {
    case 'image/png':
      return 'png';
    case 'image/jpeg':
      return 'jpg';
    default:
      return 'webp';
  }
}

export function buildImageFilename(originalName: string, format: OutputFormat): string {
  return `${stripExtension(originalName)}.${getOutputExtension(format)}`;
}
