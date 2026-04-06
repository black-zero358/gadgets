import JSZip from 'jszip';
import { saveAs } from 'file-saver';

export function downloadBlob(blob: Blob, filename: string) {
  saveAs(blob, filename);
}

export async function downloadZip(
  files: Array<{ name: string; blob: Blob }>,
  filename: string,
) {
  const zip = new JSZip();

  files.forEach((file) => {
    zip.file(file.name, file.blob);
  });

  const blob = await zip.generateAsync({ type: 'blob' });
  downloadBlob(blob, filename);
}
