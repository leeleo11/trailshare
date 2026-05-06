import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../../api/client';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Pagination from '../../components/common/Pagination';

export default function RoutesListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const page = parseInt(searchParams.get('page')) || 1;
  const difficulty = searchParams.get('difficulty') || '';
  const search = searchParams.get('search') || '';

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    params.set('page', page);
    params.set('limit', 12);
    if (difficulty) params.set('difficulty', difficulty);
    if (search) params.set('search', search);

    api.get(`/routes?${params}`).then(res => setData(res.data)).finally(() => setLoading(false));
  }, [page, difficulty, search]);

  const updateParams = (updates) => {
    const newParams = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (v) newParams.set(k, v); else newParams.delete(k);
    });
    if (!updates.page) newParams.delete('page');
    setSearchParams(newParams);
  };

  const difficulties = [
    { value: '', label: '全部难度' },
    { value: 'easy', label: '简单' },
    { value: 'moderate', label: '中等' },
    { value: 'hard', label: '困难' },
    { value: 'extreme', label: '极限' },
  ];

  return (
    <div className="list-page">
      <div className="list-header">
        <h1>徒步路线</h1>
        <Link to="/routes/new" className="btn btn-primary">分享路线</Link>
      </div>

      <div className="list-filters">
        <div className="filter-buttons">
          {difficulties.map(d => (
            <button
              key={d.value}
              className={`btn btn-sm ${difficulty === d.value ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => updateParams({ difficulty: d.value, page: '' })}
            >
              {d.label}
            </button>
          ))}
        </div>
        {search && (
          <p className="search-info">搜索: "{search}" <button className="btn-link" onClick={() => updateParams({ search: '', page: '' })}>清除</button></p>
        )}
      </div>

      {loading ? <LoadingSpinner /> : (
        <>
          {data && data.routes.length === 0 ? (
            <p className="empty-state">暂无路线</p>
          ) : (
            <div className="card-grid">
              {data?.routes.map(r => (
                <Link to={`/routes/${r.id}`} key={r.id} className="card">
                  <div className="card-image">
                    {r.thumbnail_url ? <img src={r.thumbnail_url} alt={r.title} /> : <div className="card-placeholder" />}
                    <span className={`difficulty-badge difficulty-${r.difficulty}`}>
                      {difficulties.find(d => d.value === r.difficulty)?.label}
                    </span>
                  </div>
                  <div className="card-body">
                    <h3>{r.title}</h3>
                    <div className="card-meta">
                      <span>{r.distance_km}km</span>
                      <span>↑{r.elevation_gain_m}m</span>
                    </div>
                    <p className="card-author">by {r.username}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
          {data && <Pagination page={data.page} totalPages={data.totalPages} onPageChange={p => updateParams({ page: p })} />}
        </>
      )}
    </div>
  );
}
