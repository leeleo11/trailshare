import { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">TrailShare</Link>
        <div className="navbar-links">
          <Link to="/routes">路线</Link>
          <Link to="/experiences">游记</Link>
          {user ? (
            <>
              <Link to={`/profile/${user.id}`}>{user.username}</Link>
              <button onClick={handleLogout} className="btn-link">退出</button>
            </>
          ) : (
            <Link to="/login">登录</Link>
          )}
        </div>
      </div>
    </nav>
  );
}
