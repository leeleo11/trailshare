import { useState, useEffect, useContext } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { AuthContext } from '../../context/AuthContext';
import MapViewer from '../../components/map/MapViewer';
import PhotoGallery from '../../components/photo/PhotoGallery';
import CommentSection from '../../components/comment/CommentSection';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';

export default function RouteDetailPage() {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showDelete, setShowDelete] = useState(false);

  const fetchRoute = () => {
    setLoading(true);
    api.get(`/routes/${id}`)
      .then(res => setData(res.data))
      .catch(err => setError(err.response?.data?.error || '加载失败'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchRoute(); }, [id]);

  const handleDelete = async () => {
    await api.delete(`/routes/${id}`);
    navigate('/routes');
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage message={error} onRetry={fetchRoute} />;
  if (!data) return null;

  const { route, photos, commentCount } = data;
  const isOwner = user && user.id === route.user_id;
  const difficultyLabels = { easy: '简单', moderate: '中等', hard: '困难', extreme: '极限' };

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <span className={`difficulty-badge difficulty-${route.difficulty}`}>{difficultyLabels[route.difficulty]}</span>
          <h1>{route.title}</h1>
          <p className="detail-author">
            by <Link to={`/profile/${route.user_id}`}>{route.username}</Link>
            <span> · {new Date(route.created_at).toLocaleDateString('zh-CN')}</span>
          </p>
        </div>
        {isOwner && (
          <div className="detail-actions">
            <Link to={`/routes/${route.id}/edit`} className="btn btn-secondary">编辑</Link>
            <button className="btn btn-danger" onClick={() => setShowDelete(true)}>删除</button>
          </div>
        )}
      </div>

      <div className="detail-stats">
        <div className="stat"><span className="stat-value">{route.distance_km}</span><span className="stat-label">距离 (km)</span></div>
        <div className="stat"><span className="stat-value">{route.elevation_gain_m}</span><span className="stat-label">爬升 (m)</span></div>
        <div className="stat"><span className="stat-value">{commentCount}</span><span className="stat-label">评论</span></div>
      </div>

      {route.route_geojson && <MapViewer geojson={route.route_geojson} />}

      {route.description && <p className="detail-description">{route.description}</p>}

      <PhotoGallery photos={photos} />

      <CommentSection parentType="route" parentId={route.id} />

      {showDelete && (
        <ConfirmDialog
          message="确定删除这条路线？路线下的照片也会一并删除。"
          onConfirm={handleDelete}
          onCancel={() => setShowDelete(false)}
        />
      )}
    </div>
  );
}
