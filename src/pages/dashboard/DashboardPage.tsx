import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useAuthContext } from '../../lib/AuthContext'
import type { Organization, OrganizationMember, Profile } from '../../types'

interface MemberWithProfile extends OrganizationMember {
  profiles: Profile
}

export default function DashboardPage() {
  const { user } = useAuthContext()
  const navigate = useNavigate()
  const [org, setOrg] = useState<Organization | null>(null)
  const [members, setMembers] = useState<MemberWithProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [userRole, setUserRole] = useState<string | null>(null)

  useEffect(() => {
    async function loadData() {
      if (!user) return

      const { data: memberData } = await supabase
        .from('organization_members')
        .select('*')
        .eq('user_id', user.id)
        .limit(1)
        .single()

      if (!memberData) {
        navigate('/criar-organizacao')
        return
      }

      setUserRole(memberData.role)

      const { data: orgData } = await supabase
        .from('organizations')
        .select('*')
        .eq('id', memberData.org_id)
        .single()

      setOrg(orgData)

      const { data: membersData } = await supabase
        .from('organization_members')
        .select('*, profiles(id, first_name, last_name, avatar_url, created_at)')
        .eq('org_id', memberData.org_id)

      setMembers((membersData as MemberWithProfile[]) ?? [])
      setLoading(false)
    }

    loadData()
  }, [user, navigate])

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/login')
  }

  const roleColors: Record<string, string> = {
    owner: 'bg-violet-500/20 text-violet-300 border-violet-500/30',
    admin: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    member: 'bg-zinc-500/20 text-zinc-300 border-zinc-500/30',
    viewer: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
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
      <header className="border-b border-zinc-800 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-white font-bold text-xl">{org?.name}</h1>
          <p className="text-zinc-400 text-sm">slug: {org?.slug}</p>
        </div>
        <div className="flex items-center gap-4">
          <span className={`text-xs px-2 py-1 rounded-full border ${roleColors[userRole ?? 'member']}`}>
            {userRole}
          </span>
          <button
            onClick={handleLogout}
            className="text-zinc-400 hover:text-white text-sm transition-colors"
          >
            Sair
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-white font-semibold text-lg">
            Membros <span className="text-zinc-500 font-normal text-sm ml-1">{members.length}</span>
          </h2>
          {(userRole === 'owner' || userRole === 'admin') && (
            <button
              onClick={() => navigate('/convidar')}
              className="bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              + Convidar membro
            </button>
          )}
        </div>

        <div className="bg-zinc-800 rounded-2xl border border-zinc-700 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-zinc-700">
                <th className="text-left text-zinc-400 text-sm font-medium px-6 py-4">Membro</th>
                <th className="text-left text-zinc-400 text-sm font-medium px-6 py-4">Role</th>
                <th className="text-left text-zinc-400 text-sm font-medium px-6 py-4">Entrou em</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <tr key={member.id} className="border-b border-zinc-700/50 last:border-0 hover:bg-zinc-700/30 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-violet-600 flex items-center justify-center text-white text-sm font-semibold">
                        {member.profiles?.first_name?.[0]?.toUpperCase() ?? '?'}
                      </div>
                      <span className="text-white text-sm">
                        {member.profiles?.first_name} {member.profiles?.last_name}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`text-xs px-2 py-1 rounded-full border ${roleColors[member.role]}`}>
                      {member.role}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-zinc-400 text-sm">
                    {new Date(member.joined_at).toLocaleDateString('pt-BR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  )
}
