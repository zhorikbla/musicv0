import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { removeReaction, saveBookmark, saveReaction } from '../api/content.js';
import { useAuth } from '../contexts/AuthContext.jsx';

export function usePostActions(setPosts) {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const requireUser = useCallback(() => {
    if (user) return true;
    navigate('/login', { state: { from: location.pathname } });
    return false;
  }, [location.pathname, navigate, user]);

  const onReaction = useCallback(async (post, reaction) => {
    if (!requireUser()) return;
    const previous = post.viewerReactionOptionId;
    const next = previous === reaction.id ? null : reaction.id;
    setPosts((items) => items.map((item) => item.id === post.id ? {
      ...item,
      viewerReactionOptionId: next,
      reactions: item.reactions.map((option) => ({
        ...option,
        count: option.count + (option.id === previous ? -1 : 0) + (option.id === next ? 1 : 0),
      })),
    } : item));
    try {
      if (next) await saveReaction(post.id, next, token);
      else await removeReaction(post.id, token);
    } catch (error) {
      setPosts((items) => items.map((item) => item.id === post.id ? post : item));
    }
  }, [requireUser, setPosts, token]);

  const onBookmark = useCallback(async (post) => {
    if (!requireUser()) return;
    const next = !post.bookmarked;
    setPosts((items) => items.map((item) => item.id === post.id ? { ...item, bookmarked: next } : item));
    try {
      await saveBookmark(post.id, next, token);
    } catch {
      setPosts((items) => items.map((item) => item.id === post.id ? post : item));
    }
  }, [requireUser, setPosts, token]);

  return { onReaction, onBookmark, requireUser };
}
