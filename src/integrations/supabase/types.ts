export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          at: string
          details: NonNullable<Json>
          entity: string
          entity_id: string | null
          id: number
          org_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          at?: string
          details?: NonNullable<Json>
          entity: string
          entity_id?: string | null
          id?: never
          org_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          at?: string
          details?: NonNullable<Json>
          entity?: string
          entity_id?: string | null
          id?: never
          org_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      biz_categories: {
        Row: {
          active: boolean
          id: string
          kind: string
          name: string
          org_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          id?: string
          kind: string
          name: string
          org_id: string
        }
        Update: {
          active?: boolean
          id?: string
          kind?: string
          name?: string
          org_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "biz_categories_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      biz_contacts: {
        Row: {
          created_at: string
          email: string
          id: string
          kind: string
          name: string
          notes: string
          org_id: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string
          id?: string
          kind: string
          name: string
          notes?: string
          org_id: string
          phone?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          kind?: string
          name?: string
          notes?: string
          org_id?: string
          phone?: string
        }
        Relationships: [
          {
            foreignKeyName: "biz_contacts_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      biz_employees: {
        Row: {
          active: boolean
          created_at: string
          email: string
          id: string
          name: string
          org_id: string
          pay_day: number
          phone: string
          salary: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          email?: string
          id?: string
          name: string
          org_id: string
          pay_day?: number
          phone?: string
          salary?: number
        }
        Update: {
          active?: boolean
          created_at?: string
          email?: string
          id?: string
          name?: string
          org_id?: string
          pay_day?: number
          phone?: string
          salary?: number
        }
        Relationships: [
          {
            foreignKeyName: "biz_employees_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      biz_entries: {
        Row: {
          amount: number
          category: string
          contact_id: string | null
          created_at: string
          description: string
          due_on: string
          expense_type: string
          id: string
          kind: string
          method: string
          org_id: string
          planned_method: string
          settled_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string
          contact_id?: string | null
          created_at?: string
          description: string
          due_on: string
          expense_type?: string
          id?: string
          kind: string
          method?: string
          org_id: string
          planned_method?: string
          settled_at?: string | null
          status?: string
        }
        Update: {
          amount?: number
          category?: string
          contact_id?: string | null
          created_at?: string
          description?: string
          due_on?: string
          expense_type?: string
          id?: string
          kind?: string
          method?: string
          org_id?: string
          planned_method?: string
          settled_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "biz_entries_org_id_contact_id_fkey"
            columns: ["org_id", "contact_id"]
            isOneToOne: false
            referencedRelation: "biz_contacts"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "biz_entries_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      biz_goals: {
        Row: {
          active: boolean
          created_at: string
          created_by: string
          ends_on: string
          id: string
          metric: string
          name: string
          org_id: string
          period: string
          starts_on: string
          target: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string
          ends_on: string
          id?: string
          metric: string
          name: string
          org_id: string
          period: string
          starts_on: string
          target: number
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string
          ends_on?: string
          id?: string
          metric?: string
          name?: string
          org_id?: string
          period?: string
          starts_on?: string
          target?: number
        }
        Relationships: [
          {
            foreignKeyName: "biz_goals_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      bs_appointment_items: {
        Row: {
          appointment_id: string
          catalog_id: string
          duration: number
          id: string
          kind: string
          name: string
          org_id: string
          price: number
          quantity: number
        }
        ComputedFields: never
        Insert: {
          appointment_id: string
          catalog_id: string
          duration: number
          id?: string
          kind: string
          name: string
          org_id: string
          price: number
          quantity: number
        }
        Update: {
          appointment_id?: string
          catalog_id?: string
          duration?: number
          id?: string
          kind?: string
          name?: string
          org_id?: string
          price?: number
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "bs_appointment_items_org_id_appointment_id_fkey"
            columns: ["org_id", "appointment_id"]
            isOneToOne: false
            referencedRelation: "bs_appointments"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "bs_appointment_items_org_id_catalog_id_fkey"
            columns: ["org_id", "catalog_id"]
            isOneToOne: false
            referencedRelation: "bs_catalog"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      bs_appointments: {
        Row: {
          client_id: string
          completed_at: string | null
          created_at: string
          ends_at: string
          id: string
          notes: string
          org_id: string
          professional_id: string
          starts_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          completed_at?: string | null
          created_at?: string
          ends_at: string
          id?: string
          notes?: string
          org_id: string
          professional_id: string
          starts_at: string
          status?: string
        }
        Update: {
          client_id?: string
          completed_at?: string | null
          created_at?: string
          ends_at?: string
          id?: string
          notes?: string
          org_id?: string
          professional_id?: string
          starts_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "bs_appointments_org_id_client_id_fkey"
            columns: ["org_id", "client_id"]
            isOneToOne: false
            referencedRelation: "bs_clients"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "bs_appointments_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bs_appointments_org_id_professional_id_fkey"
            columns: ["org_id", "professional_id"]
            isOneToOne: false
            referencedRelation: "bs_professionals"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      bs_blocks: {
        Row: {
          active: boolean
          ends_at: string
          id: string
          org_id: string
          professional_id: string
          reason: string
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          ends_at: string
          id?: string
          org_id: string
          professional_id: string
          reason: string
          starts_at: string
        }
        Update: {
          active?: boolean
          ends_at?: string
          id?: string
          org_id?: string
          professional_id?: string
          reason?: string
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bs_blocks_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bs_blocks_org_id_professional_id_fkey"
            columns: ["org_id", "professional_id"]
            isOneToOne: false
            referencedRelation: "bs_professionals"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      bs_catalog: {
        Row: {
          active: boolean
          created_at: string
          duration: number
          id: string
          kind: string
          name: string
          org_id: string
          price: number
          stock: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          duration?: number
          id?: string
          kind?: string
          name: string
          org_id: string
          price: number
          stock?: number
        }
        Update: {
          active?: boolean
          created_at?: string
          duration?: number
          id?: string
          kind?: string
          name?: string
          org_id?: string
          price?: number
          stock?: number
        }
        Relationships: [
          {
            foreignKeyName: "bs_catalog_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      bs_clients: {
        Row: {
          active: boolean
          created_at: string
          email: string
          id: string
          name: string
          notes: string
          org_id: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          email?: string
          id?: string
          name: string
          notes?: string
          org_id: string
          phone?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          email?: string
          id?: string
          name?: string
          notes?: string
          org_id?: string
          phone?: string
        }
        Relationships: [
          {
            foreignKeyName: "bs_clients_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      bs_club_members: {
        Row: {
          client_id: string
          ends_on: string
          id: string
          org_id: string
          plan_id: string
          starts_on: string
          status: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          ends_on: string
          id?: string
          org_id: string
          plan_id: string
          starts_on: string
          status?: string
        }
        Update: {
          client_id?: string
          ends_on?: string
          id?: string
          org_id?: string
          plan_id?: string
          starts_on?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "bs_club_members_org_id_client_id_fkey"
            columns: ["org_id", "client_id"]
            isOneToOne: false
            referencedRelation: "bs_clients"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "bs_club_members_org_id_plan_id_fkey"
            columns: ["org_id", "plan_id"]
            isOneToOne: false
            referencedRelation: "bs_club_plans"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      bs_club_payments: {
        Row: {
          amount: number
          id: string
          member_id: string
          method: string
          org_id: string
          paid_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          id?: string
          member_id: string
          method: string
          org_id: string
          paid_at?: string
        }
        Update: {
          amount?: number
          id?: string
          member_id?: string
          method?: string
          org_id?: string
          paid_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bs_club_payments_org_id_member_id_fkey"
            columns: ["org_id", "member_id"]
            isOneToOne: false
            referencedRelation: "bs_club_members"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      bs_club_plans: {
        Row: {
          active: boolean
          amount: number
          benefits: string
          id: string
          name: string
          org_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          amount: number
          benefits?: string
          id?: string
          name: string
          org_id: string
        }
        Update: {
          active?: boolean
          amount?: number
          benefits?: string
          id?: string
          name?: string
          org_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bs_club_plans_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      bs_commission_rates: {
        Row: {
          org_id: string
          professional_id: string
          rate: number
        }
        ComputedFields: never
        Insert: {
          org_id: string
          professional_id: string
          rate: number
        }
        Update: {
          org_id?: string
          professional_id?: string
          rate?: number
        }
        Relationships: [
          {
            foreignKeyName: "bs_commission_rates_org_id_professional_id_fkey"
            columns: ["org_id", "professional_id"]
            isOneToOne: false
            referencedRelation: "bs_professionals"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      bs_expenses: {
        Row: {
          amount: number
          category: string
          created_at: string
          description: string
          id: string
          method: string
          org_id: string
          spent_on: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string
          created_at?: string
          description: string
          id?: string
          method?: string
          org_id: string
          spent_on: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          description?: string
          id?: string
          method?: string
          org_id?: string
          spent_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "bs_expenses_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      bs_goals: {
        Row: {
          ends_on: string
          id: string
          name: string
          org_id: string
          starts_on: string
          target: number
        }
        ComputedFields: never
        Insert: {
          ends_on: string
          id?: string
          name: string
          org_id: string
          starts_on: string
          target: number
        }
        Update: {
          ends_on?: string
          id?: string
          name?: string
          org_id?: string
          starts_on?: string
          target?: number
        }
        Relationships: [
          {
            foreignKeyName: "bs_goals_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      bs_professionals: {
        Row: {
          active: boolean
          created_at: string
          id: string
          name: string
          org_id: string
          specialty: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          name: string
          org_id: string
          specialty?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          name?: string
          org_id?: string
          specialty?: string
        }
        Relationships: [
          {
            foreignKeyName: "bs_professionals_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      bs_sales: {
        Row: {
          amount: number
          appointment_id: string
          commission: number
          commission_rate: number
          id: string
          method: string
          org_id: string
          paid_at: string
          reversed_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          appointment_id: string
          commission: number
          commission_rate: number
          id?: string
          method: string
          org_id: string
          paid_at?: string
          reversed_at?: string | null
        }
        Update: {
          amount?: number
          appointment_id?: string
          commission?: number
          commission_rate?: number
          id?: string
          method?: string
          org_id?: string
          paid_at?: string
          reversed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bs_sales_org_id_appointment_id_fkey"
            columns: ["org_id", "appointment_id"]
            isOneToOne: false
            referencedRelation: "bs_appointments"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      bs_settings: {
        Row: {
          address: string
          booking_code: string | null
          booking_enabled: boolean
          closing_time: string
          opening_time: string
          org_id: string
          phone: string
          working_days: number[]
        }
        ComputedFields: never
        Insert: {
          address?: string
          booking_code?: string | null
          booking_enabled?: boolean
          closing_time?: string
          opening_time?: string
          org_id: string
          phone?: string
          working_days?: number[]
        }
        Update: {
          address?: string
          booking_code?: string | null
          booking_enabled?: boolean
          closing_time?: string
          opening_time?: string
          org_id?: string
          phone?: string
          working_days?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "bs_settings_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      hosp_breakfast: {
        Row: {
          day: string
          id: string
          org_id: string
          served_at: string
          served_by: string
          stay_guest_id: string
        }
        ComputedFields: never
        Insert: {
          day: string
          id?: string
          org_id: string
          served_at?: string
          served_by?: string
          stay_guest_id: string
        }
        Update: {
          day?: string
          id?: string
          org_id?: string
          served_at?: string
          served_by?: string
          stay_guest_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hosp_breakfast_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hosp_breakfast_stay_guest_id_fkey"
            columns: ["stay_guest_id"]
            isOneToOne: false
            referencedRelation: "hosp_stay_guests"
            referencedColumns: ["id"]
          },
        ]
      }
      hosp_charges: {
        Row: {
          amount: number
          category: string
          created_at: string
          description: string
          id: string
          org_id: string
          reservation_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string
          created_at?: string
          description?: string
          id?: string
          org_id: string
          reservation_id: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          description?: string
          id?: string
          org_id?: string
          reservation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hosp_charges_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hosp_charges_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "hosp_reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      hosp_documents: {
        Row: {
          created_at: string
          file_name: string
          guest_link_id: string | null
          id: string
          label: string
          mime: string
          org_id: string
          path: string
          reservation_id: string
          size: number
          stay_guest_id: string | null
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          guest_link_id?: string | null
          id?: string
          label?: string
          mime: string
          org_id: string
          path: string
          reservation_id: string
          size: number
          stay_guest_id?: string | null
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          file_name?: string
          guest_link_id?: string | null
          id?: string
          label?: string
          mime?: string
          org_id?: string
          path?: string
          reservation_id?: string
          size?: number
          stay_guest_id?: string | null
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hosp_documents_guest_link_id_fkey"
            columns: ["guest_link_id"]
            isOneToOne: false
            referencedRelation: "hosp_guest_links"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hosp_documents_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hosp_documents_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "hosp_reservations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hosp_documents_stay_guest_id_fkey"
            columns: ["stay_guest_id"]
            isOneToOne: false
            referencedRelation: "hosp_stay_guests"
            referencedColumns: ["id"]
          },
        ]
      }
      hosp_expenses: {
        Row: {
          amount: number
          category: string
          description: string
          expense_type: string
          id: string
          method: string
          org_id: string
          spent_on: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string
          description?: string
          expense_type?: string
          id?: string
          method?: string
          org_id: string
          spent_on?: string
        }
        Update: {
          amount?: number
          category?: string
          description?: string
          expense_type?: string
          id?: string
          method?: string
          org_id?: string
          spent_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "hosp_expenses_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      hosp_guest_links: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          org_id: string
          reservation_id: string
          revoked_at: string | null
          submission: Json | null
          submitted_at: string | null
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          org_id: string
          reservation_id: string
          revoked_at?: string | null
          submission?: Json | null
          submitted_at?: string | null
          token_hash: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          org_id?: string
          reservation_id?: string
          revoked_at?: string | null
          submission?: Json | null
          submitted_at?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "hosp_guest_links_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hosp_guest_links_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "hosp_reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      hosp_guests: {
        Row: {
          address: string
          birth_date: string | null
          created_at: string
          document: string
          email: string
          full_name: string
          id: string
          notes: string
          org_id: string
          phone: string
          preferences: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          birth_date?: string | null
          created_at?: string
          document?: string
          email?: string
          full_name: string
          id?: string
          notes?: string
          org_id: string
          phone?: string
          preferences?: string
        }
        Update: {
          address?: string
          birth_date?: string | null
          created_at?: string
          document?: string
          email?: string
          full_name?: string
          id?: string
          notes?: string
          org_id?: string
          phone?: string
          preferences?: string
        }
        Relationships: [
          {
            foreignKeyName: "hosp_guests_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      hosp_payment_corrections: {
        Row: {
          actor_id: string
          at: string
          org_id: string
          original_id: string
          replacement_id: string
          reversal_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          at?: string
          org_id: string
          original_id: string
          replacement_id: string
          reversal_id: string
        }
        Update: {
          actor_id?: string
          at?: string
          org_id?: string
          original_id?: string
          replacement_id?: string
          reversal_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hosp_payment_corrections_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hosp_payment_corrections_original_id_fkey"
            columns: ["original_id"]
            isOneToOne: true
            referencedRelation: "hosp_payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hosp_payment_corrections_replacement_id_fkey"
            columns: ["replacement_id"]
            isOneToOne: true
            referencedRelation: "hosp_payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hosp_payment_corrections_reversal_id_fkey"
            columns: ["reversal_id"]
            isOneToOne: true
            referencedRelation: "hosp_payments"
            referencedColumns: ["id"]
          },
        ]
      }
      hosp_payments: {
        Row: {
          amount: number
          fee: number
          id: string
          kind: string
          method: string
          org_id: string
          paid_at: string
          reservation_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          fee?: number
          id?: string
          kind?: string
          method?: string
          org_id: string
          paid_at?: string
          reservation_id: string
        }
        Update: {
          amount?: number
          fee?: number
          id?: string
          kind?: string
          method?: string
          org_id?: string
          paid_at?: string
          reservation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hosp_payments_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hosp_payments_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "hosp_reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      hosp_rates: {
        Row: {
          ends_on: string
          id: string
          org_id: string
          rate: number
          room_id: string
          starts_on: string
        }
        ComputedFields: never
        Insert: {
          ends_on: string
          id?: string
          org_id: string
          rate: number
          room_id: string
          starts_on: string
        }
        Update: {
          ends_on?: string
          id?: string
          org_id?: string
          rate?: number
          room_id?: string
          starts_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "hosp_rates_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hosp_rates_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "hosp_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      hosp_reservations: {
        Row: {
          adults: number
          cancelled_at: string | null
          check_in: string
          check_in_time: string
          check_out: string
          check_out_time: string
          checked_in_at: string | null
          checked_out_at: string | null
          children: number
          created_at: string
          daily_rate: number
          discount: number
          fees: number
          guest_id: string
          id: string
          notes: string
          org_id: string
          payment_method: string
          room_id: string
          status: Database["public"]["Enums"]["hosp_res_status"]
        }
        ComputedFields: never
        Insert: {
          adults?: number
          cancelled_at?: string | null
          check_in: string
          check_in_time?: string
          check_out: string
          check_out_time?: string
          checked_in_at?: string | null
          checked_out_at?: string | null
          children?: number
          created_at?: string
          daily_rate: number
          discount?: number
          fees?: number
          guest_id: string
          id?: string
          notes?: string
          org_id: string
          payment_method?: string
          room_id: string
          status?: Database["public"]["Enums"]["hosp_res_status"]
        }
        Update: {
          adults?: number
          cancelled_at?: string | null
          check_in?: string
          check_in_time?: string
          check_out?: string
          check_out_time?: string
          checked_in_at?: string | null
          checked_out_at?: string | null
          children?: number
          created_at?: string
          daily_rate?: number
          discount?: number
          fees?: number
          guest_id?: string
          id?: string
          notes?: string
          org_id?: string
          payment_method?: string
          room_id?: string
          status?: Database["public"]["Enums"]["hosp_res_status"]
        }
        Relationships: [
          {
            foreignKeyName: "hosp_reservations_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: false
            referencedRelation: "hosp_guests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hosp_reservations_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hosp_reservations_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "hosp_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      hosp_room_blocks: {
        Row: {
          active: boolean
          ends_on: string
          id: string
          org_id: string
          reason: string
          room_id: string
          starts_on: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          ends_on: string
          id?: string
          org_id: string
          reason: string
          room_id: string
          starts_on: string
        }
        Update: {
          active?: boolean
          ends_on?: string
          id?: string
          org_id?: string
          reason?: string
          room_id?: string
          starts_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "hosp_room_blocks_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hosp_room_blocks_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "hosp_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      hosp_rooms: {
        Row: {
          amenities: string[]
          base_rate: number
          beds: number
          category: string
          created_at: string
          id: string
          max_guests: number
          name: string
          notes: string
          number: string
          org_id: string
          photos: string[]
          status: Database["public"]["Enums"]["hosp_room_status"]
        }
        ComputedFields: never
        Insert: {
          amenities?: string[]
          base_rate?: number
          beds?: number
          category?: string
          created_at?: string
          id?: string
          max_guests?: number
          name: string
          notes?: string
          number?: string
          org_id: string
          photos?: string[]
          status?: Database["public"]["Enums"]["hosp_room_status"]
        }
        Update: {
          amenities?: string[]
          base_rate?: number
          beds?: number
          category?: string
          created_at?: string
          id?: string
          max_guests?: number
          name?: string
          notes?: string
          number?: string
          org_id?: string
          photos?: string[]
          status?: Database["public"]["Enums"]["hosp_room_status"]
        }
        Relationships: [
          {
            foreignKeyName: "hosp_rooms_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      hosp_stay_guests: {
        Row: {
          birth_date: string | null
          breakfast: boolean
          created_at: string
          document: string
          full_name: string
          guest_id: string | null
          id: string
          is_child: boolean
          notes: string
          org_id: string
          phone: string
          reservation_id: string
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          breakfast?: boolean
          created_at?: string
          document?: string
          full_name: string
          guest_id?: string | null
          id?: string
          is_child?: boolean
          notes?: string
          org_id: string
          phone?: string
          reservation_id: string
        }
        Update: {
          birth_date?: string | null
          breakfast?: boolean
          created_at?: string
          document?: string
          full_name?: string
          guest_id?: string | null
          id?: string
          is_child?: boolean
          notes?: string
          org_id?: string
          phone?: string
          reservation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hosp_stay_guests_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: false
            referencedRelation: "hosp_guests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hosp_stay_guests_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hosp_stay_guests_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "hosp_reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      hosp_tasks: {
        Row: {
          assignee: string
          closed_at: string | null
          description: string
          id: string
          kind: Database["public"]["Enums"]["hosp_task_kind"]
          opened_at: string
          org_id: string
          room_id: string
          status: Database["public"]["Enums"]["hosp_task_status"]
        }
        ComputedFields: never
        Insert: {
          assignee?: string
          closed_at?: string | null
          description?: string
          id?: string
          kind: Database["public"]["Enums"]["hosp_task_kind"]
          opened_at?: string
          org_id: string
          room_id: string
          status?: Database["public"]["Enums"]["hosp_task_status"]
        }
        Update: {
          assignee?: string
          closed_at?: string | null
          description?: string
          id?: string
          kind?: Database["public"]["Enums"]["hosp_task_kind"]
          opened_at?: string
          org_id?: string
          room_id?: string
          status?: Database["public"]["Enums"]["hosp_task_status"]
        }
        Relationships: [
          {
            foreignKeyName: "hosp_tasks_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hosp_tasks_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "hosp_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      households: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          invite_code: string
          invite_expires_at: string
          owner_id: string
          partner_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          invite_code?: string
          invite_expires_at?: string
          owner_id: string
          partner_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          invite_code?: string
          invite_expires_at?: string
          owner_id?: string
          partner_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      invite_attempts: {
        Row: {
          at: string
          id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          id?: never
          user_id: string
        }
        Update: {
          at?: string
          id?: never
          user_id?: string
        }
        Relationships: []
      }
      org_invites: {
        Row: {
          accepted_at: string | null
          created_at: string
          created_by: string
          expires_at: string
          id: string
          org_id: string
          revoked_at: string | null
          role: Database["public"]["Enums"]["org_role"]
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          created_by: string
          expires_at?: string
          id?: string
          org_id: string
          revoked_at?: string | null
          role: Database["public"]["Enums"]["org_role"]
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          created_by?: string
          expires_at?: string
          id?: string
          org_id?: string
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["org_role"]
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_invites_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      org_member_permissions: {
        Row: {
          area: string
          can_create: boolean
          can_delete: boolean
          can_edit: boolean
          can_view: boolean
          org_id: string
          updated_at: string
          updated_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          area: string
          can_create?: boolean
          can_delete?: boolean
          can_edit?: boolean
          can_view?: boolean
          org_id: string
          updated_at?: string
          updated_by?: string | null
          user_id: string
        }
        Update: {
          area?: string
          can_create?: boolean
          can_delete?: boolean
          can_edit?: boolean
          can_view?: boolean
          org_id?: string
          updated_at?: string
          updated_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_member_permissions_org_id_user_id_fkey"
            columns: ["org_id", "user_id"]
            isOneToOne: false
            referencedRelation: "organization_members"
            referencedColumns: ["org_id", "user_id"]
          },
        ]
      }
      organization_members: {
        Row: {
          active: boolean
          created_at: string
          display_name: string
          org_id: string
          phone: string
          role: Database["public"]["Enums"]["org_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          display_name?: string
          org_id: string
          phone?: string
          role: Database["public"]["Enums"]["org_role"]
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          display_name?: string
          org_id?: string
          phone?: string
          role?: Database["public"]["Enums"]["org_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          archived_at: string | null
          created_at: string
          created_by: string
          id: string
          kind: Database["public"]["Enums"]["org_kind"]
          logo_data: string | null
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          created_by: string
          id?: string
          kind: Database["public"]["Enums"]["org_kind"]
          logo_data?: string | null
          name: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          created_by?: string
          id?: string
          kind?: Database["public"]["Enums"]["org_kind"]
          logo_data?: string | null
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      payment_events: {
        Row: {
          created_at: string
          environment: string
          event_id: string
          event_type: string
          occurred_at: string
          processed_at: string | null
          subscription_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          environment: string
          event_id: string
          event_type: string
          occurred_at: string
          processed_at?: string | null
          subscription_id?: string | null
        }
        Update: {
          created_at?: string
          environment?: string
          event_id?: string
          event_type?: string
          occurred_at?: string
          processed_at?: string | null
          subscription_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_data: string | null
          created_at: string
          email: string | null
          id: string
          name: string
          plan: string
          trial_ends_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_data?: string | null
          created_at?: string
          email?: string | null
          id: string
          name?: string
          plan?: string
          trial_ends_at?: string
        }
        Update: {
          avatar_data?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          plan?: string
          trial_ends_at?: string
        }
        Relationships: []
      }
      rest_ingredients: {
        Row: {
          active: boolean
          average_cost: number
          id: string
          minimum: number
          name: string
          org_id: string
          stock: number
          supplier_id: string | null
          unit: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          average_cost?: number
          id?: string
          minimum?: number
          name: string
          org_id: string
          stock?: number
          supplier_id?: string | null
          unit: string
        }
        Update: {
          active?: boolean
          average_cost?: number
          id?: string
          minimum?: number
          name?: string
          org_id?: string
          stock?: number
          supplier_id?: string | null
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "rest_ingredients_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rest_ingredients_org_id_supplier_id_fkey"
            columns: ["org_id", "supplier_id"]
            isOneToOne: false
            referencedRelation: "rest_suppliers"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      rest_menu_items: {
        Row: {
          available: boolean
          category: string
          created_at: string
          description: string
          id: string
          name: string
          org_id: string
          price: number
          sale_unit: string
        }
        ComputedFields: never
        Insert: {
          available?: boolean
          category?: string
          created_at?: string
          description?: string
          id?: string
          name: string
          org_id: string
          price: number
          sale_unit?: string
        }
        Update: {
          available?: boolean
          category?: string
          created_at?: string
          description?: string
          id?: string
          name?: string
          org_id?: string
          price?: number
          sale_unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "rest_menu_items_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      rest_order_items: {
        Row: {
          id: string
          menu_item_id: string
          name: string
          notes: string
          order_id: string
          org_id: string
          price_per_kg: number | null
          quantity: number
          stock_basis: Json | null
          unit_price: number
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          menu_item_id: string
          name: string
          notes?: string
          order_id: string
          org_id: string
          price_per_kg?: number | null
          quantity: number
          stock_basis?: Json | null
          unit_price: number
          weight_kg?: number | null
        }
        Update: {
          id?: string
          menu_item_id?: string
          name?: string
          notes?: string
          order_id?: string
          org_id?: string
          price_per_kg?: number | null
          quantity?: number
          stock_basis?: Json | null
          unit_price?: number
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "rest_order_items_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rest_order_items_org_id_menu_item_id_fkey"
            columns: ["org_id", "menu_item_id"]
            isOneToOne: false
            referencedRelation: "rest_menu_items"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "rest_order_items_org_id_order_id_fkey"
            columns: ["org_id", "order_id"]
            isOneToOne: false
            referencedRelation: "rest_orders"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      rest_orders: {
        Row: {
          closed_at: string | null
          created_at: string
          created_by: string
          customer: string
          id: string
          notes: string
          org_id: string
          preparing_at: string | null
          ready_at: string | null
          served_at: string | null
          status: string
          table_id: string | null
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          created_at?: string
          created_by: string
          customer?: string
          id?: string
          notes?: string
          org_id: string
          preparing_at?: string | null
          ready_at?: string | null
          served_at?: string | null
          status?: string
          table_id?: string | null
        }
        Update: {
          closed_at?: string | null
          created_at?: string
          created_by?: string
          customer?: string
          id?: string
          notes?: string
          org_id?: string
          preparing_at?: string | null
          ready_at?: string | null
          served_at?: string | null
          status?: string
          table_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rest_orders_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rest_orders_org_id_table_id_fkey"
            columns: ["org_id", "table_id"]
            isOneToOne: false
            referencedRelation: "rest_tables"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      rest_recipe_lines: {
        Row: {
          ingredient_id: string
          org_id: string
          quantity: number
          recipe_id: string
          unit: string | null
        }
        ComputedFields: never
        Insert: {
          ingredient_id: string
          org_id: string
          quantity: number
          recipe_id: string
          unit?: string | null
        }
        Update: {
          ingredient_id?: string
          org_id?: string
          quantity?: number
          recipe_id?: string
          unit?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rest_recipe_lines_org_id_ingredient_id_fkey"
            columns: ["org_id", "ingredient_id"]
            isOneToOne: false
            referencedRelation: "rest_ingredients"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "rest_recipe_lines_org_id_recipe_id_fkey"
            columns: ["org_id", "recipe_id"]
            isOneToOne: false
            referencedRelation: "rest_recipes"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      rest_recipes: {
        Row: {
          id: string
          instructions: string
          menu_item_id: string
          org_id: string
          yield_quantity: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          instructions?: string
          menu_item_id: string
          org_id: string
          yield_quantity: number
        }
        Update: {
          id?: string
          instructions?: string
          menu_item_id?: string
          org_id?: string
          yield_quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "rest_recipes_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rest_recipes_org_id_menu_item_id_fkey"
            columns: ["org_id", "menu_item_id"]
            isOneToOne: true
            referencedRelation: "rest_menu_items"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      rest_sale_costs: {
        Row: {
          at: string
          cost: number
          covered: boolean
          id: string
          order_id: string
          order_item_id: string
          org_id: string
          revenue: number
        }
        ComputedFields: never
        Insert: {
          at?: string
          cost: number
          covered: boolean
          id?: string
          order_id: string
          order_item_id: string
          org_id: string
          revenue: number
        }
        Update: {
          at?: string
          cost?: number
          covered?: boolean
          id?: string
          order_id?: string
          order_item_id?: string
          org_id?: string
          revenue?: number
        }
        Relationships: [
          {
            foreignKeyName: "rest_sale_costs_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: true
            referencedRelation: "rest_order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rest_sale_costs_org_id_order_id_fkey"
            columns: ["org_id", "order_id"]
            isOneToOne: false
            referencedRelation: "rest_orders"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      rest_settings: {
        Row: {
          id: string
          late_after_minutes: number
          operating_expense_percent: number
          org_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          late_after_minutes?: number
          operating_expense_percent?: number
          org_id: string
          updated_at?: string
        }
        Update: {
          id?: string
          late_after_minutes?: number
          operating_expense_percent?: number
          org_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rest_settings_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      rest_stock_moves: {
        Row: {
          actor_id: string
          at: string
          id: string
          ingredient_id: string
          kind: string
          notes: string
          order_id: string | null
          order_item_id: string | null
          org_id: string
          quantity: number
          supplier_id: string | null
          unit_cost: number
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          at?: string
          id?: string
          ingredient_id: string
          kind: string
          notes?: string
          order_id?: string | null
          order_item_id?: string | null
          org_id: string
          quantity: number
          supplier_id?: string | null
          unit_cost: number
        }
        Update: {
          actor_id?: string
          at?: string
          id?: string
          ingredient_id?: string
          kind?: string
          notes?: string
          order_id?: string | null
          order_item_id?: string | null
          org_id?: string
          quantity?: number
          supplier_id?: string | null
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "rest_stock_moves_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "rest_order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rest_stock_moves_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rest_stock_moves_org_id_ingredient_id_fkey"
            columns: ["org_id", "ingredient_id"]
            isOneToOne: false
            referencedRelation: "rest_ingredients"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "rest_stock_moves_org_id_order_id_fkey"
            columns: ["org_id", "order_id"]
            isOneToOne: false
            referencedRelation: "rest_orders"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "rest_stock_moves_org_id_supplier_id_fkey"
            columns: ["org_id", "supplier_id"]
            isOneToOne: false
            referencedRelation: "rest_suppliers"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      rest_suppliers: {
        Row: {
          active: boolean
          email: string
          id: string
          name: string
          notes: string
          org_id: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          email?: string
          id?: string
          name: string
          notes?: string
          org_id: string
          phone?: string
        }
        Update: {
          active?: boolean
          email?: string
          id?: string
          name?: string
          notes?: string
          org_id?: string
          phone?: string
        }
        Relationships: [
          {
            foreignKeyName: "rest_suppliers_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      rest_tables: {
        Row: {
          active: boolean
          id: string
          name: string
          org_id: string
          seats: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          id?: string
          name: string
          org_id: string
          seats?: number
        }
        Update: {
          active?: boolean
          id?: string
          name?: string
          org_id?: string
          seats?: number
        }
        Relationships: [
          {
            foreignKeyName: "rest_tables_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      service_entitlements: {
        Row: {
          granted_at: string
          permanent: boolean
          service: string
          trial_ends_at: string | null
          trial_started_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          granted_at?: string
          permanent?: boolean
          service: string
          trial_ends_at?: string | null
          trial_started_at?: string | null
          user_id: string
        }
        Update: {
          granted_at?: string
          permanent?: boolean
          service?: string
          trial_ends_at?: string | null
          trial_started_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_entitlements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean | null
          created_at: string | null
          current_period_end: string | null
          current_period_start: string | null
          environment: string
          id: string
          paddle_customer_id: string
          paddle_subscription_id: string
          price_id: string
          product_id: string
          status: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          paddle_customer_id: string
          paddle_subscription_id: string
          price_id: string
          product_id: string
          status?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          paddle_customer_id?: string
          paddle_subscription_id?: string
          price_id?: string
          product_id?: string
          status?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      terms_acceptances: {
        Row: {
          accepted_at: string
          id: string
          service: string
          source: string
          terms_version: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          id?: string
          service: string
          source: string
          terms_version: string
          user_id: string
        }
        Update: {
          accepted_at?: string
          id?: string
          service?: string
          source?: string
          terms_version?: string
          user_id?: string
        }
        Relationships: []
      }
      user_data: {
        Row: {
          data: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          data?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          data?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_extend_trial: {
        Args: { _days: number; _service: string; _user: string }
        Returns: undefined
      }
      admin_history: {
        Args: Record<PropertyKey, never>
        Returns: {
          action: string
          actor_email: string
          at: string
          details: Json
          target_email: string
        }[]
      }
      admin_list_users: {
        Args: { _search?: string }
        Returns: {
          created_at: string
          email: string
          id: string
          name: string
          services: Json
        }[]
      }
      admin_set_access: {
        Args: { _grant: boolean; _service: string; _user: string }
        Returns: undefined
      }
      biz_create_entry: {
        Args: {
          _amount: number
          _contact: string
          _description: string
          _due: string
          _kind: string
          _org: string
        }
        Returns: string
      }
      biz_entry_status: {
        Args: { _id: string; _method: string; _status: string }
        Returns: undefined
      }
      biz_save_entry: {
        Args: {
          _amount: number
          _category: string
          _contact: string
          _description: string
          _due: string
          _expense_type: string
          _id: string
          _kind: string
          _org: string
          _planned_method: string
        }
        Returns: string
      }
      biz_update_entry: {
        Args: {
          _amount: number
          _contact: string
          _description: string
          _due: string
          _id: string
        }
        Returns: undefined
      }
      bs_allowed: {
        Args: { _action: string; _area: string; _org: string }
        Returns: boolean
      }
      bs_appointment_status: {
        Args: { _id: string; _method?: string; _status: string }
        Returns: undefined
      }
      bs_booking_link: {
        Args: { _enabled: boolean; _org: string }
        Returns: string
      }
      bs_cancel_club: { Args: { _id: string }; Returns: undefined }
      bs_club_payment: {
        Args: { _id: string; _method: string }
        Returns: undefined
      }
      bs_create_appointment: {
        Args: {
          _client: string
          _items: Json
          _notes?: string
          _org: string
          _professional: string
          _starts: string
        }
        Returns: string
      }
      bs_join_club: {
        Args: {
          _client: string
          _end: string
          _org: string
          _plan: string
          _start: string
        }
        Returns: string
      }
      bs_professional_receipts: {
        Args: {
          _from: string
          _org: string
          _page?: number
          _professional: string
          _to: string
        }
        Returns: Json
      }
      bs_professional_totals: {
        Args: { _from: string; _org: string; _to: string }
        Returns: Json
      }
      bs_public_book: {
        Args: {
          _code: string
          _name: string
          _phone: string
          _professional: string
          _services: string[]
          _starts: string
        }
        Returns: Json
      }
      bs_public_info: { Args: { _code: string }; Returns: Json }
      bs_public_org: { Args: { _code: string }; Returns: string }
      bs_public_slots: {
        Args: {
          _code: string
          _day: string
          _professional: string
          _services: string[]
        }
        Returns: {
          starts_at: string
        }[]
      }
      bs_remove_block: { Args: { _id: string }; Returns: undefined }
      bs_save_appointment: {
        Args: {
          _client: string
          _id: string
          _items: Json
          _notes?: string
          _org: string
          _professional: string
          _starts: string
        }
        Returns: string
      }
      bs_save_block: {
        Args: {
          _ends: string
          _org: string
          _professional: string
          _reason: string
          _starts: string
        }
        Returns: string
      }
      bs_set_commission: {
        Args: { _org: string; _professional: string; _rate: number }
        Returns: undefined
      }
      bs_summary: {
        Args: { _from: string; _org: string; _to: string }
        Returns: Json
      }
      can_create_organization: {
        Args: { _env?: string; _kind: Database["public"]["Enums"]["org_kind"] }
        Returns: boolean
      }
      create_organization:
        | {
            Args: {
              _kind: Database["public"]["Enums"]["org_kind"]
              _name: string
            }
            Returns: string
          }
        | {
            Args: {
              _env: string
              _kind: Database["public"]["Enums"]["org_kind"]
              _name: string
            }
            Returns: string
          }
      current_invite: { Args: { _renew?: boolean }; Returns: string }
      has_access: { Args: Record<PropertyKey, never>; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      hosp_check_in: { Args: { _res: string }; Returns: undefined }
      hosp_check_out: { Args: { _res: string }; Returns: undefined }
      hosp_correct_payment: {
        Args: {
          _amount: number
          _fee: number
          _method: string
          _paid_at: string
          _payment: string
        }
        Returns: string
      }
      hosp_doc_org: { Args: { _name: string }; Returns: string }
      hosp_finish_task: { Args: { _task: string }; Returns: undefined }
      hosp_guest_link_add_document: {
        Args: {
          _file_name: string
          _mime: string
          _path: string
          _size: number
          _token: string
        }
        Returns: string
      }
      hosp_guest_link_create: {
        Args: { _reservation: string }
        Returns: string
      }
      hosp_guest_link_info: { Args: { _token: string }; Returns: Json }
      hosp_guest_link_revoke: { Args: { _id: string }; Returns: undefined }
      hosp_guest_link_submit: {
        Args: { _data: Json; _token: string }
        Returns: undefined
      }
      hosp_guest_link_target: { Args: { _token: string }; Returns: Json }
      hosp_remove_reservation: {
        Args: { _refund?: boolean; _reservation: string }
        Returns: undefined
      }
      hosp_total: { Args: { _res: string }; Returns: number }
      invite_guard: { Args: Record<PropertyKey, never>; Returns: undefined }
      invite_info: {
        Args: { _code: string }
        Returns: {
          has_partner: boolean
          owner_name: string
        }[]
      }
      is_housemate: { Args: { _other: string }; Returns: boolean }
      join_household: { Args: { _code: string }; Returns: string }
      manage_company: {
        Args: { _action: string; _name?: string; _org: string }
        Returns: undefined
      }
      my_access: { Args: { check_env?: string }; Returns: string }
      my_business_service_access: {
        Args: { _env: string; _service: string }
        Returns: string
      }
      my_service_access: { Args: { check_env?: string }; Returns: Json }
      org_can: {
        Args: { _action: string; _area: string; _org: string }
        Returns: boolean
      }
      org_has_role: {
        Args: {
          _org: string
          _roles: Database["public"]["Enums"]["org_role"][]
        }
        Returns: boolean
      }
      org_has_service_access: { Args: { _org: string }; Returns: boolean }
      org_invite_accept: { Args: { _token: string }; Returns: string }
      org_invite_create: {
        Args: { _org: string; _role: Database["public"]["Enums"]["org_role"] }
        Returns: string
      }
      org_invite_revoke: { Args: { _id: string }; Returns: undefined }
      org_role_of: {
        Args: { _org: string }
        Returns: Database["public"]["Enums"]["org_role"]
      }
      org_service_access: {
        Args: { _env?: string; _org: string }
        Returns: string
      }
      org_trial_ends_at: { Args: { _org: string }; Returns: string }
      record_terms_acceptance: {
        Args: { _accepted: boolean; _service: string; _version: string }
        Returns: undefined
      }
      remove_member: {
        Args: { _org: string; _user: string }
        Returns: undefined
      }
      rest_create_order: {
        Args: {
          _customer: string
          _items: Json
          _notes: string
          _org: string
          _table: string
        }
        Returns: string
      }
      rest_move_stock: {
        Args: {
          _cost: number
          _ingredient: string
          _kind: string
          _notes: string
          _org: string
          _quantity: number
          _supplier: string
        }
        Returns: undefined
      }
      rest_order_status: {
        Args: { _order: string; _status: string }
        Returns: undefined
      }
      rest_remove_closed_order: { Args: { _order: string }; Returns: undefined }
      rest_save_ingredient: {
        Args: {
          _id: string
          _minimum: number
          _name: string
          _org: string
          _supplier: string
          _unit: string
        }
        Returns: string
      }
      rest_save_order_item: {
        Args: {
          _menu: string
          _notes: string
          _order: string
          _quantity: number
          _weight?: number
        }
        Returns: undefined
      }
      rest_save_recipe: {
        Args: {
          _instructions: string
          _lines: Json
          _menu: string
          _org: string
          _yield: number
        }
        Returns: string
      }
      rest_set_order_item: {
        Args: {
          _menu: string
          _notes: string
          _order: string
          _quantity: number
        }
        Returns: undefined
      }
      rest_status_consumes: { Args: { _status: string }; Returns: boolean }
      rest_sync_item_stock: {
        Args: { _item: string; _status: string }
        Returns: undefined
      }
      rest_unit_factor: {
        Args: { _from: string; _to: string }
        Returns: number
      }
      service_subscription_active: {
        Args: { _env: string; _service: string; _uid: string }
        Returns: boolean
      }
      set_company_logo: {
        Args: { _logo?: string; _org: string }
        Returns: undefined
      }
      set_member_permissions: {
        Args: { _org: string; _perms: Json; _user: string }
        Returns: undefined
      }
      set_member_profile: {
        Args: {
          _active: boolean
          _name: string
          _org: string
          _phone: string
          _user: string
        }
        Returns: undefined
      }
      set_member_role: {
        Args: {
          _org: string
          _role: Database["public"]["Enums"]["org_role"]
          _user: string
        }
        Returns: undefined
      }
      start_service_trial: {
        Args: { _accepted: boolean; _service: string }
        Returns: undefined
      }
      sub_active: {
        Args: { _casal_only: boolean; _env: string; _uid: string }
        Returns: boolean
      }
      subscription_matches_service: {
        Args: { _product: string; _service: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin"
      hosp_res_status: "booked" | "checked_in" | "checked_out" | "cancelled"
      hosp_room_status:
        | "available"
        | "reserved"
        | "occupied"
        | "cleaning"
        | "maintenance"
        | "blocked"
      hosp_task_kind: "cleaning" | "maintenance"
      hosp_task_status: "open" | "in_progress" | "done"
      org_kind: "hospitality" | "restaurant" | "business" | "barbershop"
      org_role: "owner" | "manager" | "finance" | "operator" | "viewer"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin"],
      hosp_res_status: ["booked", "checked_in", "checked_out", "cancelled"],
      hosp_room_status: [
        "available",
        "reserved",
        "occupied",
        "cleaning",
        "maintenance",
        "blocked",
      ],
      hosp_task_kind: ["cleaning", "maintenance"],
      hosp_task_status: ["open", "in_progress", "done"],
      org_kind: ["hospitality", "restaurant", "business", "barbershop"],
      org_role: ["owner", "manager", "finance", "operator", "viewer"],
    },
  },
} as const
