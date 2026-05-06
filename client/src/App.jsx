import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import RoutesListPage from './pages/routes/RoutesListPage';
import RouteDetailPage from './pages/routes/RouteDetailPage';
import RouteFormPage from './pages/routes/RouteFormPage';
import ExperiencesListPage from './pages/experiences/ExperiencesListPage';
import ExperienceDetailPage from './pages/experiences/ExperienceDetailPage';
import ExperienceFormPage from './pages/experiences/ExperienceFormPage';
import ProfilePage from './pages/ProfilePage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <AuthProvider>
      <div className="app">
        <Navbar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/routes" element={<RoutesListPage />} />
            <Route path="/routes/new" element={<ProtectedRoute><RouteFormPage /></ProtectedRoute>} />
            <Route path="/routes/:id" element={<RouteDetailPage />} />
            <Route path="/routes/:id/edit" element={<ProtectedRoute><RouteFormPage /></ProtectedRoute>} />
            <Route path="/experiences" element={<ExperiencesListPage />} />
            <Route path="/experiences/new" element={<ProtectedRoute><ExperienceFormPage /></ProtectedRoute>} />
            <Route path="/experiences/:id" element={<ExperienceDetailPage />} />
            <Route path="/experiences/:id/edit" element={<ProtectedRoute><ExperienceFormPage /></ProtectedRoute>} />
            <Route path="/profile/:id" element={<ProfilePage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </AuthProvider>
  );
}
