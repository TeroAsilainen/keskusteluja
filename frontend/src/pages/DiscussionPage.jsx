import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ErrorMessage from '../components/ErrorMessage.jsx';
import LoadState from '../components/LoadState.jsx';
import useLoad from '../hooks/useLoad.js';
import { api } from '../api.js';
import { formatDate } from '../utils/formatDate.js';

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

export default DiscussionPage;
