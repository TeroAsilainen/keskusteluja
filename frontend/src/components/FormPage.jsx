import { Link } from 'react-router-dom';
import ErrorMessage from './ErrorMessage.jsx';

function FormPage({ title, subtitle, onSubmit, error, busy, button, children }) {
  return <main className="page narrow">
    <Link className="back-link" to="/">← Takaisin ryhmiin</Link>
    <section className="card form-card"><span className="eyebrow">RYHMÄKESKUSTELU</span><h1>{title}</h1><p className="muted">{subtitle}</p>
      <form onSubmit={onSubmit}>{children}{error && <ErrorMessage>{error}</ErrorMessage>}<button className="button button-primary" disabled={busy}>{busy ? 'Tallennetaan…' : button}</button></form>
    </section>
  </main>;
}

export default FormPage;
