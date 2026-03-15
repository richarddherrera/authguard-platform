import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useAuthContext } from '../../lib/AuthContext'

export default function CreateOrgPage() {
  const { user } = useAuthContext()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function generateSlug(value: string) {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim()
  }

  function handleNameChange(e: React.ChangeEvent<HTMLInputElement>) {
    const value = e.target.value
    setName(value)
    setSlug(generateSlug(value))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!user) return
    setLoading(true)
    setError(null)

    const { error: orgError } = await supabase
      .from('organizations')
      .insert({ name, slug })

    if (orgError) {
      setError(orgError.message.includes('unique') ? 'Esse slug já está em uso. Tente outro nome.' : 'Erro ao criar organização.')
      setLoading(false)
      return
    }

    const { data: orgData, error: selectError } = await supabase
      .from('organizations')
      .select('id')
      .eq('slug', slug)
      .single()

    if (selectError || !orgData) {
      setError('Erro ao localizar organização criada.')
      setLoading(false)
      return
    }

    const { error: memberError } = await supabase
      .from('organization_members')
      .insert({ org_id: orgData.id, user_id: user.id, role: 'owner' })

    if (memberError) {
      setError('Erro ao configurar organização.')
      setLoading(false)
      return
    }

    navigate('/dashboard')
  }

  return (
    <div className="min-h-screen bg-zinc-900 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white">Crie sua organização</h1>
          <p className="text-zinc-400 mt-2">Você será o administrador principal</p>
        </div>
        <div className="bg-zinc-800 rounded-2xl p-8 border border-zinc-700">
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3 mb-6">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-2">
                Nome da organização
              </label>
              <input
                type="text"
                value={name}
                onChange={handleNameChange}
                placeholder="Minha Empresa"
                required
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-3 text-white placeholder-zinc-500 focus:outline-none focus:border-violet-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-2">
                Slug <span className="text-zinc-500 font-normal">(identificador único)</span>
              </label>
              <input
                type="text"
                value={slug}
                onChange={e => setSlug(generateSlug(e.target.value))}
                placeholder="minha-empresa"
                required
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-3 text-white placeholder-zinc-500 focus:outline-none focus:border-violet-500 transition-colors"
              />
              <p className="text-zinc-500 text-xs mt-1">Gerado automaticamente a partir do nome</p>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-violet-600 hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-lg py-3 transition-colors"
            >
              {loading ? 'Criando...' : 'Criar organização'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
