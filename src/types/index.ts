export type MemberRole = 'owner' | 'admin' | 'member' | 'viewer'

export interface Organization {
  id: string
  name: string
  slug: string
  created_at: string
}

export interface Profile {
  id: string
  first_name: string | null
  last_name: string | null
  avatar_url: string | null
  created_at: string
}

export interface OrganizationMember {
  id: string
  org_id: string
  user_id: string
  role: MemberRole
  invited_by: string | null
  joined_at: string
}

export interface Invitation {
  id: string
  org_id: string
  email: string
  role: MemberRole
  token: string
  expires_at: string
  accepted: boolean
  created_at: string
}

export interface AuditLog {
  id: string
  org_id: string
  user_id: string
  action: string
  metadata: Record<string, unknown> | null
  created_at: string
}
