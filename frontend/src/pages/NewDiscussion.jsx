import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import FormPage from '../components/FormPage.jsx';
import { api } from '../api.js';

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

export default NewDiscussion;
