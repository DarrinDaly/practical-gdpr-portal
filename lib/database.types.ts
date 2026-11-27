// Generated from the Supabase schema (public). Regenerate after schema changes.

export type Database = {
  __InternalSupabase: { PostgrestVersion: '17.1' }
  public: {
    Tables: {
      actions: {
        Row: {
          completed_at: string | null; created_at: string; due_date: string | null; id: string
          org_id: string; owner_name: string | null; risk_id: string
          status: Database['public']['Enums']['action_status']; title: string; updated_at: string
        }
        Insert: {
          completed_at?: string | null; created_at?: string; due_date?: string | null; id?: string
          org_id: string; owner_name?: string | null; risk_id: string
          status?: Database['public']['Enums']['action_status']; title: string; updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['actions']['Insert']>
        Relationships: [
          { foreignKeyName: 'actions_risk_id_org_id_fkey'; columns: ['risk_id', 'org_id']; isOneToOne: false; referencedRelation: 'risks'; referencedColumns: ['id', 'org_id'] },
        ]
      }
      memberships: {
        Row: { created_at: string; org_id: string; role: Database['public']['Enums']['member_role']; user_id: string }
        Insert: { created_at?: string; org_id: string; role?: Database['public']['Enums']['member_role']; user_id: string }
        Update: Partial<Database['public']['Tables']['memberships']['Insert']>
        Relationships: [
          { foreignKeyName: 'memberships_org_id_fkey'; columns: ['org_id']; isOneToOne: false; referencedRelation: 'organisations'; referencedColumns: ['id'] },
          { foreignKeyName: 'memberships_user_id_fkey'; columns: ['user_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
        ]
      }
      organisations: {
        Row: { created_at: string; id: string; name: string; updated_at: string }
        Insert: { created_at?: string; id?: string; name: string; updated_at?: string }
        Update: Partial<Database['public']['Tables']['organisations']['Insert']>
        Relationships: []
      }
      profiles: {
        Row: { created_at: string; email: string | null; full_name: string | null; id: string; is_dpo: boolean; updated_at: string }
        Insert: { created_at?: string; email?: string | null; full_name?: string | null; id: string; is_dpo?: boolean; updated_at?: string }
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>
        Relationships: []
      }
      risks: {
        Row: {
          activity_id: string; created_at: string; description: string | null; id: string; impact: number
          likelihood: number; org_id: string; score: number | null; title: string; updated_at: string
        }
        Insert: {
          activity_id: string; created_at?: string; description?: string | null; id?: string; impact: number
          likelihood: number; org_id: string; title: string; updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['risks']['Insert']>
        Relationships: [
          { foreignKeyName: 'risks_activity_id_org_id_fkey'; columns: ['activity_id', 'org_id']; isOneToOne: false; referencedRelation: 'ropa_activities'; referencedColumns: ['id', 'org_id'] },
        ]
      }
      ropa_activities: {
        Row: {
          created_at: string; data_categories: string | null; data_subjects: string | null; department: string | null
          id: string; international_transfers: string | null; last_reviewed: string | null; lawful_basis: string | null
          name: string; org_id: string; owner_name: string | null; processors: string | null; purpose: string | null
          recipients: string | null; ref: string | null; retention: string | null; security_measures: string | null
          special_category_basis: string | null; updated_at: string
        }
        Insert: {
          created_at?: string; data_categories?: string | null; data_subjects?: string | null; department?: string | null
          id?: string; international_transfers?: string | null; last_reviewed?: string | null; lawful_basis?: string | null
          name: string; org_id: string; owner_name?: string | null; processors?: string | null; purpose?: string | null
          recipients?: string | null; ref?: string | null; retention?: string | null; security_measures?: string | null
          special_category_basis?: string | null; updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['ropa_activities']['Insert']>
        Relationships: [
          { foreignKeyName: 'ropa_activities_org_id_fkey'; columns: ['org_id']; isOneToOne: false; referencedRelation: 'organisations'; referencedColumns: ['id'] },
        ]
      }
      dsar_requests: {
        Row: {
          id: string; org_id: string; ref: string | null; requester_name: string; requester_contact: string | null
          request_type: Database['public']['Enums']['request_type']; details: string | null; received_on: string
          due_on: string; extended: boolean; extension_reason: string | null; identity_verified: boolean
          status: Database['public']['Enums']['request_status']; closed_on: string | null; outcome_notes: string | null
          created_by: string | null; created_at: string; updated_at: string
        }
        Insert: {
          id?: string; org_id: string; ref?: string | null; requester_name: string; requester_contact?: string | null
          request_type?: Database['public']['Enums']['request_type']; details?: string | null; received_on?: string
          due_on?: string; extended?: boolean; extension_reason?: string | null; identity_verified?: boolean
          status?: Database['public']['Enums']['request_status']; closed_on?: string | null; outcome_notes?: string | null
          created_by?: string | null; created_at?: string; updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['dsar_requests']['Insert']>
        Relationships: []
      }
      incidents: {
        Row: {
          id: string; org_id: string; ref: string | null; title: string; description: string | null
          discovered_at: string; occurred_at: string | null; data_affected: string | null; people_affected: number | null
          containment: string | null; risk_level: Database['public']['Enums']['incident_risk']; assessment_notes: string | null
          dpc_notified_at: string | null; dpc_reference: string | null; individuals_notified_at: string | null
          status: Database['public']['Enums']['incident_status']; closed_at: string | null; reported_by: string | null
          created_at: string; updated_at: string
        }
        Insert: {
          id?: string; org_id: string; ref?: string | null; title: string; description?: string | null
          discovered_at?: string; occurred_at?: string | null; data_affected?: string | null; people_affected?: number | null
          containment?: string | null; risk_level?: Database['public']['Enums']['incident_risk']; assessment_notes?: string | null
          dpc_notified_at?: string | null; dpc_reference?: string | null; individuals_notified_at?: string | null
          status?: Database['public']['Enums']['incident_status']; closed_at?: string | null; reported_by?: string | null
          created_at?: string; updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['incidents']['Insert']>
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: { [_ in never]: never }
    Enums: {
      action_status: 'not_started' | 'in_progress' | 'done'
      member_role: 'owner' | 'editor' | 'viewer'
      request_type: 'access' | 'erasure' | 'rectification' | 'restriction' | 'portability' | 'objection' | 'other'
      request_status: 'open' | 'completed' | 'refused' | 'withdrawn'
      incident_risk: 'not_assessed' | 'unlikely' | 'risk' | 'high_risk'
      incident_status: 'open' | 'closed'
    }
    CompositeTypes: { [_ in never]: never }
  }
}
