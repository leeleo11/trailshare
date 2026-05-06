import { useState, useRef } from 'react';

export default function PhotoUploader({ onFilesChange, maxFiles = 10 }) {
  const [previews, setPreviews] = useState([]);
  const inputRef = useRef(null);

  const handleSelect = (e) => {
    const files = Array.from(e.target.files).slice(0, maxFiles);
    if (files.length === 0) return;

    const newPreviews = files.map(f => ({
      file: f,
      url: URL.createObjectURL(f)
    }));
    setPreviews(prev => [...prev, ...newPreviews].slice(0, maxFiles));
    onFilesChange(prev => [...prev, ...files].slice(0, maxFiles));
    inputRef.current.value = '';
  };

  const removePreview = (index) => {
    setPreviews(prev => {
      const updated = prev.filter((_, i) => i !== index);
      updated.forEach(p => { if (p.url) URL.revokeObjectURL(p.url); });
      return updated;
    });
    onFilesChange(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="photo-uploader">
      <div
        className="upload-zone"
        onClick={() => inputRef.current?.click()}
        onDragOver={e => e.preventDefault()}
        onDrop={e => {
          e.preventDefault();
          const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/')).slice(0, maxFiles - previews.length);
          if (files.length === 0) return;
          const newPreviews = files.map(f => ({ file: f, url: URL.createObjectURL(f) }));
          setPreviews(prev => [...prev, ...newPreviews].slice(0, maxFiles));
          onFilesChange(prev => [...prev, ...files].slice(0, maxFiles));
        }}
      >
        <p>拖拽图片到此处，或点击选择</p>
        <p className="upload-hint">支持 JPG、PNG、WebP，单张不超过 5MB</p>
      </div>
      <input ref={inputRef} type="file" accept="image/*" multiple onChange={handleSelect} hidden />
      {previews.length > 0 && (
        <div className="upload-previews">
          {previews.map((p, i) => (
            <div key={i} className="preview-item">
              <img src={p.url} alt={`预览 ${i + 1}`} />
              <button type="button" className="preview-remove" onClick={() => removePreview(i)}>×</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
