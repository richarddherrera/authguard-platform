import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useAuthContext } from '../../lib/AuthContext'

interface AuditLog {
  id: string
  org_id: string
  user_id: string
  action: string
  metadata: Record<string, unknown> | null
  created_at: string
}

export default function AuditLogsPage() {
  const { user } = useAuthContext()
  const navigate = useNavigate()
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)
  const [userRole, setUserRole] = useState<string | null>(null)

  const roleColors: Record<string, string> = {
    owner: 'text-violet-400',
    admin: 'text-blue-400',
    member: 'text-zinc-400',
    viewer: 'text-yellow-400',
  }

  useEffect(() => {
    async function loadLogs(): Promise<void> {
      if (!user) return

      const { data: memberData } = await supabase
        .from('organization_members')
        .select('org_id, role')
        .eq('user_id', user.id)
        .single()

      if (!memberData) {
        navigate('/dashboard')
        return
      }

      setUserRole(memberData.role)

      const { data: logsData } = await supabase
        .from('audit_logs')
        .select('*')
        .eq('org_id', memberData.org_id)
        .order('created_at', { ascending: false })

      setLogs(logsData ?? [])
      setLoading(false)
    }

    loadLogs()
  }, [user, navigate])

  async function handleDeleteLog(logId: string): Promise<void> {
    const { error } = await supabase
      .from('audit_logs')
      .delete()
      .eq('id', logId)

    if (!error) {
      setLogs(prev => prev.filter(l => l.id !== logId))
    } else {
      console.error('Erro ao deletar log:', error)
    }
  }

  function renderLogMessage(log: AuditLog): JSX.Element {
    if (log.action === 'role.changed' && log.metadata) {
      const from = log.metadata.from as string
      const to = log.metadata.to as string
      const memberName = (log.metadata.member_name as string) || 'um membro'
      const changedByName = (log.metadata.changed_by_name as string) || 'Alguém'
      
      return (
        <div className="flex items-center gap-2">
          <span className="text-xl">🔄</span>
          <span className="text-white">
            <span className="text-zinc-300">{changedByName}</span> alterou o cargo de{' '}
            <span className="text-zinc-300">{memberName}</span>:{' '}
            <span className={`font-semibold ${roleColors[from] || 'text-zinc-400'}`}>
              {from}
            </span>
            {' → '}
            <span className={`font-semibold ${roleColors[to] || 'text-zinc-400'}`}>
              {to}
            </span>
          </span>
        </div>
      )
    }

    return (
      <div className="flex items-center gap-2">
        <span className="text-zinc-500 text-sm">{log.action}</span>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-900 flex items-center justify-center">
        <p className="text-zinc-400">Carregando...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-zinc-900">
      <div className="max-w-5xl mx-auto px-6 py-8">
        <button
          onClick={() => navigate('/dashboard')}
          className="text-zinc-400 hover:text-white text-sm mb-6 transition-colors"
        >
          ← Voltar
        </button>

        <h1 className="text-white text-2xl font-bold mb-6">Histórico de Auditoria</h1>

        {logs.length === 0 ? (
          <div className="flex items-center justify-center py-16">
            <p className="text-zinc-400">Nenhuma ação registrada ainda.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {logs.map((log) => (
              <div
                key={log.id}
                className="bg-zinc-800/50 border border-zinc-700 rounded-xl px-5 py-4 flex items-center justify-between"
              >
                <div className="flex-1">
                  {renderLogMessage(log)}
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-zinc-500 text-sm">
                    {new Date(log.created_at).toLocaleString('pt-BR')}
                  </div>
                  {userRole === 'owner' && (
                    <button
                      onClick={() => handleDeleteLog(log.id)}
                      className="text-zinc-500 hover:text-red-400 transition-colors ml-4"
                      title="Deletar log"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
