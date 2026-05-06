import { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { AuthContext } from '../../context/AuthContext';
import MapEditor from '../../components/map/MapEditor';
import PhotoUploader from '../../components/photo/PhotoUploader';
import ErrorMessage from '../../components/common/ErrorMessage';

const DIFFICULTIES = [
  { value: 'easy', label: '简单' },
  { value: 'moderate', label: '中等' },
  { value: 'hard', label: '困难' },
  { value: 'extreme', label: '极限' },
];

export default function RouteFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [distanceKm, setDistanceKm] = useState('');
  const [elevationGain, setElevationGain] = useState('');
  const [difficulty, setDifficulty] = useState('moderate');
  const [routeGeojson, setRouteGeojson] = useState('');
  const [photos, setPhotos] = useState([]);
  const [existingPhotos, setExistingPhotos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fetchLoading, setFetchLoading] = useState(isEditing);

  useEffect(() => {
    if (isEditing) {
      api.get(`/routes/${id}`).then(res => {
        const r = res.data.route;
        if (r.user_id !== user.id) {
          navigate(`/routes/${id}`);
          return;
        }
        setTitle(r.title);
        setDescription(r.description || '');
        setDistanceKm(r.distance_km ? String(r.distance_km) : '');
        setElevationGain(r.elevation_gain_m ? String(r.elevation_gain_m) : '');
        setDifficulty(r.difficulty);
        setRouteGeojson(r.route_geojson || '');
        setExistingPhotos(res.data.photos || []);
      }).catch(err => {
        setError('加载路线失败');
      }).finally(() => setFetchLoading(false));
    }
  }, [id]);

  const handleDeletePhoto = async (photoId) => {
    await api.delete(`/routes/${id}/photos/${photoId}`);
    setExistingPhotos(prev => prev.filter(p => p.id !== photoId));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('请输入路线标题');
      return;
    }
    setLoading(true);
    setError('');

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('description', description.trim());
    formData.append('distance_km', parseFloat(distanceKm) || 0);
    formData.append('elevation_gain_m', parseInt(elevationGain) || 0);
    formData.append('difficulty', difficulty);
    formData.append('route_geojson', routeGeojson);
    photos.forEach(f => formData.append('photos', f));

    try {
      if (isEditing) {
        await api.put(`/routes/${id}`, formData);
        navigate(`/routes/${id}`);
      } else {
        const res = await api.post('/routes', formData);
        navigate(`/routes/${res.data.route.id}`);
      }
    } catch (err) {
      setError(err.response?.data?.error || '操作失败');
    }
    setLoading(false);
  };

  if (fetchLoading) return <div className="form-page"><p>加载中...</p></div>;

  return (
    <div className="form-page">
      <h1>{isEditing ? '编辑路线' : '分享路线'}</h1>
      {error && <ErrorMessage message={error} />}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>路线标题 *</label>
          <input type="text" value={title} onChange={e => setTitle(e.target.value)} required placeholder="例：阳台山环线" />
        </div>

        <div className="form-group">
          <label>路线描述</label>
          <textarea value={description} onChange={e => setDescription(e.target.value)} rows={4} placeholder="描述一下这条路线的特点..." />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>距离 (km)</label>
            <input type="number" value={distanceKm} onChange={e => setDistanceKm(e.target.value)} min="0" step="0.1" placeholder="0" />
          </div>
          <div className="form-group">
            <label>累计爬升 (m)</label>
            <input type="number" value={elevationGain} onChange={e => setElevationGain(e.target.value)} min="0" placeholder="0" />
          </div>
          <div className="form-group">
            <label>难度</label>
            <select value={difficulty} onChange={e => setDifficulty(e.target.value)}>
              {DIFFICULTIES.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
            </select>
          </div>
        </div>

        <div className="form-group">
          <label>路线轨迹（在地图上点击添加航点）</label>
          <MapEditor initialGeojson={routeGeojson} onChange={setRouteGeojson} />
        </div>

        <div className="form-group">
          <label>路线图片</label>
          <PhotoUploader onFilesChange={setPhotos} />
          {existingPhotos.length > 0 && (
            <div className="existing-photos">
              <p>已有图片：</p>
              <PhotoGallery photos={existingPhotos} editable onDelete={handleDeletePhoto} />
            </div>
          )}
        </div>

        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
          {loading ? '保存中...' : (isEditing ? '更新路线' : '发布路线')}
        </button>
      </form>
    </div>
  );
}
