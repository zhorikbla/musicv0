import { BadgeCheck, CalendarDays, Music2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { loadArtist, loadCommunity } from '../api/content.js';
import { updateSubscription } from '../api/subscriptions.js';
import ContentPostCard from '../components/ContentPostCard.jsx';
import StandalonePage from '../components/StandalonePage.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePostActions } from '../hooks/usePostActions.js';

export default function EntityPage({ type }) {
  const { slug } = useParams();
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [entity, setEntity] = useState(null);
  const [posts, setPosts] = useState([]);
  const [mentions, setMentions] = useState([]);
  const [tab, setTab] = useState('posts');
  const [state, setState] = useState({ loading: true, error: '' });
  const { onReaction, onBookmark } = usePostActions(tab === 'mentions' ? setMentions : setPosts);

  useEffect(() => {
    const controller = new AbortController();
    setState({ loading: true, error: '' });
    const loader = type === 'artist' ? loadArtist : loadCommunity;
    loader(slug, token, controller.signal).then((value) => {
      setEntity(value); setPosts(value.posts || []); setMentions(value.mentions || []);
      setState({ loading: false, error: '' });
    }).catch((error) => { if (error.name !== 'AbortError') setState({ loading: false, error: error.message }); });
    return () => controller.abort();
  }, [slug, token, type]);

  const toggleSubscription = useCallback(async () => {
    if (!user) { navigate('/login', { state: { from: location.pathname } }); return; }
    const previous = entity.subscribed;
    setEntity((value) => ({ ...value, subscribed: !previous, followers: value.followers + (previous ? -1 : 1) }));
    try {
      await updateSubscription({ type: type === 'artist' ? 'Артист' : 'Сообщество', databaseId: entity.id }, !previous, token);
    } catch (error) {
      setEntity((value) => ({ ...value, subscribed: previous, followers: value.followers + (previous ? 1 : -1) }));
    }
  }, [entity, navigate, token, type, user]);

  const tabs = useMemo(() => type === 'artist'
    ? [['posts', 'Публикации'], ['mentions', 'Упоминания'], ['events', 'Концерты']]
    : [['posts', 'Публикации'], ['events', 'Мероприятия']], [type]);

  if (state.loading) return <StandalonePage title="Загрузка…"><div className="empty-state"><Music2 size={30} /><p>Загружаем карточку</p></div></StandalonePage>;
  if (state.error || !entity) return <StandalonePage title="Не найдено"><div className="error-state">{state.error || 'Карточка не найдена'}</div></StandalonePage>;
  const visiblePosts = tab === 'mentions' ? mentions : posts;

  return (
    <StandalonePage title={entity.name} eyebrow={type === 'artist' ? 'Артист' : 'Сообщество'}>
      <section className="entity-profile">
        <div className="entity-profile__cover" style={entity.coverPath ? { backgroundImage: `url(${entity.coverPath})` } : undefined} />
        <div className="entity-profile__main">
          <div className="entity-profile__avatar">{entity.avatarPath ? <img src={entity.avatarPath} alt="" /> : entity.name.slice(0, 2).toUpperCase()}</div>
          <div><h2>{entity.name} {entity.isVerified && <BadgeCheck size={19} />}</h2><p>{entity.bio || entity.description || 'Информация скоро появится.'}</p><small>{entity.followers} подписчиков</small></div>
          <button className={`subscribe-button ${entity.subscribed ? 'subscribe-button--active' : ''}`} type="button" onClick={toggleSubscription}>{entity.subscribed ? 'Вы подписаны' : 'Подписаться'}</button>
        </div>
      </section>
      <div className="entity-tabs">{tabs.map(([id, label]) => <button className={tab === id ? 'active' : ''} type="button" key={id} onClick={() => setTab(id)}>{label}</button>)}</div>
      {tab !== 'events' ? <div className="entity-feed">
        {visiblePosts.length ? visiblePosts.map((post) => <ContentPostCard key={post.id} post={post} onReaction={onReaction} onBookmark={onBookmark} />) : <div className="empty-state"><Music2 size={30} /><h2>Пока пусто</h2><p>Здесь появятся публикации.</p></div>}
      </div> : <div className="event-list-compact">
        {entity.events?.length ? entity.events.map((event) => <button type="button" key={event.id} onClick={() => navigate(`/events/${event.slug}`)}><img src={event.image} alt="" /><span><strong>{event.title}</strong><small><CalendarDays size={14} /> {event.date} · {event.venue}</small></span></button>) : <div className="empty-state"><CalendarDays size={30} /><p>Мероприятий пока нет.</p></div>}
      </div>}
    </StandalonePage>
  );
}
