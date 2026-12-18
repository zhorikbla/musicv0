import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  BadgeCheck, Bell, Bookmark, CalendarDays, ChartNoAxesColumnIncreasing,
  CircleUserRound, House, Images, Map as MapIcon, MapPin, Moon,
  MoreHorizontal, Music2, Search, ShieldCheck, Sun, UserRound, Zap,
} from 'lucide-react';
import EventMap from '../components/EventMap.jsx';
import FanModeBurst from '../components/FanModeBurst.jsx';
import PostSource from '../components/PostSource.jsx';
import { fallbackHomeData, loadHomeData } from '../api/home.js';
import { updateSubscription } from '../api/subscriptions.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { loadBookmarks, loadEvents, loadPosts, removeReaction, saveBookmark, saveReaction, searchContent } from '../api/content.js';
import { loadNotifications, readAllNotifications } from '../api/account.js';

const navigation = [
  { id: 'news', label: 'Новости', icon: House },
  { id: 'events', label: 'Афиша', icon: CalendarDays },
  { id: 'charts', label: 'Чарты', icon: ChartNoAxesColumnIncreasing },
  { id: 'bookmarks', label: 'Закладки', icon: Bookmark },
  { id: 'profile', label: 'Профиль', icon: UserRound },
];

const categoryTabs = [
  { id: 'ALL', label: 'Все' },
  { id: 'NEWS', label: 'Новости' },
  { id: 'RELEASE', label: 'Релизы' },
  { id: 'ANNOUNCEMENT', label: 'Анонсы' },
];

const sectionPaths = {
  news: '/',
  events: '/events',
  charts: '/charts',
  bookmarks: '/bookmarks',
  profile: '/profile',
  search: '/discover',
};

function sectionFromPath(pathname) {
  if (pathname === '/events') return 'events';
  if (pathname === '/charts') return 'charts';
  if (pathname === '/bookmarks') return 'bookmarks';
  if (pathname === '/profile') return 'profile';
  if (pathname === '/discover' || pathname.startsWith('/artists/') || pathname.startsWith('/communities/')) return 'search';
  return 'news';
}

function readStoredList(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function SubscribeButton({ name, subscriptions, onSubscription, compact = false }) {
  const subscribed = subscriptions.includes(name);
  return (
    <button
      className={`subscribe-button ${subscribed ? 'subscribe-button--active' : ''} ${compact ? 'subscribe-button--compact' : ''}`}
      type="button"
      onClick={() => onSubscription(name)}
      aria-pressed={subscribed}
    >
      {subscribed ? 'Вы подписаны' : 'Подписаться'}
    </button>
  );
}

function EntityVisual({ entity }) {
  if (entity.image) return <img src={entity.image} alt="" />;
  return (
    <div className={`entity-card__monogram entity-card__monogram--${entity.accent || 'acid'}`} aria-hidden="true">
      {entity.title.slice(0, 2).toLocaleUpperCase('ru')}
    </div>
  );
}

function EntityCard({ entity, subscriptions, onSubscription, onOpen }) {
  return (
    <article className="entity-card">
      <button className="entity-card__open" type="button" onClick={() => onOpen(entity)}>
        <EntityVisual entity={entity} />
        <span className="entity-card__type">{entity.type}</span>
        <strong>{entity.title}</strong>
        {entity.relation && <small>{entity.relation}</small>}
        <small>{entity.posts} {entity.posts === 1 ? 'пост' : 'поста'}</small>
      </button>
      <SubscribeButton name={entity.title} subscriptions={subscriptions} onSubscription={() => onSubscription(entity)} compact />
    </article>
  );
}

function PostCard({ post, bookmarked, selectedReaction, subscriptions, onBookmark, onReaction, onSubscription, onOpenEntity }) {
  return (
    <article className="post-card">
      <header className="post-card__header">
        <div className="author-mark" aria-hidden="true"><Music2 size={20} /></div>
        <div className="post-card__author-copy">
          {post.authorEntity ? (
            <button className="post-card__author post-card__author--link" type="button" onClick={() => onOpenEntity(post.authorEntity)}>
              {post.author}
              {post.verified && <BadgeCheck size={17} aria-label="Верифицировано" />}
            </button>
          ) : (
            <div className="post-card__author">
              {post.author}
              {post.verified && <BadgeCheck size={17} aria-label="Верифицировано" />}
            </div>
          )}
          <div className="post-card__meta">{post.time}</div>
        </div>
        {post.authorEntity && <SubscribeButton name={post.author} subscriptions={subscriptions} onSubscription={() => onSubscription(post.authorEntity)} compact />}
        <button className="icon-button post-card__menu" type="button" aria-label="Дополнительные действия">
          <MoreHorizontal size={22} />
        </button>
      </header>

      <div className="post-card__copy">
        <h2>{post.title}</h2>
        <p>{post.body}</p>
        <PostSource post={post} />
        {post.mentions?.length > 0 && (
          <div className="post-card__mentions" aria-label="Отмеченные артисты">
            <span>Отмечены:</span>
            {post.mentions.map((artist) => (
              <button type="button" key={artist.id} onClick={() => onOpenEntity(artist)}>@{artist.title}</button>
            ))}
          </div>
        )}
      </div>

      {post.images && (
        <figure className="post-card__media post-card__media--comparison">
          <div className="post-card__media-grid">
            {post.images.map((image) => (
              <div key={image.src}>
                <img src={image.src} alt={image.alt} />
                <span>{image.label}</span>
              </div>
            ))}
          </div>
          {post.imageCredit && <figcaption>{post.imageCredit}</figcaption>}
        </figure>
      )}

      {post.image && !post.images && (
        <figure className="post-card__media">
          <img src={post.image} alt={post.imageAlt} style={{ objectPosition: post.imagePosition, objectFit: post.imageFit }} />
          {post.imageCredit && <figcaption>{post.imageCredit}</figcaption>}
        </figure>
      )}

      <footer className="post-card__footer">
        <div className="reaction-list" aria-label="Реакции">
          {post.reactions.map((reaction) => {
            const selected = selectedReaction === (reaction.id || reaction.label);
            return (
              <button
                className={`reaction ${selected ? 'reaction--selected' : ''}`}
                type="button"
                key={reaction.label}
                aria-pressed={selected}
                onClick={() => onReaction(post, reaction)}
              >
                {reaction.label} <span>{reaction.count}</span>
              </button>
            );
          })}
        </div>
        <button
          className={`bookmark-button ${bookmarked ? 'bookmark-button--active' : ''}`}
          type="button"
          aria-label={bookmarked ? 'Удалить публикацию из закладок' : 'Сохранить публикацию'}
          aria-pressed={bookmarked}
          onClick={() => onBookmark(post)}
        >
          <Bookmark size={23} fill={bookmarked ? 'currentColor' : 'none'} />
        </button>
      </footer>
    </article>
  );
}

function Feed({ visiblePosts, bookmarks, reactions, subscriptions, onBookmark, onReaction, onSubscription, onOpenEntity, emptyText }) {
  if (!visiblePosts.length) {
    return (
      <div className="empty-state">
        <Music2 size={32} />
        <h2>Пока пусто</h2>
        <p>{emptyText}</p>
      </div>
    );
  }

  return visiblePosts.map((post) => (
    <PostCard
      key={post.id}
      post={post}
      bookmarked={post.bookmarked || bookmarks.includes(post.id)}
      selectedReaction={post.viewerReactionOptionId || reactions[post.id]}
      subscriptions={subscriptions}
      onBookmark={onBookmark}
      onReaction={onReaction}
      onSubscription={onSubscription}
      onOpenEntity={onOpenEntity}
    />
  ));
}

function EventsView({ events, selectedEventId, onSelect, theme }) {
  const [view, setView] = useState('posters');

  return (
    <div className="events-view">
      <div className="view-switcher" role="group" aria-label="Вид афиши">
        <button className={view === 'posters' ? 'active' : ''} type="button" onClick={() => setView('posters')}>
          <Images size={17} /> Афиши
        </button>
        <button className={view === 'map' ? 'active' : ''} type="button" onClick={() => setView('map')}>
          <MapIcon size={17} /> Карта
        </button>
      </div>

      {view === 'posters' ? (
        <div className="event-posters">
          {events.map((event) => (
            <article className={`event-poster ${selectedEventId === event.id ? 'event-poster--selected' : ''}`} key={event.id}>
              <button type="button" onClick={() => onSelect(event.id)}>
                <img src={event.image} alt={event.imageAlt} />
                <div className="event-poster__meta">
                  <strong>{event.title}</strong>
                  <span><MapPin size={15} /> {event.venue}</span>
                  <span><CalendarDays size={15} /> {event.date}</span>
                  <span><ShieldCheck size={15} /> {event.age}</span>
                </div>
              </button>
            </article>
          ))}
        </div>
      ) : (
        <EventMap events={events} selectedEventId={selectedEventId} onSelect={onSelect} theme={theme} />
      )}
    </div>
  );
}

function ChartsView({ weeklyCharts }) {
  const [activeChart, setActiveChart] = useState('track');
  const selectedChart = weeklyCharts.find((item) => item.id === activeChart) || weeklyCharts[0];

  return (
    <div className="charts-view">
      <div className="weekly-chart-tabs" role="tablist" aria-label="Тип чарта">
        {weeklyCharts.map((item) => (
          <button
            className={activeChart === item.id ? 'active' : ''}
            type="button"
            role="tab"
            aria-selected={activeChart === item.id}
            key={item.id}
            onClick={() => setActiveChart(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {selectedChart && (
        <article className="weekly-chart-card">
          <img src={selectedChart.image} alt={selectedChart.imageAlt} />
          <div>
            <span>{selectedChart.label}</span>
            <h2>{selectedChart.title}</h2>
            <p>{selectedChart.artist}</p>
          </div>
        </article>
      )}
    </div>
  );
}

function EntityView({ entity, posts, bookmarks, reactions, subscriptions, onBookmark, onReaction, onSubscription, onOpen }) {
  const entityPosts = posts
    .filter((post) => post.author === entity.title || post.followTargets?.includes(entity.title))
    .slice(0, 2);

  return (
    <div className="entity-view">
      <EntityCard entity={entity} subscriptions={subscriptions} onSubscription={onSubscription} onOpen={onOpen} />
      <Feed
        visiblePosts={entityPosts}
        bookmarks={bookmarks}
        reactions={reactions}
        subscriptions={subscriptions}
        onBookmark={onBookmark}
        onReaction={onReaction}
        onSubscription={onSubscription}
        onOpenEntity={onOpen}
        emptyText="Публикаций пока нет."
      />
    </div>
  );
}

function DiscoveryView({ artists, communities, subscriptions, onSubscription, onOpen }) {
  return (
    <div className="discovery-view">
      <section>
        <h2>Артисты</h2>
        <div className="entity-grid">
          {artists.map((artist) => <EntityCard key={artist.id} entity={artist} subscriptions={subscriptions} onSubscription={onSubscription} onOpen={onOpen} />)}
        </div>
      </section>
      <section>
        <h2>Сообщества</h2>
        <div className="entity-grid entity-grid--communities">
          {communities.map((community) => <EntityCard key={community.id} entity={community} subscriptions={subscriptions} onSubscription={onSubscription} onOpen={onOpen} />)}
        </div>
      </section>
    </div>
  );
}

function ProfileView({ theme, onThemeChange, subscriptions, onSubscription, user, loading, onLogin, onRegister, onLogout }) {
  if (loading) {
    return <div className="empty-state"><CircleUserRound size={32} /><h2>Проверяем сессию…</h2></div>;
  }

  if (!user) {
    return (
      <div className="profile-view">
        <section className="auth-prompt">
          <CircleUserRound size={42} />
          <h2>Войдите в MusNews</h2>
          <p>Аккаунт нужен для подписок, FAN MODE, реакций и закладок.</p>
          <div><button type="button" onClick={onLogin}>Войти</button><button type="button" onClick={onRegister}>Регистрация</button></div>
        </section>
      </div>
    );
  }

  return (
    <div className="profile-view">
      <div className="profile-card">
        <div className="profile-card__avatar"><UserRound size={42} /></div>
        <div><span>{user.role === 'ADMIN' ? 'Администратор' : 'Аккаунт'}</span><h2>@{user.username}</h2><p>{user.email}</p></div>
      </div>
      <section className="settings-card">
        <div><h2>Тема интерфейса</h2><p>Настройка сохраняется в этом браузере.</p></div>
        <div className="theme-toggle" role="group" aria-label="Тема интерфейса">
          <button type="button" className={theme === 'light' ? 'active' : ''} onClick={() => onThemeChange('light')}><Sun size={18} /> Светлая</button>
          <button type="button" className={theme === 'dark' ? 'active' : ''} onClick={() => onThemeChange('dark')}><Moon size={18} /> Тёмная</button>
        </div>
      </section>
      <section className="settings-card settings-card--subscriptions">
        <div><h2>Подписки</h2><p>{subscriptions.length ? `${subscriptions.length} активных` : 'Пока нет подписок'}</p></div>
        <div className="subscription-chips">
          {subscriptions.map((name) => (
            <button type="button" key={name} onClick={() => onSubscription(name)}>{name} ×</button>
          ))}
        </div>
      </section>
      <button className="logout-button" type="button" onClick={onLogout}>Выйти из аккаунта</button>
    </div>
  );
}

export default function HomePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { slug } = useParams();
  const { user, token, loading: authLoading, logout } = useAuth();
  const [homeData, setHomeData] = useState(fallbackHomeData);
  const [activeSection, setActiveSection] = useState(() => sectionFromPath(location.pathname));
  const [category, setCategory] = useState('ALL');
  const [fanMode, setFanMode] = useState(() => localStorage.getItem('musnews-fan-mode') === 'true');
  const [fanBurst, setFanBurst] = useState(false);
  const [bookmarks, setBookmarks] = useState([]);
  const [bookmarkedPosts, setBookmarkedPosts] = useState([]);
  const [subscriptions, setSubscriptions] = useState(() => readStoredList('musnews-subscriptions'));
  const [reactions, setReactions] = useState({});
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedEntity, setSelectedEntity] = useState(null);
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem('musnews-theme') || 'dark');
  const [feedPosts, setFeedPosts] = useState([]);
  const [feedPage, setFeedPage] = useState({ nextCursor: null, hasMore: false });
  const [feedState, setFeedState] = useState({ loading: true, error: '' });
  const [remoteResults, setRemoteResults] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const { artists, communities, events: homeEvents, posts, searchItems, weeklyCharts, featured90 } = homeData;
  const [events, setEvents] = useState(homeEvents);
  const entities = useMemo(() => [...artists, ...communities], [artists, communities]);
  const linkedPosts = useMemo(() => (feedPosts.length || !feedState.loading ? feedPosts : posts).map((post) => {
    const authorEntity = post.authorEntity || entities.find((entity) => entity.title === post.author) || null;
    const mentions = post.mentions || artists.filter((artist) => post.followTargets?.includes(artist.title));
    return { ...post, authorEntity, mentions };
  }), [artists, entities, feedPosts, feedState.loading, posts]);

  useEffect(() => {
    if (location.pathname === '/discover') {
      setSelectedEntity(null);
      setActiveSection('search');
      return;
    }

    if (slug) {
      const expectedType = location.pathname.startsWith('/artists/') ? 'Артист' : 'Сообщество';
      const entity = entities.find((candidate) => candidate.id === slug && candidate.type === expectedType);
      if (entity) {
        setSelectedEntity(entity);
        setActiveSection('search');
        setQuery(entity.title);
      } else {
        setSelectedEntity(null);
        setActiveSection('search');
      }
      return;
    }

    setSelectedEntity(null);
    setActiveSection(sectionFromPath(location.pathname));
  }, [entities, location.pathname, slug]);

  useEffect(() => {
    const controller = new AbortController();
    loadHomeData(controller.signal).then(setHomeData).catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setFeedState({ loading: true, error: '' });
    loadPosts({ mode: fanMode ? 'fan' : 'all', category: category === 'ALL' ? '' : category, limit: 15 }, token, controller.signal)
      .then((result) => { setFeedPosts(result.data); setFeedPage(result.page); setFeedState({ loading: false, error: '' }); })
      .catch((error) => { if (error.name !== 'AbortError') setFeedState({ loading: false, error: error.message }); });
    return () => controller.abort();
  }, [category, fanMode, token]);

  useEffect(() => {
    const controller = new AbortController();
    loadEvents({}, token, controller.signal).then(setEvents).catch(() => setEvents(homeEvents));
    return () => controller.abort();
  }, [homeEvents, token]);

  useEffect(() => {
    if (!token) { setBookmarkedPosts([]); setBookmarks([]); return undefined; }
    const controller = new AbortController();
    loadBookmarks(token, controller.signal).then((items) => { setBookmarkedPosts(items); setBookmarks(items.map((item) => item.id)); }).catch(() => {});
    return () => controller.abort();
  }, [token]);

  useEffect(() => {
    if (!token) { setNotifications([]); return undefined; }
    const controller = new AbortController();
    loadNotifications(token, controller.signal).then(setNotifications).catch(() => {});
    return () => controller.abort();
  }, [token]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('musnews-theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('musnews-fan-mode', String(fanMode));
  }, [fanMode]);

  useEffect(() => {
    if (!authLoading && !user && fanMode) setFanMode(false);
  }, [authLoading, fanMode, user]);

  useEffect(() => {
    localStorage.setItem('musnews-subscriptions', JSON.stringify(subscriptions));
  }, [subscriptions]);

  useEffect(() => {
    if (!user) return;
    setSubscriptions([
      ...user.artistSubscriptions.map((item) => item.name),
      ...user.communitySubscriptions.map((item) => item.name),
    ]);
  }, [user]);

  const visiblePosts = linkedPosts;

  const results = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('ru');
    if (!normalized) return [];
    return (remoteResults.length ? remoteResults : searchItems)
      .filter((item) => `${item.title} ${item.type} ${item.meta}`.toLocaleLowerCase('ru').includes(normalized))
      .slice(0, 8);
  }, [query, remoteResults, searchItems]);

  useEffect(() => {
    const normalized = query.trim();
    if (normalized.length < 2) { setRemoteResults([]); return undefined; }
    const controller = new AbortController();
    const timer = window.setTimeout(() => searchContent(normalized, controller.signal).then((items) => setRemoteResults(items)).catch(() => {}), 250);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [query]);

  const requireAccount = useCallback((action) => {
    if (!user) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    action();
  }, [location.pathname, navigate, user]);

  const toggleSubscription = useCallback((target) => requireAccount(async () => {
    const entity = typeof target === 'string'
      ? entities.find((candidate) => candidate.title === target)
      : target;
    const name = entity?.title || target;
    const wasSubscribed = subscriptions.includes(name);
    setSubscriptions((current) => wasSubscribed ? current.filter((item) => item !== name) : [...current, name]);
    if (!entity?.databaseId) return;
    try {
      await updateSubscription(entity, !wasSubscribed, token);
    } catch (error) {
      setSubscriptions((current) => wasSubscribed
        ? [...new Set([...current, name])]
        : current.filter((item) => item !== name));
      console.error(error);
    }
  }), [entities, requireAccount, subscriptions, token]);

  const toggleFanMode = () => {
    if (!user) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    const next = !fanMode;
    setFanMode(next);
    if (next) {
      setFanBurst(false);
      window.requestAnimationFrame(() => setFanBurst(true));
    }
  };

  const toggleBookmark = (post) => {
    requireAccount(async () => {
      const next = !(post.bookmarked || bookmarks.includes(post.id));
      setBookmarks((current) => next ? [...new Set([...current, post.id])] : current.filter((id) => id !== post.id));
      setFeedPosts((current) => current.map((item) => item.id === post.id ? { ...item, bookmarked: next } : item));
      setBookmarkedPosts((current) => next ? [{ ...post, bookmarked: true }, ...current] : current.filter((item) => item.id !== post.id));
      try { await saveBookmark(post.id, next, token); }
      catch { setBookmarks((current) => next ? current.filter((id) => id !== post.id) : [...new Set([...current, post.id])]); }
    });
  };

  const toggleReaction = (post, reaction) => {
    requireAccount(async () => {
      const previous = post.viewerReactionOptionId;
      const next = previous === reaction.id ? null : reaction.id;
      setFeedPosts((current) => current.map((item) => item.id === post.id ? {
        ...item,
        viewerReactionOptionId: next,
        reactions: item.reactions.map((option) => ({ ...option, count: option.count + (option.id === previous ? -1 : 0) + (option.id === next ? 1 : 0) })),
      } : item));
      try { if (next) await saveReaction(post.id, next, token); else await removeReaction(post.id, token); }
      catch { setFeedPosts((current) => current.map((item) => item.id === post.id ? post : item)); }
    });
  };

  const openEntity = useCallback((entity) => {
    setSelectedEntity(entity);
    setActiveSection('search');
    setQuery(entity.title);
    setSearchOpen(false);
    navigate(`/${entity.type === 'Артист' ? 'artists' : 'communities'}/${entity.id}`);
  }, [navigate]);

  const selectEvent = useCallback((eventId) => {
    const selected = events.find((item) => item.id === eventId);
    if (selected?.slug) { navigate(`/events/${selected.slug}`); return; }
    navigate('/events');
    setSelectedEventId(eventId);
    setActiveSection('events');
    setSearchOpen(false);
  }, [events, navigate]);

  const handleSearchSelect = (item) => {
    if (item.type === 'Мероприятие') {
      setQuery(item.title);
      const selected = events.find((event) => event.slug === item.id || event.id === item.id);
      if (selected?.slug) navigate(`/events/${selected.slug}`); else navigate(`/events/${item.id}`);
      return;
    }
    const entity = entities.find((candidate) => candidate.id === item.id);
    if (entity) openEntity(entity);
    else if (item.slug || item.id) navigate(`/${item.type === 'Артист' ? 'artists' : 'communities'}/${item.slug || item.id}`);
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    if (results[0]) {
      handleSearchSelect(results[0]);
      return;
    }
    if (!query.trim()) {
      setSelectedEntity(null);
      setActiveSection('search');
      setSearchOpen(false);
      navigate('/discover');
    }
  };

  const closeFanBurst = useCallback(() => setFanBurst(false), []);
  const sectionTitle = activeSection === 'search'
    ? selectedEntity?.title || 'Поиск'
    : navigation.find((item) => item.id === activeSection)?.label || 'Новости';
  const emptyFanText = subscriptions.length
    ? 'У выбранных подписок пока нет публикаций в этой категории.'
    : 'Подпишитесь на артиста или сообщество — их публикации появятся здесь.';

  const openSection = (sectionId) => {
    navigate(sectionPaths[sectionId] || '/');
    setActiveSection(sectionId);
  };

  const loadMore = async () => {
    if (!feedPage.nextCursor) return;
    const result = await loadPosts({ mode: fanMode ? 'fan' : 'all', category: category === 'ALL' ? '' : category, limit: 15, cursor: feedPage.nextCursor }, token);
    setFeedPosts((current) => [...current, ...result.data]);
    setFeedPage(result.page);
  };

  return (
    <div className="app-shell">
      <FanModeBurst active={fanBurst} onComplete={closeFanBurst} />

      <header className="topbar">
        <button className="brand" type="button" onClick={() => openSection('news')} aria-label="MusNews — главная">MUSNEWS<span>.</span></button>
        <div className="search-wrap">
          <form className="search-box" role="search" onSubmit={handleSearchSubmit}>
            <Search size={20} aria-hidden="true" />
            <input
              value={query}
              onChange={(event) => { setQuery(event.target.value); setSearchOpen(true); }}
              onFocus={() => setSearchOpen(true)}
              onBlur={() => window.setTimeout(() => setSearchOpen(false), 160)}
              placeholder="Артисты, сообщества, мероприятия"
              aria-label="Поиск"
            />
          </form>
          {searchOpen && (
            <div className="search-results">
              {query.trim() ? (
                results.length ? results.map((item) => (
                  <button type="button" key={`${item.type}-${item.id}`} onMouseDown={(event) => event.preventDefault()} onClick={() => handleSearchSelect(item)}>
                    <span>{item.type}</span><strong>{item.title}</strong><small>{item.meta}</small>
                  </button>
                )) : <p>Ничего не найдено</p>
              ) : (
                <>
                  <h2>Артисты и сообщества</h2>
                  <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => { setSelectedEntity(null); setActiveSection('search'); setSearchOpen(false); navigate('/discover'); }}>
                    <span>Все</span><strong>Открыть каталог</strong><small>{entities.length} карточек</small>
                  </button>
                  {entities.map((entity) => (
                    <button type="button" key={entity.id} onMouseDown={(event) => event.preventDefault()} onClick={() => openEntity(entity)}>
                      <span>{entity.type}</span><strong>{entity.title}</strong><small>{entity.posts} {entity.posts === 1 ? 'пост' : 'поста'}</small>
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
        <div className="topbar__actions">
          <div className="notification-wrap">
            <button className="icon-button" type="button" aria-label="Уведомления" onClick={async () => { if (!user) { navigate('/login'); return; } setNotificationsOpen((value) => !value); if (notifications.some((item) => !item.readAt)) { await readAllNotifications(token).catch(() => {}); setNotifications((items) => items.map((item) => ({ ...item, readAt: item.readAt || new Date().toISOString() }))); } }}><Bell size={22} />{notifications.some((item) => !item.readAt) && <span className="notification-dot" />}</button>
            {notificationsOpen && <div className="notification-popover"><h2>Уведомления</h2>{notifications.length ? notifications.map((item) => <article key={item.id}><strong>{item.title}</strong><p>{item.body}</p><small>{new Date(item.createdAt).toLocaleString('ru-RU')}</small></article>) : <p>Новых уведомлений нет.</p>}</div>}
          </div>
          <button className="icon-button theme-quick" type="button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Переключить тему">
            {theme === 'dark' ? <Sun size={21} /> : <Moon size={21} />}
          </button>
          <button className="icon-button" type="button" onClick={() => openSection('profile')} aria-label="Открыть профиль"><CircleUserRound size={25} /></button>
        </div>
      </header>

      <div className="desktop-layout">
        <aside className="sidebar">
          <nav aria-label="Основная навигация">
            {navigation.map(({ id, label, icon: Icon }) => (
              <button className={activeSection === id ? 'active' : ''} type="button" key={id} onClick={() => openSection(id)}>
                <Icon size={21} /> {label}
              </button>
            ))}
          </nav>
        </aside>

        <main className="content-pane" id="main-content">
          <section className="page-heading">
            <div className="page-heading__line"><h1>{sectionTitle}</h1>{fanMode && activeSection === 'news' && <span className="fan-indicator"><Zap size={14} fill="currentColor" /> включён</span>}{activeSection === 'news' && user && <button className="heading-action" type="button" onClick={() => navigate('/posts/new')}>Новый пост</button>}{activeSection === 'events' && user && <button className="heading-action" type="button" onClick={() => navigate('/events/new')}>Добавить</button>}</div>
            {activeSection === 'news' && (
              <>
                <div className="mode-switcher">
                  <button type="button" className={!fanMode ? 'active' : ''} onClick={() => setFanMode(false)}>ВСЕ НОВОСТИ</button>
                  <button type="button" className={fanMode ? 'fan-active' : ''} onClick={toggleFanMode}>FAN MODE <Zap size={18} fill={fanMode ? 'currentColor' : 'none'} /></button>
                </div>
                <div className="category-tabs" role="tablist" aria-label="Категория публикаций">
                  {categoryTabs.map((tab) => <button role="tab" aria-selected={category === tab.id} type="button" key={tab.id} className={category === tab.id ? 'active' : ''} onClick={() => setCategory(tab.id)}>{tab.label}</button>)}
                </div>
              </>
            )}
            {activeSection === 'events' && <p>Афиши и карта · Москва</p>}
            {activeSection === 'charts' && <p>Трек недели и альбом недели</p>}
            {activeSection === 'bookmarks' && <p>{bookmarks.length ? `${bookmarks.length} сохранённых публикаций` : 'Сохранённые публикации появятся здесь'}</p>}
            {activeSection === 'search' && <p>{selectedEntity ? `${selectedEntity.type} · ${selectedEntity.posts} ${selectedEntity.posts === 1 ? 'пост' : 'поста'}` : 'Артисты и сообщества'}</p>}
          </section>

          <section className="content-body">
            {activeSection === 'news' && <>{feedState.loading && !visiblePosts.length ? <div className="empty-state">Загружаем публикации…</div> : feedState.error ? <div className="error-state">{feedState.error}</div> : <Feed visiblePosts={visiblePosts} bookmarks={bookmarks} reactions={reactions} subscriptions={subscriptions} onBookmark={toggleBookmark} onReaction={toggleReaction} onSubscription={toggleSubscription} onOpenEntity={openEntity} emptyText={fanMode ? emptyFanText : 'Для выбранного фильтра публикаций пока нет.'} />}{feedPage.hasMore && <button className="load-more-button" type="button" onClick={loadMore}>Показать ещё</button>}</>}
            {activeSection === 'events' && <EventsView events={events} selectedEventId={selectedEventId} onSelect={selectEvent} theme={theme} />}
            {activeSection === 'charts' && <ChartsView weeklyCharts={weeklyCharts} />}
            {activeSection === 'bookmarks' && <Feed visiblePosts={bookmarkedPosts} bookmarks={bookmarks} reactions={reactions} subscriptions={subscriptions} onBookmark={toggleBookmark} onReaction={toggleReaction} onSubscription={toggleSubscription} onOpenEntity={openEntity} emptyText="Нажмите на закладку внизу любой публикации." />}
            {activeSection === 'profile' && <ProfileView theme={theme} onThemeChange={setTheme} subscriptions={subscriptions} onSubscription={toggleSubscription} user={user} loading={authLoading} onLogin={() => navigate('/login', { state: { from: '/' } })} onRegister={() => navigate('/register', { state: { from: '/' } })} onLogout={logout} />}
            {activeSection === 'search' && (selectedEntity
              ? <EntityView entity={selectedEntity} posts={linkedPosts} bookmarks={bookmarks} reactions={reactions} subscriptions={subscriptions} onBookmark={toggleBookmark} onReaction={toggleReaction} onSubscription={toggleSubscription} onOpen={openEntity} />
              : <DiscoveryView artists={artists} communities={communities} subscriptions={subscriptions} onSubscription={toggleSubscription} onOpen={openEntity} />)}
          </section>

          <section className="mobile-featured" aria-label="Блоки 90">
            <h2>ВЫБОР90</h2>
            <div>{featured90.map((item) => <article key={item.type}><img src={item.imagePath} alt={item.imageAlt} /><span>{item.type}</span><strong>{item.title}</strong></article>)}</div>
          </section>
        </main>

        <aside className="right-rail" aria-label="Редакционные блоки 90">
          {featured90.map((item) => (
            <article className={`feature-card ${item.variant ? `feature-card--${item.variant}` : ''}`} key={item.type}>
              <h2>{item.type}</h2>
              <img src={item.imagePath} alt={item.imageAlt} style={{ objectPosition: item.imagePosition }} />
              <strong>{item.title}</strong>
              {item.subtitle && <span>{item.subtitle}</span>}
            </article>
          ))}
        </aside>
      </div>

      <nav className="mobile-nav" aria-label="Мобильная навигация">
        {navigation.map(({ id, label, icon: Icon }) => (
          <button className={activeSection === id ? 'active' : ''} type="button" key={id} onClick={() => openSection(id)} aria-label={label}>
            <Icon size={21} /><span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
