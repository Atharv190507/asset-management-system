import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AppLayout } from './components/layout/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { AssetsPage } from './pages/AssetsPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { EmployeesPage } from './pages/EmployeesPage';
import { AssignmentsPage } from './pages/AssignmentsPage';
import { UsersPage } from './pages/UsersPage';
import { MaintenancePage } from './pages/MaintenancePage';

function ProtectedRoute({ children }) {
  const { isAuthenticated, checking } = useAuth();
  if (checking) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'var(--bg)' }}>
        <span className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
          Verifying session…
        </span>
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<DashboardPage />} />
            <Route path="/assets" element={<AssetsPage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/assignments" element={<AssignmentsPage />} />
            <Route path="/employees" element={<EmployeesPage />} />
            <Route path="/users" element={<UsersPage />} />
            <Route path="/maintenance" element={<MaintenancePage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ToastProvider>
    </AuthProvider>
  );
}
