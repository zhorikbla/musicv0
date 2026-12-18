export default function PostSource({ post }) {
  if (!post.sourceUrl) return null;
  let url;
  try { url = new URL(post.sourceUrl); } catch { return null; }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
  return <a className="post-card__source" href={url.href} target="_blank" rel="noopener noreferrer">
    Источник: {post.rssSource?.name || url.hostname}
  </a>;
}
