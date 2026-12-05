import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <main className="not-found">
      <section>
        <p>404 / MUSNEWS</p>
        <h1>Такой страницы пока нет.</h1>
        <Link className="home-link" to="/">Вернуться на главную</Link>
      </section>
    </main>
  );
}
