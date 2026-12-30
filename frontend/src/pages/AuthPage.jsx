import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { api } from '../api.js';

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

export default AuthPage;
