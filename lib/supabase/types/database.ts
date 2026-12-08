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
      activity_logs: {
        Row: {
          action: string
          actor_id: string | null
          changes: NonNullable<Json>
          created_at: string
          id: string
          project_id: string | null
          reason: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          changes: NonNullable<Json>
          created_at?: string
          id?: string
          project_id?: string | null
          reason?: string | null
          workspace_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          changes?: NonNullable<Json>
          created_at?: string
          id?: string
          project_id?: string | null
          reason?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_logs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_logs_workspace_id_project_id_fkey"
            columns: ["workspace_id", "project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      plants: {
        Row: {
          active: boolean
          id: string
          name: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          id?: string
          name: string
          workspace_id: string
        }
        Update: {
          active?: boolean
          id?: string
          name?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plants_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
        }
        Relationships: []
      }
      project_documents: {
        Row: {
          content_type: string
          id: string
          kind: Database["public"]["Enums"]["document_kind"]
          object_path: string
          original_name: string
          project_id: string
          size_bytes: number
          uploaded_at: string
          uploaded_by: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          content_type: string
          id?: string
          kind: Database["public"]["Enums"]["document_kind"]
          object_path: string
          original_name: string
          project_id: string
          size_bytes: number
          uploaded_at?: string
          uploaded_by?: string | null
          workspace_id: string
        }
        Update: {
          content_type?: string
          id?: string
          kind?: Database["public"]["Enums"]["document_kind"]
          object_path?: string
          original_name?: string
          project_id?: string
          size_bytes?: number
          uploaded_at?: string
          uploaded_by?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_documents_workspace_id_project_id_fkey"
            columns: ["workspace_id", "project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      projects: {
        Row: {
          archived_at: string | null
          archived_by: string | null
          bap_date: string | null
          created_at: string
          created_by: string | null
          deadline_date: string
          description: string
          id: string
          invoice_date: string | null
          legacy_id: string | null
          notes: string | null
          paid_date: string | null
          pic: string | null
          plant_id: string
          po_date: string
          po_number: string
          po_value: number
          progress: number
          status: Database["public"]["Enums"]["po_stage"]
          updated_at: string
          updated_by: string | null
          version: number
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          archived_by?: string | null
          bap_date?: string | null
          created_at?: string
          created_by?: string | null
          deadline_date: string
          description: string
          id?: string
          invoice_date?: string | null
          legacy_id?: string | null
          notes?: string | null
          paid_date?: string | null
          pic?: string | null
          plant_id: string
          po_date: string
          po_number: string
          po_value: number
          progress?: number
          status?: Database["public"]["Enums"]["po_stage"]
          updated_at?: string
          updated_by?: string | null
          version?: number
          workspace_id: string
        }
        Update: {
          archived_at?: string | null
          archived_by?: string | null
          bap_date?: string | null
          created_at?: string
          created_by?: string | null
          deadline_date?: string
          description?: string
          id?: string
          invoice_date?: string | null
          legacy_id?: string | null
          notes?: string | null
          paid_date?: string | null
          pic?: string | null
          plant_id?: string
          po_date?: string
          po_number?: string
          po_value?: number
          progress?: number
          status?: Database["public"]["Enums"]["po_stage"]
          updated_at?: string
          updated_by?: string | null
          version?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_workspace_id_plant_id_fkey"
            columns: ["workspace_id", "plant_id"]
            isOneToOne: false
            referencedRelation: "plants"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      workspace_members: {
        Row: {
          created_at: string
          role: Database["public"]["Enums"]["member_role"]
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          role: Database["public"]["Enums"]["member_role"]
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          role?: Database["public"]["Enums"]["member_role"]
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_members_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_revisions: {
        Row: {
          revision: number
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          revision?: number
          workspace_id: string
        }
        Update: {
          revision?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_revisions_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          created_at: string
          id: string
          name: string
          public_show_documents: boolean
          public_show_finance: boolean
          public_viewer_enabled: boolean
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          public_show_documents?: boolean
          public_show_finance?: boolean
          public_viewer_enabled?: boolean
          slug: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          public_show_documents?: boolean
          public_show_finance?: boolean
          public_viewer_enabled?: boolean
          slug?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      attach_invited_member: {
        Args: {
          actor: string
          desired: Database["public"]["Enums"]["member_role"]
          member: string
          target: string
        }
        Returns: undefined
      }
      commit_project_document: {
        Args: {
          actor: string
          bytes: number
          doc_kind: Database["public"]["Enums"]["document_kind"]
          expected: number
          filename: string
          mime: string
          path: string
          project: string
          target: string
        }
        Returns: Json
      }
      complete_document_cleanup: {
        Args: { paths: string[] }
        Returns: undefined
      }
      consume_rate_limit: {
        Args: { bucket: string; ceiling: number; subject: string }
        Returns: boolean
      }
      import_legacy_document: {
        Args: {
          actor: string
          bytes: number
          doc_kind: Database["public"]["Enums"]["document_kind"]
          expected: number
          filename: string
          mime: string
          path: string
          project: string
          source_uploaded_at?: string
          target: string
        }
        Returns: Json
      }
      import_legacy_po: {
        Args: {
          actor: string
          payload: Json
          project: string
          source_id: string
          target: string
        }
        Returns: Json
      }
      invitation_user: { Args: { address: string }; Returns: string }
      list_members: {
        Args: { target: string }
        Returns: {
          created_at: string
          email: string
          role: Database["public"]["Enums"]["member_role"]
          user_id: string
        }[]
      }
      manage_member: {
        Args: {
          desired: Database["public"]["Enums"]["member_role"]
          member: string
          target: string
        }
        Returns: undefined
      }
      mutate_project: {
        Args: {
          expected: number
          operation: string
          payload: Json
          project: string
          target: string
        }
        Returns: Json
      }
      pending_document_cleanup: { Args: { target: string }; Returns: string[] }
      project_activity: {
        Args: { page_number: number; project_id: string; target: string }
        Returns: Json
      }
      project_dashboard: {
        Args: { plant: string; po_year: number; target: string }
        Returns: Json
      }
      project_detail: {
        Args: { project_id: string; target: string }
        Returns: Json
      }
      project_list: {
        Args: {
          alarm_filter: string
          archived: boolean
          full_scope?: boolean
          page_number: number
          page_size: number
          plant: string
          po_year: number
          query: string
          sort_by: string
          stage: Database["public"]["Enums"]["po_stage"]
          target: string
        }
        Returns: Json
      }
      project_years: { Args: { target: string }; Returns: number[] }
      public_project_activity: {
        Args: { page_number: number; project_id: string; target: string }
        Returns: Json
      }
      public_project_dashboard: {
        Args: { plant: string; po_year: number; target: string }
        Returns: Json
      }
      public_project_detail: {
        Args: { project_id: string; target: string }
        Returns: Json
      }
      public_project_list: {
        Args: {
          alarm_filter: string
          full_scope?: boolean
          page_number: number
          page_size: number
          plant: string
          po_year: number
          query: string
          sort_by: string
          stage: Database["public"]["Enums"]["po_stage"]
          target: string
        }
        Returns: Json
      }
      public_project_years: { Args: { target: string }; Returns: number[] }
      public_workspace_config: {
        Args: { workspace_slug: string }
        Returns: Json
      }
      queue_document_cleanup: { Args: { path: string }; Returns: undefined }
      update_workspace_public_settings: {
        Args: {
          show_documents: boolean
          show_finance: boolean
          target: string
          viewer_enabled: boolean
        }
        Returns: Json
      }
    }
    Enums: {
      document_kind: "po" | "bap" | "invoice" | "faktur"
      member_role: "admin" | "viewer"
      po_stage: "berjalan" | "bap" | "invoicing" | "terbayar"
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
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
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
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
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
      document_kind: ["po", "bap", "invoice", "faktur"],
      member_role: ["admin", "viewer"],
      po_stage: ["berjalan", "bap", "invoicing", "terbayar"],
    },
  },
} as const
