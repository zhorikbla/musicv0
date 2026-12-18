import { Eye, Pencil, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { deletePost, loadPost, recordPostRead } from '../api/content.js';
import ContentPostCard from '../components/ContentPostCard.jsx';
import StandalonePage from '../components/StandalonePage.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePostActions } from '../hooks/usePostActions.js';

function newEventId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

export default function PostDetailPage() {
  const { id } = useParams();
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [posts, setPosts] = useState([]);
  const [viewCount, setViewCount] = useState(null);
  const opening = useRef(null);
  const [status, setStatus] = useState({ loading: true, error: '' });
  const { onReaction, onBookmark } = usePostActions(setPosts);

  useEffect(() => {
    const controller = new AbortController();
    if (opening.current?.postId !== id) opening.current = { postId: id, eventId: newEventId() };
    const eventId = opening.current.eventId;
    setPosts([]);
    setViewCount(null);
    setStatus({ loading: true, error: '' });
    loadPost(id, token, controller.signal).then((post) => {
      if (controller.signal.aborted) return;
      setPosts([post]);
      setStatus({ loading: false, error: '' });
      // Count a successfully loaded detail page, not scrolling the feed.
      if (post.moderationState === 'VISIBLE') {
        recordPostRead(id, eventId, token, controller.signal)
          .then(data => { if (!controller.signal.aborted) setViewCount(data.readCount); })
          .catch(() => { /* An analytics failure must not block reading. */ });
      }
    }).catch((error) => { if (!controller.signal.aborted && error.name !== 'AbortError') setStatus({ loading: false, error: error.message }); });
    return () => controller.abort();
  }, [id, token]);

  const post = posts[0];
  const canEdit = user && (user.role === 'ADMIN' || user.artist?.name === post?.author || user.ownedCommunity?.name === post?.author);
  const remove = async () => {
    if (!window.confirm('Удалить публикацию без возможности восстановления?')) return;
    await deletePost(id, token); navigate('/');
  };

  const actions = canEdit && <><button type="button" onClick={() => navigate(`/posts/${id}/edit`)}><Pencil size={16} /> Редактировать</button><button className="danger" type="button" onClick={remove}><Trash2 size={16} /> Удалить</button></>;
  return <StandalonePage title={post?.title || 'Публикация'} eyebrow="Публикация" actions={actions}>
    {status.loading && <div className="empty-state">Загружаем публикацию…</div>}
    {status.error && <div className="error-state">{status.error}</div>}
    {post && <>
      {viewCount !== null && <div className="post-view-count" aria-live="polite"><Eye size={16} aria-hidden="true" /> Просмотры: {viewCount.toLocaleString('ru-RU')}</div>}
      <ContentPostCard post={post} onReaction={onReaction} onBookmark={onBookmark} />
    </>}
  </StandalonePage>;
}
