// finance-frontend/src/App.tsx
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { AppLayout } from "./layout/AppLayout";
import { AuthPage } from "./pages/AuthPage";
import { DashboardPage } from "./pages/DashboardPage";
import { AccountsPage } from "./pages/AccountsPage";
import { AccountDetailPage } from "./pages/AccountDetailPage";
import { RulesPage } from "./pages/RulesPage";
import { ImportPage } from "./pages/ImportPage";


function ProtectedApp() {
  const { isAuthed, initializing } = useAuth();

  if (initializing) {
    return (
      <div className="stack">
        <div className="card">
          <div className="muted">Loading...</div>
        </div>
      </div>
    );
  }

  if (!isAuthed) return <Navigate to="/login" replace />;

  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/accounts" element={<AccountsPage />} />
        <Route path="/accounts/:accountKey" element={<AccountDetailPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
        <Route path="/rules" element={<RulesPage />} />
        <Route path="/import" element={<ImportPage />} />
      </Routes>
    </AppLayout>
  );
}

export default function App() {
  const { isAuthed } = useAuth();

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={isAuthed ? <Navigate to="/" replace /> : <AuthPage />} />
        <Route path="/*" element={<ProtectedApp />} />
      </Routes>
    </BrowserRouter>
  );
}
