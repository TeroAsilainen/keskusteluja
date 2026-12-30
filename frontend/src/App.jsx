import { useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { api } from './api.js';
import AppHeader from './components/AppHeader.jsx';
import Protected from './components/Protected.jsx';
import AuthPage from './pages/AuthPage.jsx';
import DiscussionPage from './pages/DiscussionPage.jsx';
import DiscussionsPage from './pages/DiscussionsPage.jsx';
import GroupPage from './pages/GroupPage.jsx';
import GroupsPage from './pages/GroupsPage.jsx';
import NewDiscussion from './pages/NewDiscussion.jsx';
import NewGroup from './pages/NewGroup.jsx';
import RequestsPage from './pages/RequestsPage.jsx';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  const refreshUser = useCallback(async () => {
    try {
      const data = await api('/auth/me');
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refreshUser(); }, [refreshUser]);

  async function logout() {
    try {
      await api('/auth/logout', { method: 'POST' });
      setUser(null);
      setNotice('Kirjauduit ulos.');
    } catch (error) {
      setNotice(error.message);
    }
  }

  if (loading) return <main className="center-card">Ladataan sovellusta…</main>;

  return (
    <div className="app-shell">
      {user && <AppHeader user={user} onLogout={logout} />}
      {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Sulje">×</button></div>}
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" replace /> : <AuthPage mode="login" onAuthenticated={setUser} />} />
        <Route path="/register" element={user ? <Navigate to="/" replace /> : <AuthPage mode="register" onAuthenticated={setUser} />} />
        <Route path="/" element={<Protected user={user}><GroupsPage /></Protected>} />
        <Route path="/groups/mine" element={<Protected user={user}><GroupsPage mine /></Protected>} />
        <Route path="/groups/new" element={<Protected user={user}><NewGroup /></Protected>} />
        <Route path="/groups/:groupId" element={<Protected user={user}><GroupPage user={user} /></Protected>} />
        <Route path="/groups/:groupId/discussions" element={<Protected user={user}><DiscussionsPage /></Protected>} />
        <Route path="/groups/:groupId/discussions/new" element={<Protected user={user}><NewDiscussion /></Protected>} />
        <Route path="/groups/:groupId/requests" element={<Protected user={user}><RequestsPage /></Protected>} />
        <Route path="/discussions/:discussionId" element={<Protected user={user}><DiscussionPage user={user} /></Protected>} />
        <Route path="*" element={<Navigate to={user ? '/' : '/login'} replace />} />
      </Routes>
    </div>
  );
}

export default App;
