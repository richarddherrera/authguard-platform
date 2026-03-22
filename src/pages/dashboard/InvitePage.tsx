import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useAuthContext } from '../../lib/AuthContext'
import type { MemberRole } from '../../types'

export default function InvitePage() {
  const { user } = useAuthContext()
  const navigate = useNavigate()
  const [orgId, setOrgId] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<MemberRole>('member')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadOrg(): Promise<void> {
      if (!user) return
      
      // Buscar membership do usuário (sem join)
      const { data, error: memberError } = await supabase
        .from('organization_members')
        .select('org_id, role')
        .eq('user_id', user.id)
        .limit(1)

      if (memberError) {
        console.error('Erro ao buscar organização:', memberError)
        navigate('/dashboard')
        return
      }

      if (!data || data.length === 0 || (data[0].role !== 'owner' && data[0].role !== 'admin')) {
        navigate('/dashboard')
        return
      }
      
      setOrgId(data[0].org_id)
    }
    loadOrg()
  }, [user, navigate])

  async function handleInvite(e: React.FormEvent): Promise<void> {
    e.preventDefault()
    if (!orgId) return
    setLoading(true)
    setError(null)

    const { error } = await supabase
      .from('invitations')
      .insert({ org_id: orgId, email, role })

    if (error) {
      setError('Erro ao criar convite. Tente novamente.')
      setLoading(false)
      return
    }

    // Registrar no audit log
    await supabase
      .from('audit_logs')
      .insert({
        org_id: orgId,
        user_id: user?.id,
        action: 'member.invited',
        metadata: {
          invited_email: email,
          role: role
        }
      })

    setSuccess(true)
    setLoading(false)
  }

  if (success) {
    return (
      <div className="min-h-screen bg-zinc-900 flex items-center justify-center px-4">
        <div className="w-full max-w-md text-center">
          <div className="bg-zinc-800 rounded-2xl p-8 border border-zinc-700">
            <div className="text-4xl mb-4">✉️</div>
            <h2 className="text-xl font-bold text-white mb-2">Convite enviado!</h2>
            <p className="text-zinc-400 text-sm mb-6">
              O convite para <span className="text-white font-medium">{email}</span> foi criado com sucesso.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => { setSuccess(false); setEmail('') }}
                className="flex-1 bg-zinc-700 hover:bg-zinc-600 text-white text-sm font-medium py-2 rounded-lg transition-colors"
              >
                Novo convite
              </button>
              <button
                onClick={() => navigate('/dashboard')}
                className="flex-1 bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium py-2 rounded-lg transition-colors"
              >
                Voltar
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-zinc-900 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white">Convidar membro</h1>
          <p className="text-zinc-400 mt-2">O convite expira em 48 horas</p>
        </div>
        <div className="bg-zinc-800 rounded-2xl p-8 border border-zinc-700">
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3 mb-6">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}
          <form onSubmit={handleInvite} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-2">
                E-mail do convidado
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="colega@empresa.com"
                required
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-3 text-white placeholder-zinc-500 focus:outline-none focus:border-violet-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-2">
                Cargo (role)
              </label>
              <select
                value={role}
                onChange={e => setRole(e.target.value as MemberRole)}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-violet-500 transition-colors"
              >
                <option value="admin">Admin — gerencia membros</option>
                <option value="member">Member — acesso padrão</option>
                <option value="viewer">Viewer — somente leitura</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-violet-600 hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-lg py-3 transition-colors"
            >
              {loading ? 'Enviando...' : 'Enviar convite'}
            </button>
          </form>
          <button
            onClick={() => navigate('/dashboard')}
            className="w-full mt-3 text-zinc-400 hover:text-white text-sm transition-colors"
          >
            ← Voltar para o dashboard
          </button>
        </div>
      </div>
    </div>
  )
}
