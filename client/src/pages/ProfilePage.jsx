import { useState, useEffect, useContext } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/client';
import { AuthContext } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';

export default function ProfilePage() {
  const { id } = useParams();
  const { user, updateUser } = useContext(AuthContext);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);

  const isOwnProfile = user && user.id === parseInt(id);

  const fetchProfile = () => {
    setLoading(true);
    api.get(`/users/${id}`)
      .then(res => { setData(res.data); setBio(res.data.user.bio || ''); })
      .catch(err => setError(err.response?.data?.error || '加载失败'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchProfile(); }, [id]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put(`/users/${id}`, { bio });
      setData(prev => ({ ...prev, user: res.data.user }));
      updateUser(res.data.user);
      setEditing(false);
    } catch (err) {
      setError(err.response?.data?.error || '保存失败');
    }
    setSaving(false);
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage message={error} onRetry={fetchProfile} />;
  if (!data) return null;

  const { user: profile, routeCount, expCount, routes, experiences } = data;
  const difficultyLabels = { easy: '简单', moderate: '中等', hard: '困难', extreme: '极限' };

  return (
    <div className="profile-page">
      <div className="profile-header">
        <h1>{profile.username}</h1>
        <p className="profile-join-date">加入于 {new Date(profile.created_at).toLocaleDateString('zh-CN')}</p>
        <div className="profile-stats">
          <span>{routeCount} 条路线</span>
          <span>{expCount} 篇游记</span>
        </div>
        {isOwnProfile && !editing && (
          <button className="btn btn-secondary" onClick={() => setEditing(true)}>编辑资料</button>
        )}
      </div>

      {editing && (
        <form className="profile-edit-form" onSubmit={handleSaveProfile}>
          <div className="form-group">
            <label>个人简介</label>
            <textarea value={bio} onChange={e => setBio(e.target.value)} rows={3} placeholder="介绍一下自己..." />
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? '保存中...' : '保存'}</button>
            <button type="button" className="btn btn-secondary" onClick={() => { setEditing(false); setBio(profile.bio || ''); }}>取消</button>
          </div>
        </form>
      )}

      {profile.bio && !editing && <p className="profile-bio">{profile.bio}</p>}

      <section className="profile-section">
        <h2>{isOwnProfile ? '我的' : 'TA的'}路线</h2>
        {routes.length === 0 ? (
          <p className="empty-state">暂无路线</p>
        ) : (
          <div className="card-grid">
            {routes.map(r => (
              <Link to={`/routes/${r.id}`} key={r.id} className="card">
                <div className="card-image">
                  {r.thumbnail_url ? <img src={r.thumbnail_url} alt={r.title} /> : <div className="card-placeholder" />}
                  <span className={`difficulty-badge difficulty-${r.difficulty}`}>{difficultyLabels[r.difficulty]}</span>
                </div>
                <div className="card-body">
                  <h3>{r.title}</h3>
                  <div className="card-meta"><span>{r.distance_km}km</span><span>↑{r.elevation_gain_m}m</span></div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="profile-section">
        <h2>{isOwnProfile ? '我的' : 'TA的'}游记</h2>
        {experiences.length === 0 ? (
          <p className="empty-state">暂无游记</p>
        ) : (
          <div className="card-grid">
            {experiences.map(e => (
              <Link to={`/experiences/${e.id}`} key={e.id} className="card">
                <div className="card-image">
                  {e.thumbnail_url ? <img src={e.thumbnail_url} alt={e.title} /> : <div className="card-placeholder" />}
                </div>
                <div className="card-body">
                  <h3>{e.title}</h3>
                  <p className="card-author">{new Date(e.created_at).toLocaleDateString('zh-CN')}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
