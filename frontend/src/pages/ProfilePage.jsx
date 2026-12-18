import { Bookmark, CalendarDays, LogOut, Save, ShieldCheck, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { changePassword, loadProfile, submitArtistVerification, submitCommunityRequest, updateOwnCommunity, updateProfile } from '../api/account.js';
import StandalonePage from '../components/StandalonePage.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { attendanceStatusLabel, eventStatusLabel } from '../utils/statusLabels.js';

const communityTypes = [['FAN_PUBLIC', 'Фан-паблик'], ['NEWS_OUTLET', 'Издание'], ['VENUE', 'Площадка'], ['MUSIC_COLLECTIVE', 'Музыкальный коллектив'], ['LABEL', 'Лейбл'], ['EVENT_ORGANIZER', 'Организатор']];

export default function ProfilePage() {
  const { token, user, loading, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [tab, setTab] = useState('account');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [account, setAccount] = useState({ username: '', bio: '', avatarPath: '' });
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '' });
  const [artist, setArtist] = useState({ requestedName: '', artistId: '', bio: '', url: '' });
  const [community, setCommunity] = useState({ requestedName: '', requestedSlug: '', description: '', type: 'FAN_PUBLIC' });

  const reload = () => loadProfile(token).then((value) => {
    setProfile(value); setAccount({ username: value.username, bio: value.bio || '', avatarPath: value.avatarPath || '' });
    if (value.ownedCommunity) setCommunity((current) => ({ ...current, description: value.ownedCommunity.description || '' }));
  });
  useEffect(() => { if (token) reload().catch((reason) => setError(reason.message)); }, [token]);
  if (!loading && !user) return <Navigate to="/login" replace state={{ from: '/profile' }} />;
  if (!profile) return <StandalonePage title="Профиль"><div className="empty-state">Загружаем профиль…</div></StandalonePage>;

  const execute = async (operation, success) => {
    setError(''); setMessage('');
    try { await operation(); setMessage(success); await reload(); await refreshUser(); } catch (reason) { setError(reason.message); }
  };

  return <StandalonePage title={`@${profile.username}`} eyebrow={profile.role === 'ADMIN' ? 'Администратор' : 'Аккаунт'} wide>
    <div className="profile-layout">
      <aside className="profile-tabs">
        {[['account', 'Профиль'], ['subscriptions', 'Подписки'], ['bookmarks', 'Закладки'], ['events', 'Мероприятия'], ['requests', 'Заявки']].map(([id, label]) => <button className={tab === id ? 'active' : ''} type="button" key={id} onClick={() => setTab(id)}>{label}</button>)}
        {profile.role === 'ADMIN' && <button type="button" onClick={() => navigate('/admin')}><ShieldCheck size={17} /> Админ-панель</button>}
        <button type="button" onClick={() => { logout(); navigate('/'); }}><LogOut size={17} /> Выйти</button>
      </aside>
      <div className="profile-content">
        {(message || error) && <div className={error ? 'error-state' : 'success-state'}>{error || message}</div>}
        {tab === 'account' && <>
          <section className="form-card"><h2><UserRound size={20} /> Личные данные</h2><form className="editor-form" onSubmit={(event) => { event.preventDefault(); execute(() => updateProfile({ ...account, avatarPath: account.avatarPath || null }, token), 'Профиль сохранён'); }}>
            <label>Username<input value={account.username} onChange={(event) => setAccount({ ...account, username: event.target.value })} /></label>
            <label>О себе<textarea rows="4" value={account.bio} onChange={(event) => setAccount({ ...account, bio: event.target.value })} /></label>
            <label>Аватар из проекта<input value={account.avatarPath} onChange={(event) => setAccount({ ...account, avatarPath: event.target.value })} placeholder="/media/artists/..." /></label>
            <button className="primary-button"><Save size={16} /> Сохранить</button>
          </form></section>
          <section className="form-card"><h2>Изменить пароль</h2><form className="editor-form" onSubmit={(event) => { event.preventDefault(); execute(() => changePassword(password, token), 'Пароль изменён'); setPassword({ currentPassword: '', newPassword: '' }); }}>
            <label>Текущий пароль<input type="password" value={password.currentPassword} onChange={(event) => setPassword({ ...password, currentPassword: event.target.value })} required /></label>
            <label>Новый пароль<input type="password" minLength="8" value={password.newPassword} onChange={(event) => setPassword({ ...password, newPassword: event.target.value })} required /></label>
            <button className="primary-button">Изменить пароль</button>
          </form></section>
          {profile.ownedCommunity && <section className="form-card"><h2>Моё сообщество</h2><form className="editor-form" onSubmit={(event) => { event.preventDefault(); execute(() => updateOwnCommunity({ description: community.description }, token), 'Сообщество обновлено'); }}><label>Описание<textarea rows="4" value={community.description} onChange={(event) => setCommunity({ ...community, description: event.target.value })} placeholder="Новое описание" /></label><button className="primary-button">Сохранить сообщество</button></form></section>}
        </>}
        {tab === 'subscriptions' && <section className="list-card"><h2>Подписки</h2>{[...profile.artistSubscriptions.map(({ artist: item }) => ({ ...item, route: 'artists' })), ...profile.communitySubscriptions.map(({ community: item }) => ({ ...item, route: 'communities' }))].map((item) => <button type="button" key={item.id} onClick={() => navigate(`/${item.route}/${item.slug}`)}>{item.avatarPath ? <img src={item.avatarPath} alt="" /> : <UserRound />}<span><strong>{item.name}</strong><small>{item.route === 'artists' ? 'Артист' : 'Сообщество'}</small></span></button>)}</section>}
        {tab === 'bookmarks' && <section className="list-card"><h2><Bookmark size={20} /> Сохранённые публикации</h2>{profile.bookmarks.length ? profile.bookmarks.map(({ post }) => <button type="button" key={post.id} onClick={() => navigate(`/posts/${post.id}`)}><span><strong>{post.title}</strong><small>{post.category}</small></span></button>) : <p>Закладок пока нет.</p>}</section>}
        {tab === 'events' && <section className="list-card"><h2><CalendarDays size={20} /> История мероприятий</h2>{profile.eventAttendances.length ? profile.eventAttendances.map(({ event, status }) => <button type="button" key={event.id} onClick={() => navigate(`/events/${event.slug}`)}>{event.posterPath && <img src={event.posterPath} alt="" />}<span><strong>{event.title}</strong><small>{attendanceStatusLabel(status)} · {eventStatusLabel(event.eventStatus)} · {new Date(event.startsAt).toLocaleDateString('ru-RU')}</small></span></button>) : <p>Вы ещё не отмечали мероприятия.</p>}</section>}
        {tab === 'requests' && <div className="requests-grid">
          {!profile.artist && <section className="form-card"><h2>Стать артистом</h2><form className="editor-form" onSubmit={(event) => { event.preventDefault(); execute(() => submitArtistVerification({ requestedName: artist.requestedName, artistId: artist.artistId || undefined, bio: artist.bio || undefined, links: artist.url ? [{ platform: 'LINK', url: artist.url }] : [] }, token), 'Заявка артиста отправлена'); }}><label>Сценическое имя<input value={artist.requestedName} onChange={(event) => setArtist({ ...artist, requestedName: event.target.value })} required /></label><label>О себе<textarea value={artist.bio} onChange={(event) => setArtist({ ...artist, bio: event.target.value })} /></label><label>Ссылка на страницу артиста<input type="url" value={artist.url} onChange={(event) => setArtist({ ...artist, url: event.target.value })} placeholder="https://…" /></label><button className="primary-button">Отправить</button></form></section>}
          {!profile.ownedCommunity && <section className="form-card"><h2>Создать сообщество</h2><form className="editor-form" onSubmit={(event) => { event.preventDefault(); execute(() => submitCommunityRequest(community, token), 'Заявка сообщества отправлена'); }}><label>Название<input value={community.requestedName} onChange={(event) => setCommunity({ ...community, requestedName: event.target.value })} required /></label><label>Адрес<input value={community.requestedSlug} pattern="[a-z0-9-]+" onChange={(event) => setCommunity({ ...community, requestedSlug: event.target.value })} required /></label><label>Тип<select value={community.type} onChange={(event) => setCommunity({ ...community, type: event.target.value })}>{communityTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label>Описание<textarea value={community.description} onChange={(event) => setCommunity({ ...community, description: event.target.value })} required /></label><button className="primary-button">Отправить</button></form></section>}
          {profile.artist && <div className="success-state">К аккаунту привязан артист {profile.artist.name}.</div>}{profile.ownedCommunity && <div className="success-state">Вы владелец сообщества {profile.ownedCommunity.name}.</div>}
        </div>}
      </div>
    </div>
  </StandalonePage>;
}
