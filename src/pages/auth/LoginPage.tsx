import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'

export default function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleLogin(e: React.FormEvent): Promise<void> {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const { data: authData, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      setError('E-mail ou senha incorretos.')
      setLoading(false)
      return
    }

    // PASSO 1: Verificar se o usuário tem org (query simples, sem join)
    if (authData.user) {
      const { data: memberData, error: memberError } = await supabase
        .from('organization_members')
        .select('org_id, role')
        .eq('user_id', authData.user.id)
        .limit(1)

      if (memberError) {
        console.error('Erro ao verificar org:', memberError)
        navigate('/criar-organizacao')
        return
      }

      if (!memberData || memberData.length === 0) {
        navigate('/criar-organizacao')
        return
      }

      // PASSO 2: Buscar dados da organização separadamente
      const orgId = memberData[0].org_id
      const { data: orgData } = await supabase
        .from('organizations')
        .select('id, name, slug')
        .eq('id', orgId)
        .single()

      if (orgData) {
        // Redireciona para dashboard com os dados da org
        navigate('/dashboard')
      } else {
        navigate('/criar-organizacao')
      }
    }
  }

  return (
    <div className="min-h-screen bg-zinc-900 flex items-center justify-center px-4">
      <div className="w-full max-w-md">

        {/* Logo / Título */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white">AuthGuard</h1>
          <p className="text-zinc-400 mt-2">Entre na sua conta</p>
        </div>

        {/* Card do formulário */}
        <div className="bg-zinc-800 rounded-2xl p-8 border border-zinc-700">

          {/* Mensagem de erro */}
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3 mb-6">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">

            {/* Campo email */}
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-2">
                E-mail
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="seu@email.com"
                required
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-3 text-white placeholder-zinc-500 focus:outline-none focus:border-violet-500 transition-colors"
              />
            </div>

            {/* Campo senha */}
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-2">
                Senha
              </label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-3 text-white placeholder-zinc-500 focus:outline-none focus:border-violet-500 transition-colors"
              />
            </div>

            {/* Botão */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-violet-600 hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-lg py-3 transition-colors"
            >
              {loading ? 'Entrando...' : 'Entrar'}
            </button>

          </form>

          {/* Link para cadastro */}
          <p className="text-center text-zinc-400 text-sm mt-6">
            Não tem conta?{' '}
            <Link to="/cadastro" className="text-violet-400 hover:text-violet-300 font-medium">
              Criar conta
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
