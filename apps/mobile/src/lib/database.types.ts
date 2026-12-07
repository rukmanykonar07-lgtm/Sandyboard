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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      announcements: {
        Row: {
          audience: Database["public"]["Enums"]["announcement_audience"]
          body: string
          created_at: string
          created_by: string | null
          id: string
          organization_id: string
          published_at: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          audience?: Database["public"]["Enums"]["announcement_audience"]
          body: string
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id: string
          published_at?: string | null
          title: string
        }
        Update: {
          audience?: Database["public"]["Enums"]["announcement_audience"]
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id?: string
          published_at?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      announcement_reads: {
        Row: { announcement_id: string; organization_id: string; guardian_user_id: string; read_at: string }
        Insert: { announcement_id: string; organization_id: string; guardian_user_id: string; read_at?: string }
        Update: { announcement_id?: string; organization_id?: string; guardian_user_id?: string; read_at?: string }
        Relationships: [
          { foreignKeyName: "announcement_reads_announcement_id_organization_id_fkey"; columns: ["announcement_id", "organization_id"]; isOneToOne: false; referencedRelation: "announcements"; referencedColumns: ["id", "organization_id"] },
          { foreignKeyName: "announcement_reads_guardian_user_id_fkey"; columns: ["guardian_user_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ]
      }
      attendance_records: {
        Row: {
          batch_id: string
          created_at: string
          id: string
          learner_id: string
          marked_by: string | null
          organization_id: string
          session_id: string
          status: Database["public"]["Enums"]["attendance_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          created_at?: string
          id?: string
          learner_id: string
          marked_by?: string | null
          organization_id: string
          session_id: string
          status: Database["public"]["Enums"]["attendance_status"]
          updated_at?: string
        }
        Update: {
          batch_id?: string
          created_at?: string
          id?: string
          learner_id?: string
          marked_by?: string | null
          organization_id?: string
          session_id?: string
          status?: Database["public"]["Enums"]["attendance_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_records_learner_id_organization_id_fkey"
            columns: ["learner_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "learners"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "attendance_records_marked_by_fkey"
            columns: ["marked_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_session_id_organization_id_batch_id_fkey"
            columns: ["session_id", "organization_id", "batch_id"]
            isOneToOne: false
            referencedRelation: "class_sessions"
            referencedColumns: ["id", "organization_id", "batch_id"]
          },
        ]
      }
      audit_events: {
        Row: {
          action: string
          actor_user_id: string | null
          after_data: Json | null
          before_data: Json | null
          created_at: string
          entity_id: string
          entity_type: string
          id: number
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          after_data?: Json | null
          before_data?: Json | null
          created_at?: string
          entity_id: string
          entity_type: string
          id?: never
          organization_id: string
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          after_data?: Json | null
          before_data?: Json | null
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: never
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_events_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      batch_subjects: {
        Row: {
          batch_id: string
          created_at: string
          organization_id: string
          subject_id: string
          teacher_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          created_at?: string
          organization_id: string
          subject_id: string
          teacher_user_id?: string | null
        }
        Update: {
          batch_id?: string
          created_at?: string
          organization_id?: string
          subject_id?: string
          teacher_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "batch_subjects_batch_id_organization_id_fkey"
            columns: ["batch_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "batch_subjects_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "batch_subjects_subject_id_organization_id_fkey"
            columns: ["subject_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "batch_subjects_teacher_user_id_fkey"
            columns: ["teacher_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      batches: {
        Row: {
          academic_year: string | null
          created_at: string
          grade_label: string | null
          id: string
          name: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          academic_year?: string | null
          created_at?: string
          grade_label?: string | null
          id?: string
          name: string
          organization_id: string
        }
        Update: {
          academic_year?: string | null
          created_at?: string
          grade_label?: string | null
          id?: string
          name?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "batches_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      class_sessions: {
        Row: {
          batch_id: string
          created_at: string
          created_by: string | null
          ends_at: string | null
          id: string
          organization_id: string
          session_date: string
          starts_at: string | null
          status: Database["public"]["Enums"]["class_session_status"]
          subject_id: string
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          id?: string
          organization_id: string
          session_date: string
          starts_at?: string | null
          status?: Database["public"]["Enums"]["class_session_status"]
          subject_id: string
        }
        Update: {
          batch_id?: string
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          id?: string
          organization_id?: string
          session_date?: string
          starts_at?: string | null
          status?: Database["public"]["Enums"]["class_session_status"]
          subject_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_sessions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_sessions_organization_id_batch_id_subject_id_fkey"
            columns: ["organization_id", "batch_id", "subject_id"]
            isOneToOne: false
            referencedRelation: "batch_subjects"
            referencedColumns: ["organization_id", "batch_id", "subject_id"]
          },
          {
            foreignKeyName: "class_sessions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      diary_entries: {
        Row: {
          batch_id: string
          created_at: string
          created_by: string | null
          homework: string | null
          id: string
          organization_id: string
          published_at: string | null
          session_id: string
          subject_id: string
          taught_summary: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          created_at?: string
          created_by?: string | null
          homework?: string | null
          id?: string
          organization_id: string
          published_at?: string | null
          session_id: string
          subject_id: string
          taught_summary: string
          updated_at?: string
        }
        Update: {
          batch_id?: string
          created_at?: string
          created_by?: string | null
          homework?: string | null
          id?: string
          organization_id?: string
          published_at?: string | null
          session_id?: string
          subject_id?: string
          taught_summary?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "diary_entries_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diary_entries_organization_id_batch_id_subject_id_fkey"
            columns: ["organization_id", "batch_id", "subject_id"]
            isOneToOne: false
            referencedRelation: "batch_subjects"
            referencedColumns: ["organization_id", "batch_id", "subject_id"]
          },
          {
            foreignKeyName: "diary_entries_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diary_entries_session_id_organization_id_batch_id_fkey"
            columns: ["session_id", "organization_id", "batch_id"]
            isOneToOne: false
            referencedRelation: "class_sessions"
            referencedColumns: ["id", "organization_id", "batch_id"]
          },
        ]
      }
      fee_extension_requests: {
        Row: { created_at: string; guardian_user_id: string; id: string; invoice_id: string; learner_id: string; note: string | null; organization_id: string; requested_due_date: string; review_note: string | null; reviewed_at: string | null; reviewed_by: string | null; status: string }
        Insert: { created_at?: string; guardian_user_id: string; id?: string; invoice_id: string; learner_id: string; note?: string | null; organization_id: string; requested_due_date: string; review_note?: string | null; reviewed_at?: string | null; reviewed_by?: string | null; status?: string }
        Update: { created_at?: string; guardian_user_id?: string; id?: string; invoice_id?: string; learner_id?: string; note?: string | null; organization_id?: string; requested_due_date?: string; review_note?: string | null; reviewed_at?: string | null; reviewed_by?: string | null; status?: string }
        Relationships: [
          { foreignKeyName: "fee_extension_requests_guardian_user_id_fkey"; columns: ["guardian_user_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "fee_extension_requests_invoice_id_organization_id_learner__fkey"; columns: ["invoice_id", "organization_id", "learner_id"]; isOneToOne: false; referencedRelation: "fee_invoices"; referencedColumns: ["id", "organization_id", "learner_id"] },
          { foreignKeyName: "fee_extension_requests_reviewed_by_fkey"; columns: ["reviewed_by"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ]
      }
      fee_invoices: {
        Row: { amount_due_minor: number; created_at: string; created_by: string | null; currency: string; due_date: string; id: string; invoice_number: string; learner_id: string; note: string | null; organization_id: string; period_end: string; period_start: string; published_at: string | null; title: string }
        Insert: { amount_due_minor: number; created_at?: string; created_by?: string | null; currency?: string; due_date: string; id?: string; invoice_number: string; learner_id: string; note?: string | null; organization_id: string; period_end: string; period_start: string; published_at?: string | null; title: string }
        Update: { amount_due_minor?: number; created_at?: string; created_by?: string | null; currency?: string; due_date?: string; id?: string; invoice_number?: string; learner_id?: string; note?: string | null; organization_id?: string; period_end?: string; period_start?: string; published_at?: string | null; title?: string }
        Relationships: [
          { foreignKeyName: "fee_invoices_created_by_fkey"; columns: ["created_by"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "fee_invoices_learner_id_organization_id_fkey"; columns: ["learner_id", "organization_id"]; isOneToOne: false; referencedRelation: "learners"; referencedColumns: ["id", "organization_id"] },
          { foreignKeyName: "fee_invoices_organization_id_fkey"; columns: ["organization_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
        ]
      }
      fee_payment_events: {
        Row: { amount_minor: number; created_at: string; currency: string; event_kind: string; id: string; invoice_id: string; learner_id: string; method: string; occurred_at: string | null; organization_id: string; provider_reference: string | null; receipt_number: string | null; recorded_by: string | null; status: string }
        Insert: { amount_minor: number; created_at?: string; currency?: string; event_kind: string; id?: string; invoice_id: string; learner_id: string; method: string; occurred_at?: string | null; organization_id: string; provider_reference?: string | null; receipt_number?: string | null; recorded_by?: string | null; status: string }
        Update: { amount_minor?: number; created_at?: string; currency?: string; event_kind?: string; id?: string; invoice_id?: string; learner_id?: string; method?: string; occurred_at?: string | null; organization_id?: string; provider_reference?: string | null; receipt_number?: string | null; recorded_by?: string | null; status?: string }
        Relationships: [
          { foreignKeyName: "fee_payment_events_invoice_id_organization_id_learner_id_fkey"; columns: ["invoice_id", "organization_id", "learner_id"]; isOneToOne: false; referencedRelation: "fee_invoices"; referencedColumns: ["id", "organization_id", "learner_id"] },
          { foreignKeyName: "fee_payment_events_recorded_by_fkey"; columns: ["recorded_by"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ]
      }
      guardian_links: {
        Row: {
          created_at: string
          guardian_user_id: string
          id: string
          learner_id: string
          organization_id: string
          relationship: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          guardian_user_id: string
          id?: string
          learner_id: string
          organization_id: string
          relationship?: string
        }
        Update: {
          created_at?: string
          guardian_user_id?: string
          id?: string
          learner_id?: string
          organization_id?: string
          relationship?: string
        }
        Relationships: [
          {
            foreignKeyName: "guardian_links_guardian_user_id_fkey"
            columns: ["guardian_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guardian_links_learner_id_organization_id_fkey"
            columns: ["learner_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "learners"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "guardian_links_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      learner_enrollments: {
        Row: {
          batch_id: string
          created_at: string
          ended_on: string | null
          id: string
          learner_id: string
          organization_id: string
          started_on: string
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          created_at?: string
          ended_on?: string | null
          id?: string
          learner_id: string
          organization_id: string
          started_on: string
        }
        Update: {
          batch_id?: string
          created_at?: string
          ended_on?: string | null
          id?: string
          learner_id?: string
          organization_id?: string
          started_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "learner_enrollments_batch_id_organization_id_fkey"
            columns: ["batch_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "learner_enrollments_learner_id_organization_id_fkey"
            columns: ["learner_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "learners"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "learner_enrollments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      learners: {
        Row: {
          created_at: string
          full_name: string
          id: string
          organization_id: string
          preferred_name: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name: string
          id?: string
          organization_id: string
          preferred_name?: string | null
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          organization_id?: string
          preferred_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "learners_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_memberships: {
        Row: {
          created_at: string
          id: string
          organization_id: string
          role: Database["public"]["Enums"]["org_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          organization_id: string
          role: Database["public"]["Enums"]["org_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string
          role?: Database["public"]["Enums"]["org_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_memberships_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          id: string
          name: string
          timezone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          timezone?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          timezone?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      remarks: {
        Row: {
          batch_id: string
          created_at: string
          created_by: string | null
          id: string
          learner_id: string
          message: string
          organization_id: string
          parent_visible: boolean
          session_id: string
          tone: Database["public"]["Enums"]["remark_tone"]
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          learner_id: string
          message: string
          organization_id: string
          parent_visible?: boolean
          session_id: string
          tone?: Database["public"]["Enums"]["remark_tone"]
        }
        Update: {
          batch_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          learner_id?: string
          message?: string
          organization_id?: string
          parent_visible?: boolean
          session_id?: string
          tone?: Database["public"]["Enums"]["remark_tone"]
        }
        Relationships: [
          {
            foreignKeyName: "remarks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remarks_learner_id_organization_id_fkey"
            columns: ["learner_id", "organization_id"]
            isOneToOne: false
            referencedRelation: "learners"
            referencedColumns: ["id", "organization_id"]
          },
          {
            foreignKeyName: "remarks_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remarks_session_id_organization_id_batch_id_fkey"
            columns: ["session_id", "organization_id", "batch_id"]
            isOneToOne: false
            referencedRelation: "class_sessions"
            referencedColumns: ["id", "organization_id", "batch_id"]
          },
        ]
      }
      subjects: {
        Row: {
          created_at: string
          id: string
          name: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          organization_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subjects_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      syllabus_units: {
        Row: {
          batch_id: string
          completed_on: string | null
          created_at: string
          created_by: string | null
          id: string
          organization_id: string
          sequence_order: number
          started_on: string | null
          status: Database["public"]["Enums"]["syllabus_unit_status"]
          subject_id: string
          title: string
          unit_code: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          completed_on?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id: string
          sequence_order: number
          started_on?: string | null
          status?: Database["public"]["Enums"]["syllabus_unit_status"]
          subject_id: string
          title: string
          unit_code?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          batch_id?: string
          completed_on?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          organization_id?: string
          sequence_order?: number
          started_on?: string | null
          status?: Database["public"]["Enums"]["syllabus_unit_status"]
          subject_id?: string
          title?: string
          unit_code?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "syllabus_units_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "syllabus_units_organization_id_batch_id_subject_id_fkey"
            columns: ["organization_id", "batch_id", "subject_id"]
            isOneToOne: false
            referencedRelation: "batch_subjects"
            referencedColumns: ["organization_id", "batch_id", "subject_id"]
          },
          {
            foreignKeyName: "syllabus_units_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "syllabus_units_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      parent_syllabus_topic_progress: {
        Row: {
          organization_id: string
          batch_id: string
          subject_id: string
          plan_version_id: string
          term_number: number
          academic_year: string
          subject_name: string
          topic_id: string
          sequence_order: number
          topic_title: string
          topic_code: string
          progress_status: string
          completed_on: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      get_parent_assessment_report: {
        Args: { _learner_id: string }
        Returns: {
          assessment_id: string
          organization_id: string
          batch_id: string
          subject_name: string
          title: string
          kind: Database["public"]["Enums"]["assessment_kind"]
          assessment_date: string
          score: number
          maximum_score: number
          score_percent: number
          class_average_percent: number
          scored_learners: number
          subject_average_percent: number
          subject_class_average_percent: number
          subject_assessment_count: number
          previous_score: number | null
          previous_maximum_score: number | null
          previous_score_percent: number | null
          previous_assessment_date: string | null
          previous_class_average_percent: number | null
          change_percentage_points: number | null
          overall_average_percent: number
          overall_class_average_percent: number
          total_assessments: number
        }[]
      }
      get_parent_assessment_units: {
        Args: { _learner_id: string }
        Returns: { assessment_id: string; unit_code: string | null; unit_title: string | null }[]
      }
      get_parent_assessment_terms: {
        Args: { _learner_id: string }
        Returns: { assessment_id: string; term_number: number | null }[]
      }
    }
    Enums: {
      announcement_audience: "all" | "guardians" | "teachers"
      assessment_kind: "test" | "exam"
      attendance_status: "present" | "absent" | "late" | "excused"
      class_session_status: "scheduled" | "completed" | "cancelled"
      org_role: "guardian" | "teacher" | "admin"
      remark_tone: "positive" | "constructive" | "neutral"
      syllabus_unit_status: "planned" | "in_progress" | "completed"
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
      announcement_audience: ["all", "guardians", "teachers"],
      assessment_kind: ["test", "exam"],
      attendance_status: ["present", "absent", "late", "excused"],
      class_session_status: ["scheduled", "completed", "cancelled"],
      org_role: ["guardian", "teacher", "admin"],
      remark_tone: ["positive", "constructive", "neutral"],
      syllabus_unit_status: ["planned", "in_progress", "completed"],
    },
  },
} as const

