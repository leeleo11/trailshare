import { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import { AuthContext } from '../../context/AuthContext';
import ConfirmDialog from '../common/ConfirmDialog';

export default function CommentSection({ parentType, parentId }) {
  const { user } = useContext(AuthContext);
  const [comments, setComments] = useState([]);
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const fetchComments = () => {
    const url = parentType === 'route'
      ? `/routes/${parentId}/comments`
      : `/experiences/${parentId}/comments`;
    api.get(url).then(res => setComments(res.data.comments)).finally(() => setLoading(false));
  };

  useEffect(() => { fetchComments(); }, [parentId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    setSubmitting(true);
    const url = parentType === 'route'
      ? `/routes/${parentId}/comments`
      : `/experiences/${parentId}/comments`;
    try {
      const res = await api.post(url, { content: content.trim() });
      setComments(res.data.comments);
      setContent('');
    } catch { /* handled by interceptor */ }
    setSubmitting(false);
  };

  const handleDelete = async () => {
    await api.delete(`/comments/${deleteId}`);
    setComments(prev => prev.filter(c => c.id !== deleteId));
    setDeleteId(null);
  };

  if (loading) return <div className="comment-section"><p>加载评论...</p></div>;

  return (
    <div className="comment-section">
      <h3>评论 ({comments.length})</h3>

      {user ? (
        <form className="comment-form" onSubmit={handleSubmit}>
          <textarea
            value={content}
            onChange={e => setContent(e.target.value)}
            placeholder="写下你的评论..."
            rows={3}
          />
          <button type="submit" className="btn btn-primary" disabled={!content.trim() || submitting}>
            {submitting ? '发送中...' : '发表评论'}
          </button>
        </form>
      ) : (
        <p className="comment-login-hint"><Link to="/login">登录</Link>后可以发表评论</p>
      )}

      {comments.length === 0 ? (
        <p className="comment-empty">暂无评论，来说两句吧</p>
      ) : (
        <div className="comment-list">
          {comments.map(c => (
            <div key={c.id} className="comment-item">
              <div className="comment-header">
                <Link to={`/profile/${c.user_id}`} className="comment-author">{c.username}</Link>
                <span className="comment-time">{new Date(c.created_at).toLocaleDateString('zh-CN')}</span>
              </div>
              <p className="comment-content">{c.content}</p>
              {user && user.id === c.user_id && (
                <button className="btn-link btn-sm" onClick={() => setDeleteId(c.id)}>删除</button>
              )}
            </div>
          ))}
        </div>
      )}

      {deleteId && (
        <ConfirmDialog
          message="确定删除这条评论？"
          onConfirm={handleDelete}
          onCancel={() => setDeleteId(null)}
        />
      )}
    </div>
  );
}
