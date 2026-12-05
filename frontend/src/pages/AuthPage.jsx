import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { user, login, register } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (user) return <Navigate to="/" replace />;

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      if (isRegister) await register(form);
      else await login({ email: form.email, password: form.password });
      navigate(location.state?.from || '/', { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="auth-back" to="/"><ArrowLeft size={18} /> На главную</Link>
        <div className="auth-brand">MUSNEWS<span>.</span></div>
        <p className="auth-eyebrow">АККАУНТ СЛУШАТЕЛЯ</p>
        <h1>{isRegister ? 'Регистрация' : 'Вход'}</h1>
        <p className="auth-lead">{isRegister ? 'Подписки, FAN MODE, реакции и закладки будут связаны с вашим аккаунтом.' : 'Вернитесь к своим подпискам и сохранённым публикациям.'}</p>

        <form className="auth-form" onSubmit={submit}>
          {isRegister && (
            <label>
              Username
              <input name="username" value={form.username} onChange={update} minLength="3" maxLength="30" autoComplete="username" required placeholder="musiclover" />
            </label>
          )}
          <label>
            Email
            <input name="email" value={form.email} onChange={update} type="email" autoComplete="email" required placeholder="you@example.com" />
          </label>
          <label>
            Пароль
            <span className="password-field">
              <input name="password" value={form.password} onChange={update} type={showPassword ? 'text' : 'password'} minLength={isRegister ? 8 : 1} maxLength="72" autoComplete={isRegister ? 'new-password' : 'current-password'} required placeholder={isRegister ? 'Не менее 8 символов' : 'Ваш пароль'} />
              <button type="button" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}>{showPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button>
            </span>
          </label>
          {error && <div className="auth-error" role="alert">{error}</div>}
          <button className="auth-submit" type="submit" disabled={submitting}>{submitting ? 'Подождите…' : isRegister ? 'Создать аккаунт' : 'Войти'}</button>
        </form>

        <p className="auth-switch">{isRegister ? 'Уже есть аккаунт?' : 'Ещё нет аккаунта?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Войти' : 'Зарегистрироваться'}</Link></p>
      </section>
    </main>
  );
}
