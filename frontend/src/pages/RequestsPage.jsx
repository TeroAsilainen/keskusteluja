import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import LoadState from '../components/LoadState.jsx';
import useLoad from '../hooks/useLoad.js';
import { api } from '../api.js';
import { formatDate } from '../utils/formatDate.js';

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

export default RequestsPage;
