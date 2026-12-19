import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { loadReadAnalytics } from '../api/admin.js';

export default function AdminAnalytics({ token }) {
  const [days, setDays] = useState(7);
  const [version, setVersion] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError('');
    loadReadAnalytics(token, days, controller.signal)
      .then(result => { if (!controller.signal.aborted) setData(result); })
      .catch(err => { if (!controller.signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, [token, days, version]);

  return <section className="analytics-panel" aria-label="Аналитика просмотров">
    <div className="analytics-toolbar">
      <label>Период <select value={days} onChange={event => setDays(Number(event.target.value))}>
        <option value={7}>7 дней</option><option value={30}>30 дней</option>
      </select></label>
      <button type="button" onClick={() => setVersion(v => v + 1)}><RefreshCw size={15} /> Обновить</button>
    </div>
    {error && <div className="error-state" role="alert">{error}</div>}
    {!data && !error && <div className="empty-state" role="status">Загружаем статистику…</div>}
    {data && <>
      <div className="analytics-summary">
        <div><span>Всего просмотров</span><strong>{data.total.toLocaleString('ru-RU')}</strong></div>
        <div><span>Гостевые открытия</span><strong>{data.guest.toLocaleString('ru-RU')}</strong></div>
        <div><span>После авторизации</span><strong>{data.authenticated.toLocaleString('ru-RU')}</strong></div>
      </div>
      <p className="form-note">Считаются открытия страниц, а не уникальные читатели или прочтения до конца. Личность читателя не хранится.</p>
      <h3>Популярные публикации</h3>
      {data.topPosts.length ? <ul className="analytics-top">{data.topPosts.map(post =>
        <li key={post.id}><Link to={`/posts/${post.id}`}>{post.title}</Link><strong>{post.count.toLocaleString('ru-RU')}</strong></li>
      )}</ul> : <div className="empty-state">За этот период просмотров пока нет.</div>}
    </>}
  </section>;
}
