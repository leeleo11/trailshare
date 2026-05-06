import { useState } from 'react';

export default function PhotoGallery({ photos, editable, onDelete }) {
  const [lightbox, setLightbox] = useState(null);

  if (!photos || photos.length === 0) return null;

  return (
    <>
      <div className="photo-gallery">
        {photos.map((photo, i) => (
          <div key={photo.id || i} className="gallery-item" onClick={() => setLightbox(photo.url)}>
            <img src={photo.url} alt={photo.caption || ''} />
            {editable && onDelete && (
              <button className="photo-delete" onClick={(e) => { e.stopPropagation(); onDelete(photo.id); }}>×</button>
            )}
          </div>
        ))}
      </div>
      {lightbox && (
        <div className="lightbox" onClick={() => setLightbox(null)}>
          <img src={lightbox} alt="" />
        </div>
      )}
    </>
  );
}
