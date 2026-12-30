import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ErrorMessage from '../components/ErrorMessage.jsx';
import LoadState from '../components/LoadState.jsx';
import useLoad from '../hooks/useLoad.js';
import { api } from '../api.js';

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

export default GroupPage;
