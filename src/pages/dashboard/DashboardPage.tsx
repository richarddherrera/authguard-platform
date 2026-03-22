import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useAuthContext } from '../../lib/AuthContext'
import type { Organization, OrganizationMember, Profile, MemberRole } from '../../types'

interface MemberWithProfile extends OrganizationMember {
  profiles: Profile & { email?: string }
}

interface TestMemberForm {
  firstName: string
  lastName: string
  email: string
  role: MemberRole
}

export default function DashboardPage() {
  const { user } = useAuthContext()
  const navigate = useNavigate()
  const [org, setOrg] = useState<Organization | null>(null)
  const [members, setMembers] = useState<MemberWithProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [userRole, setUserRole] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [testForm, setTestForm] = useState<TestMemberForm>({ firstName: '', lastName: '', email: '', role: 'member' })
  const [addingMember, setAddingMember] = useState(false)

  async function fetchMembers(orgId: string): Promise<MemberWithProfile[]> {
    const { data } = await supabase
      .from('organization_members')
      .select('*, profiles!organization_members_user_id_fkey(id, first_name, last_name, email, avatar_url, created_at)')
      .eq('org_id', orgId)
    return (data as MemberWithProfile[]) ?? []
  }

  useEffect(() => {
    async function loadData(): Promise<void> {
      if (!user) return

      // PASSO 1: Buscar membership do usuário (sem join)
      const { data: memberData, error: memberError } = await supabase
        .from('organization_members')
        .select('org_id, role')
        .eq('user_id', user.id)
        .limit(1)

      if (memberError) {
        console.error('Erro ao buscar membro:', memberError)
        navigate('/criar-organizacao')
        return
      }

      if (!memberData || memberData.length === 0) {
        navigate('/criar-organizacao')
        return
      }

      const member = memberData[0]
      setUserRole(member.role)

      // PASSO 2: Buscar dados da organização separadamente
      const { data: orgData } = await supabase
        .from('organizations')
        .select('*')
        .eq('id', member.org_id)
        .single()

      setOrg(orgData)
      setMembers(await fetchMembers(member.org_id))
      setLoading(false)
    }

    loadData()
  }, [user, navigate])

  async function handleAddTestMember(): Promise<void> {
    if (!org?.id || !testForm.firstName || !testForm.lastName) return
    setAddingMember(true)

    const fakeId = crypto.randomUUID()

    const { error: profileError } = await supabase
      .from('profiles')
      .insert({ id: fakeId, first_name: testForm.firstName, last_name: testForm.lastName, email: testForm.email })

    if (profileError) {
      console.error('Erro ao criar perfil:', profileError)
      setAddingMember(false)
      return
    }

    const { error: memberError } = await supabase
      .from('organization_members')
      .insert({ org_id: org.id, user_id: fakeId, role: testForm.role })

    if (memberError) {
      console.error('Erro ao criar membro:', memberError)
      setAddingMember(false)
      return
    }

    // Registrar no audit log
    await supabase
      .from('audit_logs')
      .insert({
        org_id: org.id,
        user_id: user?.id,
        action: 'test_member_added',
        metadata: {
          member_name: `${testForm.firstName} ${testForm.lastName}`,
          member_email: testForm.email,
          role: testForm.role
        }
      })

    const novoMembro: MemberWithProfile = {
      id: crypto.randomUUID(),
      org_id: org.id,
      user_id: fakeId,
      role: testForm.role,
      invited_by: null,
      joined_at: new Date().toISOString(),
      profiles: {
        id: fakeId,
        first_name: testForm.firstName,
        last_name: testForm.lastName,
        email: testForm.email,
        avatar_url: null,
        created_at: new Date().toISOString()
      }
    }

    setMembers(prev => [...prev, novoMembro])
    setTestForm({ firstName: '', lastName: '', email: '', role: 'member' })
    setShowModal(false)
    setAddingMember(false)
  }

  async function handleRoleChange(memberId: string, newRole: MemberRole, currentRole: string): Promise<void> {
    if (currentRole === 'owner') return

    const { error } = await supabase
      .from('organization_members')
      .update({ role: newRole })
      .eq('id', memberId)

    if (!error) {
      setMembers(prev =>
        prev.map(m => m.id === memberId ? { ...m, role: newRole } : m)
      )

      // Buscar o nome do membro afetado diretamente do banco
      const { data: affectedMemberData } = await supabase
        .from('organization_members')
        .select('user_id')
        .eq('id', memberId)
        .single()

      let memberName = 'um membro'
      if (affectedMemberData?.user_id) {
        const { data: affectedProfile } = await supabase
          .from('profiles')
          .select('first_name, last_name')
          .eq('id', affectedMemberData.user_id)
          .single()
        
        if (affectedProfile?.first_name && affectedProfile?.last_name) {
          memberName = `${affectedProfile.first_name} ${affectedProfile.last_name}`
        }
      }

      // Buscar o nome do usuário que está fazendo a mudança
      let changedByName = 'Alguém'
      if (user?.id) {
        const { data: currentUserProfile } = await supabase
          .from('profiles')
          .select('first_name, last_name')
          .eq('id', user.id)
          .single()
        
        if (currentUserProfile?.first_name && currentUserProfile?.last_name) {
          changedByName = `${currentUserProfile.first_name} ${currentUserProfile.last_name}`
        }
      }

      const { error: logError } = await supabase
        .from('audit_logs')
        .insert({
          org_id: org?.id,
          user_id: user?.id,
          action: 'role.changed',
          metadata: {
            member_id: memberId,
            from: currentRole,
            to: newRole,
            member_name: memberName,
            changed_by_name: changedByName
          }
        })

      if (logError) {
        console.error('Erro ao gravar audit log:', logError)
      }
    }
  }

  async function handleLogout(): Promise<void> {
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

      {showModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 px-4">
          <div className="bg-zinc-800 rounded-2xl p-6 border border-zinc-700 w-full max-w-md">
            <h3 className="text-white font-semibold text-lg mb-5">Adicionar membro de teste</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-zinc-400 mb-1">Nome</label>
                  <input
                    type="text"
                    value={testForm.firstName}
                    onChange={e => setTestForm(prev => ({ ...prev, firstName: e.target.value }))}
                    placeholder="João"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm placeholder-zinc-500 focus:outline-none focus:border-violet-500"
                  />
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-1">Sobrenome</label>
                  <input
                    type="text"
                    value={testForm.lastName}
                    onChange={e => setTestForm(prev => ({ ...prev, lastName: e.target.value }))}
                    placeholder="Silva"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm placeholder-zinc-500 focus:outline-none focus:border-violet-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm text-zinc-400 mb-1">E-mail</label>
                <input
                  type="email"
                  value={testForm.email}
                  onChange={e => setTestForm(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="joao@email.com"
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm placeholder-zinc-500 focus:outline-none focus:border-violet-500"
                />
              </div>
              <div>
                <label className="block text-sm text-zinc-400 mb-1">Role</label>
                <select
                  value={testForm.role}
                  onChange={e => setTestForm(prev => ({ ...prev, role: e.target.value as MemberRole }))}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-violet-500"
                >
                  <option value="admin">Admin</option>
                  <option value="member">Member</option>
                  <option value="viewer">Viewer</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 bg-zinc-700 hover:bg-zinc-600 text-zinc-300 text-sm font-medium py-2 rounded-lg transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleAddTestMember}
                disabled={addingMember || !testForm.firstName || !testForm.lastName}
                className="flex-1 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-sm font-medium py-2 rounded-lg transition-colors"
              >
                {addingMember ? 'Adicionando...' : 'Adicionar'}
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="border-b border-zinc-800 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-white font-bold text-xl">{org?.name}</h1>
          <p className="text-zinc-400 text-sm">slug: {org?.slug}</p>
        </div>
        <div className="flex items-center gap-4">
          <span className={`text-xs px-2 py-1 rounded-full border ${roleColors[userRole ?? 'member']}`}>
            {userRole}
          </span>
          {(userRole === 'owner' || userRole === 'admin') && (
            <button onClick={() => navigate('/audit-logs')} className="text-zinc-400 hover:text-white text-sm transition-colors">
              Ver logs
            </button>
          )}
          <button onClick={handleLogout} className="text-zinc-400 hover:text-white text-sm transition-colors">
            Sair
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-white font-semibold text-lg">
            Membros <span className="text-zinc-500 font-normal text-sm ml-1">{members.length}</span>
          </h2>
          <div className="flex gap-3">
            {userRole === 'owner' && (
              <button
                onClick={() => setShowModal(true)}
                className="bg-zinc-700 hover:bg-zinc-600 text-zinc-300 text-sm font-medium px-4 py-2 rounded-lg transition-colors border border-zinc-600"
              >
                + Membro de teste
              </button>
            )}
            {(userRole === 'owner' || userRole === 'admin') && (
              <button
                onClick={() => navigate('/convidar')}
                className="bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
              >
                + Convidar membro
              </button>
            )}
          </div>
        </div>

        <div className="bg-zinc-800 rounded-2xl border border-zinc-700 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-zinc-700">
                <th className="text-left text-zinc-400 text-sm font-medium px-6 py-4">Membro</th>
                <th className="text-left text-zinc-400 text-sm font-medium px-6 py-4">E-mail</th>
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
                  <td className="px-6 py-4 text-zinc-400 text-sm">
                    {member.profiles?.email ?? '—'}
                  </td>
                  <td className="px-6 py-4">
                    {member.role === 'owner' || userRole === 'viewer' || userRole === 'member' ? (
                      <span className={`text-xs px-2 py-1 rounded-full border ${roleColors[member.role]}`}>
                        {member.role}
                      </span>
                    ) : (
                      <select
                        value={member.role}
                        onChange={e => handleRoleChange(member.id, e.target.value as MemberRole, member.role)}
                        className="bg-zinc-900 border border-zinc-700 text-white text-xs rounded-lg px-2 py-1 focus:outline-none focus:border-violet-500"
                      >
                        <option value="admin">admin</option>
                        <option value="member">member</option>
                        <option value="viewer">viewer</option>
                      </select>
                    )}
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
