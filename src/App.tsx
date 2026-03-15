import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthContext } from './lib/AuthContext'
import InvitePage from './pages/dashboard/InvitePage'
import AuditLogsPage from './pages/dashboard/AuditLogsPage'


// Páginas — vamos criar em seguida
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import DashboardPage from './pages/dashboard/DashboardPage'
import CreateOrgPage from './pages/dashboard/CreateOrgPage'

// Componente que protege rotas privadas
function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuthContext()

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-900 flex items-center justify-center">
        <span className="text-zinc-400 text-sm">Carregando...</span>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rotas públicas */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/cadastro" element={<RegisterPage />} />

        {/* Rotas privadas — só acessa se estiver logado */}
        <Route path="/dashboard" element={
          <PrivateRoute>
            <DashboardPage />
          </PrivateRoute>
        } />
        <Route path="/criar-organizacao" element={
          <PrivateRoute>
            <CreateOrgPage />
          </PrivateRoute>
        } />
        <Route path="/convidar" element={
          <PrivateRoute>
            <InvitePage />
          </PrivateRoute>
        } />
        <Route path="/audit-logs" element={
          <PrivateRoute>
            <AuditLogsPage />
          </PrivateRoute>
        } />

        {/* Redireciona a raiz para o login */}
        <Route path="/" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
    


  )
  
}
