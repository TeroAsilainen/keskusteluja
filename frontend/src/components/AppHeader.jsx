import { Link } from 'react-router-dom';

function AppHeader({ user, onLogout }) {
  return (
    <header className="topbar">
      <Link className="brand" to="/">Ryhmäkeskustelu</Link>
      <nav>
        <Link to="/">Ryhmät</Link>
        <Link to="/groups/mine">Omat ryhmät</Link>
        <span className="username">{user.username}</span>
        <button className="button button-quiet" onClick={onLogout}>Kirjaudu ulos</button>
      </nav>
    </header>
  );
}

export default AppHeader;
