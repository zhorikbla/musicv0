import { ArrowLeft, CircleUserRound, Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function StandalonePage({ title, eyebrow, actions, children, wide = false }) {
  const navigate = useNavigate();
  const [theme, setTheme] = useState(() => localStorage.getItem('musnews-theme') || 'dark');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('musnews-theme', theme);
  }, [theme]);

  return (
    <div className="standalone-shell">
      <header className="standalone-topbar">
        <button className="brand" type="button" onClick={() => navigate('/')}>MUSNEWS<span>.</span></button>
        <div className="standalone-topbar__actions">
          <button className="icon-button" type="button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Переключить тему">
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <button className="icon-button" type="button" onClick={() => navigate('/profile')} aria-label="Профиль"><CircleUserRound size={23} /></button>
        </div>
      </header>
      <main className={`standalone-main ${wide ? 'standalone-main--wide' : ''}`}>
        <div className="standalone-heading">
          <button className="back-button" type="button" onClick={() => navigate(-1)}><ArrowLeft size={18} /> Назад</button>
          {eyebrow && <span>{eyebrow}</span>}
          <h1>{title}</h1>
          {actions && <div className="standalone-heading__actions">{actions}</div>}
        </div>
        {children}
      </main>
    </div>
  );
}
