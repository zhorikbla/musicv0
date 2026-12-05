import { Navigate, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/events" element={<HomePage />} />
      <Route path="/charts" element={<HomePage />} />
      <Route path="/bookmarks" element={<HomePage />} />
      <Route path="/profile" element={<HomePage />} />
      <Route path="/discover" element={<HomePage />} />
      <Route path="/artists/:slug" element={<HomePage />} />
      <Route path="/communities/:slug" element={<HomePage />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route path="/home" element={<Navigate to="/" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
