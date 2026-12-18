import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Plus, Search, X } from 'lucide-react';
import { createPost, loadPost, loadPostAuthors, updatePost } from '../api/content.js';
import { apiRequest } from '../api/client.js';
import StandalonePage from '../components/StandalonePage.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';

const emptyForm = { authorKey: '', category: 'NEWS', title: '', body: '', sourceUrl: '', eventUrl: '', mentions: [], media: '', reactions: ['Завоз', 'Некстап', 'Мимо'] };

export default function PostEditorPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const { token, user, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyForm);
  const [authors, setAuthors] = useState([]);
  const [artistQuery, setArtistQuery] = useState('');
  const [artistResults, setArtistResults] = useState([]);
  const [selectedArtists, setSelectedArtists] = useState([]);
  const [artistSearchState, setArtistSearchState] = useState('idle');
  const [reactionDraft, setReactionDraft] = useState('');
  const [status, setStatus] = useState({ loading: true, saving: false, error: '' });

  useEffect(() => {
    if (!token) return;
    Promise.all([loadPostAuthors(token), editing ? loadPost(id, token) : null])
      .then(([availableAuthors, post]) => {
        setAuthors(availableAuthors);
        setSelectedArtists(post?.mentions || []);
        setForm((current) => ({
          ...current,
          authorKey: availableAuthors[0] ? `${availableAuthors[0].type}:${availableAuthors[0].id || ''}` : '',
          ...(post ? { category: post.category, title: post.title, body: post.body, sourceUrl: post.sourceUrl || '', eventUrl: post.eventUrl || '', mentions: post.mentions.map((item) => item.databaseId), media: post.media.map((item) => `${item.type}:${item.path}`).join('\n') } : {}),
        }));
        setStatus({ loading: false, saving: false, error: '' });
      }).catch((error) => setStatus({ loading: false, saving: false, error: error.message }));
  }, [editing, id, token]);

  useEffect(() => {
    const query = artistQuery.trim();
    if (!query) { setArtistResults([]); setArtistSearchState('idle'); return undefined; }
    const controller = new AbortController();
    setArtistSearchState('loading');
    const timer = window.setTimeout(() => {
      apiRequest(`/artists?q=${encodeURIComponent(query)}&limit=8`, { signal: controller.signal })
        .then((payload) => {
          setArtistResults(payload.data.filter((artist) => !form.mentions.includes(artist.id)));
          setArtistSearchState('ready');
        })
        .catch((error) => { if (error.name !== 'AbortError') setArtistSearchState('error'); });
    }, 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [artistQuery, form.mentions]);

  const media = useMemo(() => form.media.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
    const separator = line.indexOf(':');
    return { type: line.slice(0, separator).toUpperCase(), path: line.slice(separator + 1) };
  }), [form.media]);

  if (!loading && !user) return <Navigate to="/login" replace state={{ from: editing ? `/posts/${id}/edit` : '/posts/new' }} />;
  const save = async (event) => {
    event.preventDefault(); setStatus((value) => ({ ...value, saving: true, error: '' }));
    const [type, authorId] = form.authorKey.split(':');
    const input = {
      category: form.category, title: form.title, body: form.body,
      sourceUrl: form.sourceUrl || null, eventUrl: form.eventUrl || null,
      mentionedArtistIds: form.mentions, media,
      ...(!editing ? { author: { type, ...(authorId ? { id: authorId } : {}) }, ...(form.reactions.length ? { reactionLabels: form.reactions } : {}) } : {}),
    };
    try {
      const post = editing ? await updatePost(id, input, token) : await createPost(input, token);
      navigate(`/posts/${post.id}`);
    } catch (error) { setStatus((value) => ({ ...value, saving: false, error: error.message })); }
  };
  const field = (name) => ({ value: form[name], onChange: (event) => setForm((value) => ({ ...value, [name]: event.target.value })) });
  const selectArtist = (artist) => {
    setForm((value) => ({ ...value, mentions: [...value.mentions, artist.id] }));
    setSelectedArtists((items) => [...items, { id: artist.slug, databaseId: artist.id, title: artist.name }]);
    setArtistQuery(''); setArtistResults([]);
  };
  const removeArtist = (artistId) => {
    setForm((value) => ({ ...value, mentions: value.mentions.filter((id) => id !== artistId) }));
    setSelectedArtists((items) => items.filter((artist) => artist.databaseId !== artistId));
  };
  const addReaction = () => {
    const label = reactionDraft.trim();
    if (!label || form.reactions.length >= 5 || form.reactions.some((item) => item.toLocaleLowerCase('ru') === label.toLocaleLowerCase('ru'))) return;
    setForm((value) => ({ ...value, reactions: [...value.reactions, label] }));
    setReactionDraft('');
  };
  const removeReactionLabel = (label) => setForm((value) => ({ ...value, reactions: value.reactions.filter((item) => item !== label) }));

  return <StandalonePage title={editing ? 'Редактировать публикацию' : 'Новая публикация'} eyebrow="Редактор">
    {status.loading ? <div className="empty-state">Загружаем редактор…</div> : !authors.length ? <div className="empty-state"><h2>Публикация недоступна</h2><p>Публиковать могут администраторы, верифицированные артисты и владельцы сообществ.</p></div> : <form className="editor-form" onSubmit={save}>
      {status.error && <div className="error-state">{status.error}</div>}
      {!editing && <label>Автор<select {...field('authorKey')} required>{authors.map((author) => <option key={`${author.type}:${author.id || ''}`} value={`${author.type}:${author.id || ''}`}>{author.name}</option>)}</select></label>}
      <label>Категория<select {...field('category')}><option value="NEWS">Новости</option><option value="RELEASE">Релизы</option><option value="ANNOUNCEMENT">Анонсы</option></select></label>
      <label>Заголовок<input {...field('title')} minLength="2" maxLength="180" required /></label>
      <label>Текст<textarea {...field('body')} rows="9" required /></label>
      <div className="form-grid"><label>Источник<input type="url" {...field('sourceUrl')} placeholder="https://…" /></label><label>Ссылка на событие<input {...field('eventUrl')} placeholder="https://… или внутренний путь" /></label></div>
      <fieldset className="artist-mention-field"><legend>Упоминания артистов</legend>
        <div className="artist-search"><Search size={18} /><input value={artistQuery} onChange={(event) => setArtistQuery(event.target.value)} placeholder="Начните вводить имя артиста" aria-label="Поиск артиста для упоминания" /></div>
        {artistQuery.trim() && <div className="artist-search-results">{artistSearchState === 'loading' ? <p>Ищем…</p> : artistSearchState === 'error' ? <p>Не удалось выполнить поиск</p> : artistResults.length ? artistResults.map((artist) => <button type="button" key={artist.id} onClick={() => selectArtist(artist)}><span>{artist.avatarPath ? <img src={artist.avatarPath} alt="" /> : artist.name.slice(0, 2)}</span><strong>{artist.name}</strong><small>@{artist.slug}</small></button>) : <p>Артисты не найдены</p>}</div>}
        {selectedArtists.length > 0 && <div className="selected-artist-list">{selectedArtists.map((artist) => <span key={artist.databaseId}><strong>@{artist.title}</strong><button type="button" onClick={() => removeArtist(artist.databaseId)} aria-label={`Убрать ${artist.title}`}><X size={15} /></button></span>)}</div>}
      </fieldset>
      <label>Медиа из проекта <small>по строке в формате IMAGE:/media/... или VIDEO:/media/...</small><textarea {...field('media')} rows="4" placeholder="IMAGE:/media/posts/images/example.jpg" /></label>
      {!editing && <fieldset className="reaction-builder"><legend>Реакции</legend><div className="reaction-builder__items">
        <div className="reaction-builder__add"><Plus size={17} /><input value={reactionDraft} onChange={(event) => setReactionDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addReaction(); } }} maxLength="25" placeholder={form.reactions.length >= 5 ? 'Лимит 5' : 'Новая реакция'} disabled={form.reactions.length >= 5} /><button type="button" onClick={addReaction} disabled={!reactionDraft.trim() || form.reactions.length >= 5}>Добавить</button></div>
        {form.reactions.map((reaction) => <span className="reaction-builder__chip" key={reaction}>{reaction}<button type="button" onClick={() => removeReactionLabel(reaction)} aria-label={`Удалить реакцию ${reaction}`}><X size={14} /></button></span>)}
      </div><small>{form.reactions.length}/5 · до 25 символов. Если удалить все, будут использованы стандартные реакции.</small></fieldset>}
      {editing && <p className="form-note">Варианты реакций после публикации не изменяются.</p>}
      <button className="primary-button" type="submit" disabled={status.saving}>{status.saving ? 'Сохраняем…' : editing ? 'Сохранить' : 'Опубликовать'}</button>
    </form>}
  </StandalonePage>;
}
