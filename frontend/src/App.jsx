import { Navigate, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import EntityPage from './pages/EntityPage.jsx';
import PostDetailPage from './pages/PostDetailPage.jsx';
import PostEditorPage from './pages/PostEditorPage.jsx';
import EventDetailPage from './pages/EventDetailPage.jsx';
import EventEditorPage from './pages/EventEditorPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import AdminPage from './pages/AdminPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/events" element={<HomePage />} />
      <Route path="/charts" element={<HomePage />} />
      <Route path="/bookmarks" element={<HomePage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/discover" element={<HomePage />} />
      <Route path="/artists/:slug" element={<EntityPage type="artist" />} />
      <Route path="/communities/:slug" element={<EntityPage type="community" />} />
      <Route path="/posts/new" element={<PostEditorPage />} />
      <Route path="/posts/:id/edit" element={<PostEditorPage />} />
      <Route path="/posts/:id" element={<PostDetailPage />} />
      <Route path="/events/new" element={<EventEditorPage />} />
      <Route path="/events/:slug/edit" element={<EventEditorPage />} />
      <Route path="/events/:slug" element={<EventDetailPage />} />
      <Route path="/admin" element={<AdminPage />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route path="/home" element={<Navigate to="/" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
