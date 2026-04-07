import { useRef, useState } from 'react';
import { FileText, UploadCloud } from 'lucide-react';

interface FileDropzoneProps {
  title: string;
  hint: string;
  accept: string;
  multiple?: boolean;
  disabled?: boolean;
  selectedText?: string;
  onFilesSelected: (files: File[]) => void;
}

export function FileDropzone({
  title,
  hint,
  accept,
  multiple = false,
  disabled = false,
  selectedText,
  onFilesSelected,
}: FileDropzoneProps) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const isSelected = Boolean(selectedText);
  const metaText = multiple ? '支持多选导入' : '单文件导入';

  function handleSelect(files: FileList | null) {
    if (!files || files.length === 0) {
      return;
    }

    onFilesSelected(Array.from(files));
  }

  return (
    <div
      className={`dropzone ${dragging ? 'active' : ''} ${disabled ? 'disabled' : ''}`}
      onClick={() => !disabled && inputRef.current?.click()}
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) {
          setDragging(true);
        }
      }}
      onDragLeave={(event) => {
        event.preventDefault();
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setDragging(false);
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        if (!disabled) {
          handleSelect(event.dataTransfer.files);
        }
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if ((event.key === 'Enter' || event.key === ' ') && !disabled) {
          event.preventDefault();
          inputRef.current?.click();
        }
      }}
    >
      <input
        ref={inputRef}
        className="sr-only"
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={(event) => {
          handleSelect(event.target.files);
          event.target.value = '';
        }}
      />
      <div className="dropzone-head">
        <div className="dropzone-icon">
          {isSelected ? <FileText size={22} /> : <UploadCloud size={22} />}
        </div>
        <div className="dropzone-copy">
          <strong>{title}</strong>
          <p>{selectedText ?? hint}</p>
        </div>
      </div>

      <div className="dropzone-meta">
        <span>{metaText}</span>
        <span className="dropzone-action">
          {disabled ? '暂不可用' : isSelected ? '继续追加或替换' : '点击或拖拽到这里'}
        </span>
      </div>
    </div>
  );
}
