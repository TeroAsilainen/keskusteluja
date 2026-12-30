import { useState } from 'react';
import { Link } from 'react-router-dom';
import ErrorMessage from '../components/ErrorMessage.jsx';
import LoadState from '../components/LoadState.jsx';
import useLoad from '../hooks/useLoad.js';
import { api } from '../api.js';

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

export default GroupsPage;
