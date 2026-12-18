import { Bell, CalendarDays, ExternalLink, MapPin, Pencil, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { loadEvent, setEventAttendance, setEventSubscription } from '../api/content.js';
import EventMap from '../components/EventMap.jsx';
import StandalonePage from '../components/StandalonePage.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { attendanceStatusLabels, eventStatusLabel } from '../utils/statusLabels.js';


export default function EventDetailPage() {
  const { slug } = useParams();
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [status, setStatus] = useState({ loading: true, error: '' });
  const theme = localStorage.getItem('musnews-theme') || 'dark';

  useEffect(() => {
    const controller = new AbortController();
    loadEvent(slug, token, controller.signal).then((value) => { setEvent(value); setStatus({ loading: false, error: '' }); })
      .catch((error) => { if (error.name !== 'AbortError') setStatus({ loading: false, error: error.message }); });
    return () => controller.abort();
  }, [slug, token]);

  const requireUser = () => { if (user) return true; navigate('/login', { state: { from: `/events/${slug}` } }); return false; };
  const attendance = async (value) => {
    if (!requireUser()) return;
    const next = event.attendance === value ? null : value;
    setEvent((current) => ({ ...current, attendance: next }));
    try { await setEventAttendance(event.id, next, token); } catch { setEvent((current) => ({ ...current, attendance: event.attendance })); }
  };
  const subscribe = async () => {
    if (!requireUser()) return;
    const next = !event.subscribed; setEvent((current) => ({ ...current, subscribed: next }));
    try { await setEventSubscription(event.id, next, token); } catch { setEvent((current) => ({ ...current, subscribed: !next })); }
  };

  return <StandalonePage title={event?.title || 'Мероприятие'} eyebrow="Афиша" actions={event?.canManage && <button type="button" onClick={() => navigate(`/events/${event.slug}/edit`)}><Pencil size={16} /> Управлять</button>}>
    {status.loading && <div className="empty-state">Загружаем мероприятие…</div>}
    {status.error && <div className="error-state">{status.error}</div>}
    {event && <>
      <article className="event-detail">
        {event.image && <img className="event-detail__poster" src={event.image} alt={event.imageAlt} />}
        <div className="event-detail__copy">
          <div className="status-chip">{eventStatusLabel(event.eventStatus)}</div>
          <p><CalendarDays size={18} /> {new Date(event.startsAt).toLocaleString('ru-RU', { dateStyle: 'long', timeStyle: 'short' })}</p>
          <p><MapPin size={18} /> {event.venue}, {event.address}</p>
          <p><Users size={18} /> {event.artists.map((artist) => artist.name).join(', ')}</p>
          <p>{event.description}</p>
          <div className="attendance-actions">{Object.entries(attendanceStatusLabels).map(([value, label]) => <button className={event.attendance === value ? 'active' : ''} type="button" key={value} onClick={() => attendance(value)}>{label}</button>)}</div>
          <button className={`notification-button ${event.subscribed ? 'active' : ''}`} type="button" onClick={subscribe}><Bell size={17} /> {event.subscribed ? 'Уведомления включены' : 'Уведомлять об изменениях'}</button>
          <a className="primary-button" href={event.ticketUrl} target="_blank" rel="noreferrer">Билеты <ExternalLink size={16} /></a>
        </div>
      </article>
      <div className="event-detail__map"><EventMap events={[event]} selectedEventId={event.id} onSelect={() => {}} theme={theme} /></div>
    </>}
  </StandalonePage>;
}
