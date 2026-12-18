import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { createEvent, loadEvent, loadEventOptions, updateEvent } from '../api/content.js';
import StandalonePage from '../components/StandalonePage.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';

const initial = { authorKey: '', title: '', slug: '', description: '', posterPath: '', startsAt: '', endsAt: '', cityId: '', venueId: '', artistIds: [], ticketUrl: '', priceMin: '', priceMax: '', ageRestriction: '18+', eventStatus: 'SCHEDULED' };

export default function EventEditorPage() {
  const { slug } = useParams();
  const editing = Boolean(slug);
  const { token, user, loading } = useAuth();
  const navigate = useNavigate();
  const [options, setOptions] = useState({ cities: [], venues: [], artists: [], authors: [] });
  const [form, setForm] = useState(initial);
  const [status, setStatus] = useState({ loading: true, saving: false, error: '' });

  useEffect(() => {
    if (!token) return;
    Promise.all([loadEventOptions(token), editing ? loadEvent(slug, token) : null]).then(([value, existing]) => {
      if (existing && !existing.canManage) throw new Error('Нет права управлять этим мероприятием');
      setOptions(value); setForm((current) => ({
        ...current,
        authorKey: value.authors[0] ? `${value.authors[0].type}:${value.authors[0].id || ''}` : '',
        cityId: existing?.citySlug ? value.cities.find((city) => city.slug === existing.citySlug)?.id || '' : value.cities[0]?.id || '',
        venueId: existing?.venueId || value.venues.find((venue) => venue.cityId === value.cities[0]?.id)?.id || '',
        ...(existing ? {
          id: existing.id, title: existing.title, slug: existing.slug, description: existing.description, posterPath: existing.image || '',
          startsAt: new Date(existing.startsAt).toISOString().slice(0, 16), endsAt: existing.endsAt ? new Date(existing.endsAt).toISOString().slice(0, 16) : '',
          artistIds: existing.artists.map((artist) => artist.id), ticketUrl: existing.ticketUrl, priceMin: existing.priceMin ?? '', priceMax: existing.priceMax ?? '', ageRestriction: existing.age || '', eventStatus: existing.eventStatus,
        } : {}),
      }));
      setStatus({ loading: false, saving: false, error: '' });
    }).catch((error) => setStatus({ loading: false, saving: false, error: error.message }));
  }, [editing, slug, token]);

  const venues = useMemo(() => options.venues.filter((venue) => venue.cityId === form.cityId), [form.cityId, options.venues]);
  if (!loading && !user) return <Navigate to="/login" replace state={{ from: editing ? `/events/${slug}/edit` : '/events/new' }} />;
  const field = (name) => ({ value: form[name], onChange: (event) => setForm((value) => ({ ...value, [name]: event.target.value })) });
  const save = async (event) => {
    event.preventDefault(); setStatus((value) => ({ ...value, saving: true, error: '' }));
    const [type, authorId] = form.authorKey.split(':');
    try {
      const input = {
        ...(!editing ? { author: { type, ...(authorId ? { id: authorId } : {}) }, slug: form.slug } : { eventStatus: form.eventStatus }), title: form.title, description: form.description,
        posterPath: form.posterPath || null, startsAt: new Date(form.startsAt).toISOString(), endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
        cityId: form.cityId, venueId: form.venueId, artistIds: form.artistIds, ticketUrl: form.ticketUrl,
        priceMin: form.priceMin === '' ? null : Number(form.priceMin), priceMax: form.priceMax === '' ? null : Number(form.priceMax), ageRestriction: form.ageRestriction || null,
      };
      const saved = editing ? await updateEvent(form.id, input, token) : await createEvent(input, token);
      navigate(saved.moderationStatus === 'APPROVED' ? `/events/${saved.slug}` : '/profile');
    } catch (error) { setStatus((value) => ({ ...value, saving: false, error: error.message })); }
  };

  return <StandalonePage title={editing ? 'Управление мероприятием' : 'Новое мероприятие'} eyebrow="Афиша">
    {status.loading ? <div className="empty-state">Загружаем редактор…</div> : !options.authors.length ? <div className="empty-state"><h2>Создание недоступно</h2><p>Нужен подтверждённый артист или подходящее сообщество.</p></div> : <form className="editor-form" onSubmit={save}>
      {status.error && <div className="error-state">{status.error}</div>}
      {!editing && <label>Организатор<select {...field('authorKey')}>{options.authors.map((author) => <option value={`${author.type}:${author.id || ''}`} key={`${author.type}:${author.id || ''}`}>{author.name}</option>)}</select></label>}
      <div className="form-grid"><label>Название<input {...field('title')} required /></label>{!editing && <label>Адрес страницы<input {...field('slug')} pattern="[a-z0-9-]+" required /></label>}</div>
      <label>Описание<textarea {...field('description')} rows="7" required /></label>
      <label>Путь к афише<input {...field('posterPath')} placeholder="/media/events/poster.jpg" /></label>
      <div className="form-grid"><label>Начало<input type="datetime-local" {...field('startsAt')} required /></label><label>Окончание<input type="datetime-local" {...field('endsAt')} /></label></div>
      <div className="form-grid"><label>Город<select {...field('cityId')} onChange={(event) => { const cityId = event.target.value; setForm((value) => ({ ...value, cityId, venueId: options.venues.find((venue) => venue.cityId === cityId)?.id || '' })); }}>{options.cities.map((city) => <option key={city.id} value={city.id}>{city.name}</option>)}</select></label><label>Площадка<select {...field('venueId')}>{venues.map((venue) => <option key={venue.id} value={venue.id}>{venue.name}</option>)}</select></label></div>
      <fieldset><legend>Участники</legend><div className="checkbox-grid">{options.artists.map((artist) => <label key={artist.id}><input type="checkbox" checked={form.artistIds.includes(artist.id)} onChange={() => setForm((value) => ({ ...value, artistIds: value.artistIds.includes(artist.id) ? value.artistIds.filter((id) => id !== artist.id) : [...value.artistIds, artist.id] }))} /> {artist.name}</label>)}</div></fieldset>
      <label>Ссылка на билеты<input type="url" {...field('ticketUrl')} required /></label>
      <div className="form-grid form-grid--three"><label>Цена от<input type="number" min="0" {...field('priceMin')} /></label><label>Цена до<input type="number" min="0" {...field('priceMax')} /></label><label>Возраст<input {...field('ageRestriction')} /></label></div>
      {editing && <label>Статус<select {...field('eventStatus')}><option value="SCHEDULED">Запланировано</option><option value="POSTPONED">Перенесено</option><option value="CANCELLED">Отменено</option></select></label>}
      <p className="form-note">{editing ? 'Изменение даты, площадки или состава участников может потребовать повторной модерации.' : 'После отправки мероприятие появится в афише только после модерации.'}</p>
      <button className="primary-button" disabled={status.saving}>{status.saving ? 'Сохраняем…' : editing ? 'Сохранить изменения' : 'Отправить на модерацию'}</button>
    </form>}
  </StandalonePage>;
}
