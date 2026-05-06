import { useState, useEffect, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { AuthContext } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';

function RouteCard({ route }) {
  return (
    <Link to={`/routes/${route.id}`} className="card">
      <div className="card-image">
        {route.thumbnail_url ? (
          <img src={route.thumbnail_url} alt={route.title} />
        ) : (
          <div className="card-placeholder" />
        )}
        <span className={`difficulty-badge difficulty-${route.difficulty}`}>
          {{ easy: '简单', moderate: '中等', hard: '困难', extreme: '极限' }[route.difficulty]}
        </span>
      </div>
      <div className="card-body">
        <h3>{route.title}</h3>
        <div className="card-meta">
          <span>{route.distance_km}km</span>
          <span>↑{route.elevation_gain_m}m</span>
        </div>
        <p className="card-author">by {route.username}</p>
      </div>
    </Link>
  );
}

function ExperienceCard({ experience }) {
  return (
    <Link to={`/experiences/${experience.id}`} className="card">
      <div className="card-image">
        {experience.thumbnail_url ? (
          <img src={experience.thumbnail_url} alt={experience.title} />
        ) : (
          <div className="card-placeholder" />
        )}
      </div>
      <div className="card-body">
        <h3>{experience.title}</h3>
        {experience.route_title && <p className="card-route-link">路线: {experience.route_title}</p>}
        <p className="card-author">by {experience.username}</p>
      </div>
    </Link>
  );
}

export default function HomePage() {
  const { user } = useContext(AuthContext);
  const [routes, setRoutes] = useState([]);
  const [experiences, setExperiences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      api.get('/routes?limit=6'),
      api.get('/experiences?limit=6')
    ]).then(([rRes, eRes]) => {
      setRoutes(rRes.data.routes);
      setExperiences(eRes.data.experiences);
    }).finally(() => setLoading(false));
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (search.trim()) navigate(`/routes?search=${encodeURIComponent(search.trim())}`);
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="home-page">
      <section className="hero">
        <h1>探索徒步路线，分享你的旅程</h1>
        <p>发现身边的徒步路线，记录每一次冒险</p>
        <form className="hero-search" onSubmit={handleSearch}>
          <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="搜索徒步路线..." />
          <button type="submit" className="btn btn-primary">搜索</button>
        </form>
        {user && (
          <div className="hero-actions">
            <Link to="/routes/new" className="btn btn-primary">分享路线</Link>
            <Link to="/experiences/new" className="btn btn-secondary">写游记</Link>
          </div>
        )}
      </section>

      <section className="home-section">
        <div className="section-header">
          <h2>最新路线</h2>
          <Link to="/routes">查看全部</Link>
        </div>
        {routes.length === 0 ? (
          <p className="empty-state">还没有路线，快来分享第一条吧！</p>
        ) : (
          <div className="card-grid">
            {routes.map(r => <RouteCard key={r.id} route={r} />)}
          </div>
        )}
      </section>

      <section className="home-section">
        <div className="section-header">
          <h2>最新游记</h2>
          <Link to="/experiences">查看全部</Link>
        </div>
        {experiences.length === 0 ? (
          <p className="empty-state">还没有游记，快来写第一篇吧！</p>
        ) : (
          <div className="card-grid">
            {experiences.map(e => <ExperienceCard key={e.id} experience={e} />)}
          </div>
        )}
      </section>
    </div>
  );
}
