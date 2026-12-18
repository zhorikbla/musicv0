import { BadgeCheck, Bookmark, Copy, MoreHorizontal, Music2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PostSource from './PostSource.jsx';

export default function ContentPostCard({ post, onReaction, onBookmark, onDelete, compact = false }) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const openAuthor = () => {
    if (!post.authorEntity) return;
    navigate(`/${post.authorEntity.type === 'Артист' ? 'artists' : 'communities'}/${post.authorEntity.id}`);
  };
  const copyLink = async () => {
    await navigator.clipboard.writeText(`${window.location.origin}/posts/${post.id}`);
    setMenuOpen(false);
  };

  return (
    <article className={`post-card ${compact ? 'post-card--compact' : ''}`}>
      <header className="post-card__header">
        <div className="author-mark"><Music2 size={20} /></div>
        <div className="post-card__author-copy">
          <button className="post-card__author post-card__author--link" type="button" onClick={openAuthor} disabled={!post.authorEntity}>
            {post.author} {post.verified && <BadgeCheck size={17} />}
          </button>
          <div className="post-card__meta">{post.time}</div>
        </div>
        <div className="post-menu-wrap">
          <button className="icon-button post-card__menu" type="button" onClick={() => setMenuOpen((value) => !value)} aria-label="Действия"><MoreHorizontal size={22} /></button>
          {menuOpen && <div className="post-action-menu">
            <button type="button" onClick={() => navigate(`/posts/${post.id}`)}>Открыть публикацию</button>
            <button type="button" onClick={copyLink}><Copy size={15} /> Копировать ссылку</button>
            {onDelete && <button type="button" className="danger" onClick={() => onDelete(post.id)}>Удалить</button>}
          </div>}
        </div>
      </header>
      <button className="post-card__copy post-card__copy--link" type="button" onClick={() => navigate(`/posts/${post.id}`)}>
        <h2>{post.title}</h2><p>{post.body}</p>
      </button>
      <PostSource post={post} />
      {post.mentions?.length > 0 && <div className="post-card__mentions"><span>Отмечены:</span>{post.mentions.map((artist) => <button type="button" key={artist.databaseId || artist.id} onClick={() => navigate(`/artists/${artist.id}`)}>@{artist.title}</button>)}</div>}
      {post.media?.length > 0 && <div className={`post-media-grid post-media-grid--${Math.min(post.media.length, 3)}`}>
        {post.media.map((media) => media.type === 'VIDEO'
          ? <video key={media.id || media.path} src={media.path} controls preload="metadata" />
          : <img key={media.id || media.path} src={media.path} alt={post.title} />)}
      </div>}
      {!post.media?.length && post.image && <figure className="post-card__media"><img src={post.image} alt={post.imageAlt || post.title} /></figure>}
      <footer className="post-card__footer">
        <div className="reaction-list">
          {post.reactions?.map((reaction) => <button className={`reaction ${post.viewerReactionOptionId === reaction.id ? 'reaction--selected' : ''}`} type="button" key={reaction.id || reaction.label} onClick={() => onReaction?.(post, reaction)}>
            {reaction.label} <span>{reaction.count}</span>
          </button>)}
          {post.reactionsEditedByAdmin && <small className="moderation-note">изменено модерацией</small>}
        </div>
        <button className={`bookmark-button ${post.bookmarked ? 'bookmark-button--active' : ''}`} type="button" onClick={() => onBookmark?.(post)} aria-label="Закладка"><Bookmark size={23} fill={post.bookmarked ? 'currentColor' : 'none'} /></button>
      </footer>
    </article>
  );
}
