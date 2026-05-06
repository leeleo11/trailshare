import { useState, useEffect, useContext } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { AuthContext } from '../../context/AuthContext';
import PhotoGallery from '../../components/photo/PhotoGallery';
import CommentSection from '../../components/comment/CommentSection';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';

export default function ExperienceDetailPage() {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showDelete, setShowDelete] = useState(false);

  const fetchExp = () => {
    setLoading(true);
    api.get(`/experiences/${id}`)
      .then(res => setData(res.data))
      .catch(err => setError(err.response?.data?.error || '加载失败'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchExp(); }, [id]);

  const handleDelete = async () => {
    await api.delete(`/experiences/${id}`);
    navigate('/experiences');
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage message={error} onRetry={fetchExp} />;
  if (!data) return null;

  const { experience, photos } = data;
  const isOwner = user && user.id === experience.user_id;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1>{experience.title}</h1>
          <p className="detail-author">
            by <Link to={`/profile/${experience.user_id}`}>{experience.username}</Link>
            <span> · {new Date(experience.created_at).toLocaleDateString('zh-CN')}</span>
            {experience.route_title && (
              <span> · 路线: <Link to={`/routes/${experience.route_id_ref}`}>{experience.route_title}</Link></span>
            )}
          </p>
        </div>
        {isOwner && (
          <div className="detail-actions">
            <Link to={`/experiences/${experience.id}/edit`} className="btn btn-secondary">编辑</Link>
            <button className="btn btn-danger" onClick={() => setShowDelete(true)}>删除</button>
          </div>
        )}
      </div>

      {experience.content && (
        <div className="detail-content" dangerouslySetInnerHTML={{ __html: experience.content }} />
      )}

      <PhotoGallery photos={photos} />

      <CommentSection parentType="experience" parentId={experience.id} />

      {showDelete && (
        <ConfirmDialog
          message="确定删除这篇游记？游记下的照片也会一并删除。"
          onConfirm={handleDelete}
          onCancel={() => setShowDelete(false)}
        />
      )}
    </div>
  );
}
