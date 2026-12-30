import { Link, useParams } from 'react-router-dom';
import LoadState from '../components/LoadState.jsx';
import useLoad from '../hooks/useLoad.js';
import { api } from '../api.js';
import { formatDate } from '../utils/formatDate.js';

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

export default DiscussionsPage;
