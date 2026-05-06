import { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { AuthContext } from '../../context/AuthContext';
import RichTextEditor from '../../components/rich-text/RichTextEditor';
import PhotoUploader from '../../components/photo/PhotoUploader';
import ErrorMessage from '../../components/common/ErrorMessage';

export default function ExperienceFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [routeId, setRouteId] = useState('');
  const [photos, setPhotos] = useState([]);
  const [existingPhotos, setExistingPhotos] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fetchLoading, setFetchLoading] = useState(true);

  useEffect(() => {
    const fetches = [api.get('/routes?limit=100').then(res => setRoutes(res.data.routes))];

    if (isEditing) {
      fetches.push(
        api.get(`/experiences/${id}`).then(res => {
          const e = res.data.experience;
          if (e.user_id !== user?.id) {
            navigate(`/experiences/${id}`);
            return;
          }
          setTitle(e.title);
          setContent(e.content || '');
          setRouteId(e.route_id ? String(e.route_id) : '');
          setExistingPhotos(res.data.photos || []);
        })
      );
    }

    Promise.all(fetches).catch(() => setError('加载数据失败')).finally(() => setFetchLoading(false));
  }, [id]);

  const handleDeletePhoto = async (photoId) => {
    await api.delete(`/experiences/${id}/photos/${photoId}`);
    setExistingPhotos(prev => prev.filter(p => p.id !== photoId));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('请输入游记标题');
      return;
    }
    setLoading(true);
    setError('');

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('content', content);
    if (routeId) formData.append('route_id', routeId);
    photos.forEach(f => formData.append('photos', f));

    try {
      if (isEditing) {
        await api.put(`/experiences/${id}`, formData);
        navigate(`/experiences/${id}`);
      } else {
        const res = await api.post('/experiences', formData);
        navigate(`/experiences/${res.data.experience.id}`);
      }
    } catch (err) {
      setError(err.response?.data?.error || '操作失败');
    }
    setLoading(false);
  };

  if (fetchLoading) return <div className="form-page"><p>加载中...</p></div>;

  return (
    <div className="form-page">
      <h1>{isEditing ? '编辑游记' : '写游记'}</h1>
      {error && <ErrorMessage message={error} />}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>游记标题 *</label>
          <input type="text" value={title} onChange={e => setTitle(e.target.value)} required placeholder="例：阳台山一日徒步记录" />
        </div>

        <div className="form-group">
          <label>关联路线（可选）</label>
          <select value={routeId} onChange={e => setRouteId(e.target.value)}>
            <option value="">不关联路线</option>
            {routes.map(r => <option key={r.id} value={r.id}>{r.title}</option>)}
          </select>
        </div>

        <div className="form-group">
          <label>游记内容</label>
          <RichTextEditor content={content} onChange={setContent} />
        </div>

        <div className="form-group">
          <label>图片</label>
          <PhotoUploader onFilesChange={setPhotos} />
          {existingPhotos.length > 0 && (
            <div className="existing-photos">
              <p>已有图片：</p>
              <PhotoGallery photos={existingPhotos} editable onDelete={handleDeletePhoto} />
            </div>
          )}
        </div>

        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
          {loading ? '保存中...' : (isEditing ? '更新游记' : '发布游记')}
        </button>
      </form>
    </div>
  );
}
