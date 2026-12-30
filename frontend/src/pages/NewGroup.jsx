import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import FormPage from '../components/FormPage.jsx';
import { api } from '../api.js';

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

export default NewGroup;
