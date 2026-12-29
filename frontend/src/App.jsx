import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { api } from './api.js';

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
      {user && <header className="topbar">
        <Link className="brand" to="/">Ryhmäkeskustelu</Link>
        <nav>
          <Link to="/">Ryhmät</Link>
          <Link to="/groups/mine">Omat ryhmät</Link>
          <span className="username">{user.username}</span>
          <button className="button button-quiet" onClick={logout}>Kirjaudu ulos</button>
        </nav>
      </header>}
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

function Protected({ user, children }) {
  return user ? children : <Navigate to="/login" replace />;
}

function AuthPage({ mode, onAuthenticated }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const register = mode === 'register';

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const data = await api(`/auth/${register ? 'register' : 'login'}`, {
        method: 'POST',
        body: JSON.stringify({ username: form.get('username'), password: form.get('password') })
      });
      onAuthenticated(data.user);
      navigate('/');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-wrap">
      <section className="card auth-card">
        <span className="eyebrow">YHTEISÖT JA KESKUSTELUT</span>
        <h1>{register ? 'Luo tunnus' : 'Tervetuloa takaisin'}</h1>
        <p className="muted">{register ? 'Liity ryhmiin ja aloita keskustelu.' : 'Kirjaudu sisään nähdäksesi ryhmäsi.'}</p>
        <form onSubmit={submit}>
          <label>Käyttäjätunnus<input name="username" minLength="3" maxLength="30" autoComplete="username" required /></label>
          <label>Salasana<input name="password" type="password" minLength={register ? 10 : 1} maxLength="128" autoComplete={register ? 'new-password' : 'current-password'} required /></label>
          {error && <ErrorMessage>{error}</ErrorMessage>}
          <button className="button button-primary full-width" disabled={busy}>{busy ? 'Hetkinen…' : register ? 'Rekisteröidy' : 'Kirjaudu sisään'}</button>
        </form>
        <p className="auth-switch">{register ? 'Onko sinulla jo tunnus?' : 'Eikö sinulla ole vielä tunnusta?'} <Link to={register ? '/login' : '/register'}>{register ? 'Kirjaudu sisään' : 'Rekisteröidy'}</Link></p>
      </section>
    </main>
  );
}

function useLoad(loader, dependencies = []) {
  const [state, setState] = useState({ loading: true, error: '', data: null });
  const load = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: '' }));
    try {
      setState({ loading: false, error: '', data: await loader() });
    } catch (error) {
      setState({ loading: false, error: error.message, data: null });
    }
  // Loader dependencies are provided explicitly by each page.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencies);
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load };
}

function GroupsPage({ mine = false }) {
  const result = useLoad(async () => (await api(mine ? '/groups/mine' : '/groups')).groups, [mine]);
  const [message, setMessage] = useState('');
  const [joining, setJoining] = useState(null);
  async function requestJoin(groupId) {
    setJoining(groupId);
    setMessage('');
    try {
      await api(`/groups/${groupId}/requests`, { method: 'POST' });
      setMessage('Liittymispyyntö lähetetty.');
      await result.reload();
    } catch (error) { setMessage(error.message); }
    finally { setJoining(null); }
  }

  return <main className="page">
    <div className="page-heading">
      <div><span className="eyebrow">OMA YHTEISÖSI</span><h1>{mine ? 'Omat ryhmät' : 'Tutustu ryhmiin'}</h1><p className="muted">{mine ? 'Ryhmät, joiden jäsen olet.' : 'Löydä kiinnostava ryhmä ja osallistu keskusteluun.'}</p></div>
      <Link className="button button-primary" to="/groups/new">＋ Perusta ryhmä</Link>
    </div>
    {message && <ErrorMessage>{message}</ErrorMessage>}
    <LoadState {...result} empty="Ryhmät ovat vielä hiljaisia. Perusta ensimmäinen ryhmä!" />
    {!result.loading && !result.error && result.data?.length > 0 && <div className="group-grid">
      {result.data.map((group) => <article className="card group-card" key={group.id}>
        <div className="group-icon">{group.name.charAt(0).toUpperCase()}</div>
        <h2><Link to={`/groups/${group.id}`}>{group.name}</Link></h2>
        <p>{group.description || 'Ei kuvausta vielä.'}</p>
        <div className="card-meta">{group.member_count ?? (group.role === 'founder' ? 'Ylläpitäjä' : 'Jäsen')} {typeof group.member_count === 'number' ? 'jäsentä' : ''}</div>
        {group.is_member || mine
          ? <Link className="button button-secondary" to={`/groups/${group.id}/discussions`}>Avaa ryhmä</Link>
          : group.request_status === 'pending'
            ? <button className="button button-secondary" disabled>Liittymispyyntö odottaa</button>
            : <button className="button button-secondary" disabled={joining === group.id} onClick={() => requestJoin(group.id)}>{joining === group.id ? 'Lähetetään…' : 'Pyydä liittymistä'}</button>}
      </article>)}
    </div>}
  </main>;
}

function NewGroup() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  async function submit(event) {
    event.preventDefault();
    setBusy(true); setError('');
    const form = new FormData(event.currentTarget);
    try {
      const data = await api('/groups', { method: 'POST', body: JSON.stringify({ name: form.get('name'), description: form.get('description') }) });
      navigate(`/groups/${data.group.id}`);
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  return <FormPage title="Perusta uusi ryhmä" subtitle="Sinusta tulee ryhmän ylläpitäjä ja ensimmäinen jäsen." onSubmit={submit} error={error} busy={busy} button="Luo ryhmä">
    <label>Ryhmän nimi<input name="name" minLength="2" maxLength="80" required /></label>
    <label>Kuvaus<textarea name="description" maxLength="500" rows="4" placeholder="Mistä ryhmässä keskustellaan?" /></label>
  </FormPage>;
}

function GroupPage({ user }) {
  const { groupId } = useParams();
  const result = useLoad(async () => (await api(`/groups/${groupId}`)).group, [groupId]);
  const [message, setMessage] = useState('');
  async function join() {
    try { await api(`/groups/${groupId}/requests`, { method: 'POST' }); setMessage('Liittymispyyntö lähetetty.'); await result.reload(); }
    catch (error) { setMessage(error.message); }
  }
  if (result.loading || result.error || !result.data) return <main className="page"><LoadState {...result} /></main>;
  const group = result.data;
  return <main className="page narrow">
    <Link className="back-link" to="/">← Kaikki ryhmät</Link>
    <section className="card group-detail">
      <span className="eyebrow">RYHMÄ</span><h1>{group.name}</h1><p>{group.description || 'Ei kuvausta vielä.'}</p>
      <div className="detail-actions">
        {group.is_member
          ? <Link className="button button-primary" to={`/groups/${group.id}/discussions`}>Siirry keskusteluihin</Link>
          : group.request_status === 'pending'
            ? <span className="status-pill">Liittymispyyntö odottaa</span>
            : <button className="button button-primary" onClick={join}>Pyydä liittymistä</button>}
        {String(group.founder_id) === String(user.id) && <Link className="button button-secondary" to={`/groups/${group.id}/requests`}>Liittymispyynnöt</Link>}
      </div>
      {message && <ErrorMessage>{message}</ErrorMessage>}
    </section>
  </main>;
}

function DiscussionsPage() {
  const { groupId } = useParams();
  const result = useLoad(async () => {
    const [group, discussions] = await Promise.all([api(`/groups/${groupId}`), api(`/groups/${groupId}/discussions`)]);
    return { group: group.group, discussions: discussions.discussions };
  }, [groupId]);
  return <main className="page">
    <Link className="back-link" to={`/groups/${groupId}`}>← Ryhmän tiedot</Link>
    <div className="page-heading">
      <div><span className="eyebrow">RYHMÄN KESKUSTELUT</span><h1>{result.data?.group.name || 'Keskustelut'}</h1><p className="muted">Uusimmat keskustelut ensin.</p></div>
      <Link className="button button-primary" to={`/groups/${groupId}/discussions/new`}>＋ Aloita keskustelu</Link>
    </div>
    <LoadState {...result} empty="Ei keskusteluja vielä. Aloita keskustelu!" />
    {result.data?.discussions.length > 0 && <div className="discussion-list">
      {result.data.discussions.map((discussion) => <Link className="card discussion-card" to={`/discussions/${discussion.id}`} key={discussion.id}>
        <div className="discussion-top"><span className="eyebrow">{discussion.username}</span><time>{formatDate(discussion.created_at)}</time></div>
        <h2>{discussion.title}</h2><p>{discussion.body}</p>
        <span className="comment-count">{discussion.comment_count} kommenttia →</span>
      </Link>)}
    </div>}
  </main>;
}

function NewDiscussion() {
  const { groupId } = useParams();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    const form = new FormData(event.currentTarget);
    try {
      const data = await api(`/groups/${groupId}/discussions`, { method: 'POST', body: JSON.stringify({ title: form.get('title'), body: form.get('body') }) });
      navigate(`/discussions/${data.discussion.id}`);
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  return <FormPage title="Aloita keskustelu" subtitle="Kerro aiheesta, josta haluat keskustella." onSubmit={submit} error={error} busy={busy} button="Julkaise keskustelu">
    <label>Otsikko<input name="title" minLength="3" maxLength="160" required /></label>
    <label>Viesti<textarea name="body" minLength="1" maxLength="10000" rows="8" required /></label>
  </FormPage>;
}

function DiscussionPage({ user }) {
  const { discussionId } = useParams();
  const result = useLoad(async () => {
    const [discussion, comments] = await Promise.all([api(`/discussions/${discussionId}`), api(`/discussions/${discussionId}/comments`)]);
    return { discussion: discussion.discussion, comments: comments.comments };
  }, [discussionId]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      await api(`/discussions/${discussionId}/comments`, { method: 'POST', body: JSON.stringify({ body: form.get('body') }) });
      formElement.reset();
      await result.reload();
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  async function removeComment(commentId) {
    if (!window.confirm('Poistetaanko kommentti?')) return;
    try { await api(`/discussions/comments/${commentId}`, { method: 'DELETE' }); await result.reload(); }
    catch (failure) { setError(failure.message); }
  }
  if (result.loading || result.error || !result.data) return <main className="page"><LoadState {...result} /></main>;
  const { discussion, comments } = result.data;
  return <main className="page narrow">
    <Link className="back-link" to={`/groups/${discussion.group_id}/discussions`}>← Keskustelulistaan</Link>
    <article className="card original-post">
      <div className="discussion-top"><span className="eyebrow">{discussion.username}</span><time>{formatDate(discussion.created_at)}</time></div>
      <div className="post-heading"><h1>{discussion.title}</h1>{String(discussion.founder_id) === String(user.id) && <button className="text-button danger" onClick={async () => {
        if (!window.confirm('Poistetaanko keskustelu ja kaikki sen kommentit?')) return;
        try { await api(`/discussions/${discussion.id}`, { method: 'DELETE' }); window.location.assign(`/groups/${discussion.group_id}/discussions`); }
        catch (failure) { setError(failure.message); }
      }}>Poista keskustelu</button>}</div><p className="post-body">{discussion.body}</p>
    </article>
    <section className="comments-section">
      <h2>Kommentit <span className="muted">({comments.length})</span></h2>
      {comments.map((comment) => <article className="card comment-card" key={comment.id}>
        <div className="discussion-top"><span className="eyebrow">{comment.username}</span><time>{formatDate(comment.created_at)}</time></div>
        <p>{comment.body}</p>
        {(String(comment.author_id) === String(user.id) || String(discussion.founder_id) === String(user.id)) && <button className="text-button danger" onClick={() => removeComment(comment.id)}>{String(comment.author_id) === String(user.id) ? 'Poista oma kommentti' : 'Poista kommentti'}</button>}
      </article>)}
      {!comments.length && <p className="muted">Ei kommentteja vielä. Aloita keskustelu!</p>}
    </section>
    <form className="card comment-form" onSubmit={submit}>
      <label>Lisää kommentti<textarea name="body" maxLength="5000" rows="3" required placeholder="Kirjoita kommenttisi…" /></label>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <button className="button button-primary" disabled={busy}>{busy ? 'Lähetetään…' : 'Lähetä kommentti'}</button>
    </form>
  </main>;
}

function RequestsPage() {
  const { groupId } = useParams();
  const result = useLoad(async () => (await api(`/groups/${groupId}/requests`)).requests, [groupId]);
  const [message, setMessage] = useState('');
  async function decide(requestId, decision) {
    setMessage('');
    try {
      await api(`/groups/${groupId}/requests/${requestId}`, { method: 'PATCH', body: JSON.stringify({ decision }) });
      setMessage(decision === 'approved' ? 'Liittymispyyntö hyväksyttiin.' : 'Liittymispyyntö hylättiin.');
      await result.reload();
    } catch (error) { setMessage(error.message); }
  }
  return <main className="page narrow">
    <Link className="back-link" to={`/groups/${groupId}`}>← Ryhmän tietoihin</Link>
    <div className="page-heading"><div><span className="eyebrow">YLLÄPITO</span><h1>Liittymispyynnöt</h1><p className="muted">Hyväksy tai hylkää ryhmään haluavat.</p></div></div>
    {message && <div className="notice inline-notice">{message}</div>}
    <LoadState {...result} empty="Ei käsiteltäviä liittymispyyntöjä." />
    <div className="request-list">{result.data?.map((item) => <article className="card request-card" key={item.id}>
      <div><strong>{item.username}</strong><span className="muted">Pyydetty {formatDate(item.created_at)}</span></div>
      <div className="button-row">
        <button className="button button-primary" onClick={() => decide(item.id, 'approved')}>Hyväksy</button>
        <button className="button button-secondary" onClick={() => decide(item.id, 'rejected')}>Hylkää</button>
      </div>
    </article>)}</div>
  </main>;
}

function FormPage({ title, subtitle, onSubmit, error, busy, button, children }) {
  return <main className="page narrow">
    <Link className="back-link" to="/">← Takaisin ryhmiin</Link>
    <section className="card form-card"><span className="eyebrow">RYHMÄKESKUSTELU</span><h1>{title}</h1><p className="muted">{subtitle}</p>
      <form onSubmit={onSubmit}>{children}{error && <ErrorMessage>{error}</ErrorMessage>}<button className="button button-primary" disabled={busy}>{busy ? 'Tallennetaan…' : button}</button></form>
    </section>
  </main>;
}

function LoadState({ loading, error, data, empty }) {
  if (loading) return <div className="loading-state">Ladataan…</div>;
  if (error) return <ErrorMessage>{error}</ErrorMessage>;
  if (empty && Array.isArray(data) && data.length === 0) return <div className="empty-state">{empty}</div>;
  if (empty && data?.discussions?.length === 0) return <div className="empty-state">{empty}</div>;
  return null;
}

function ErrorMessage({ children }) {
  return <div className="error-message" role="alert">{children}</div>;
}

function formatDate(value) {
  return new Intl.DateTimeFormat('fi-FI', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

export default App;
