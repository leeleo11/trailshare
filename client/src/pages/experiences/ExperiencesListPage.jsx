import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../../api/client';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Pagination from '../../components/common/Pagination';

export default function ExperiencesListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const page = parseInt(searchParams.get('page')) || 1;

  useEffect(() => {
    setLoading(true);
    api.get(`/experiences?page=${page}&limit=12`)
      .then(res => setData(res.data))
      .finally(() => setLoading(false));
  }, [page]);

  const updatePage = (p) => {
    const newParams = new URLSearchParams(searchParams);
    if (p > 1) newParams.set('page', p); else newParams.delete('page');
    setSearchParams(newParams);
  };

  return (
    <div className="list-page">
      <div className="list-header">
        <h1>徒步游记</h1>
        <Link to="/experiences/new" className="btn btn-primary">写游记</Link>
      </div>

      {loading ? <LoadingSpinner /> : (
        <>
          {data && data.experiences.length === 0 ? (
            <p className="empty-state">暂无游记</p>
          ) : (
            <div className="card-grid">
              {data?.experiences.map(e => (
                <Link to={`/experiences/${e.id}`} key={e.id} className="card">
                  <div className="card-image">
                    {e.thumbnail_url ? <img src={e.thumbnail_url} alt={e.title} /> : <div className="card-placeholder" />}
                  </div>
                  <div className="card-body">
                    <h3>{e.title}</h3>
                    {e.route_title && <p className="card-route-link">路线: {e.route_title}</p>}
                    <p className="card-author">by {e.username} · {new Date(e.created_at).toLocaleDateString('zh-CN')}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
          {data && <Pagination page={data.page} totalPages={data.totalPages} onPageChange={updatePage} />}
        </>
      )}
    </div>
  );
}
