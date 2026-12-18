import { Pencil, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { deletePost, loadPost } from '../api/content.js';
import ContentPostCard from '../components/ContentPostCard.jsx';
import StandalonePage from '../components/StandalonePage.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePostActions } from '../hooks/usePostActions.js';

export default function PostDetailPage() {
  const { id } = useParams();
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [posts, setPosts] = useState([]);
  const [status, setStatus] = useState({ loading: true, error: '' });
  const { onReaction, onBookmark } = usePostActions(setPosts);

  useEffect(() => {
    const controller = new AbortController();
    loadPost(id, token, controller.signal).then((post) => { setPosts([post]); setStatus({ loading: false, error: '' }); })
      .catch((error) => { if (error.name !== 'AbortError') setStatus({ loading: false, error: error.message }); });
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
    {post && <ContentPostCard post={post} onReaction={onReaction} onBookmark={onBookmark} />}
  </StandalonePage>;
}
