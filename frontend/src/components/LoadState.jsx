import ErrorMessage from './ErrorMessage.jsx';

function LoadState({ loading, error, data, empty }) {
  if (loading) return <div className="loading-state">Ladataan…</div>;
  if (error) return <ErrorMessage>{error}</ErrorMessage>;
  if (empty && Array.isArray(data) && data.length === 0) return <div className="empty-state">{empty}</div>;
  if (empty && data?.discussions?.length === 0) return <div className="empty-state">{empty}</div>;
  return null;
}

export default LoadState;
