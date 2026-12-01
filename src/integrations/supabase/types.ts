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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      ciber_diagnosticos_org: {
        Row: {
          cargo_respondiente: string | null
          creado_por: string | null
          created_at: string
          email_respondiente: string | null
          empresa_id: string | null
          empresa_nombre: string | null
          id: string
          nivel: string | null
          nombre_respondiente: string | null
          respuestas: NonNullable<Json>
          scores: Json | null
        }
        ComputedFields: never
        Insert: {
          cargo_respondiente?: string | null
          creado_por?: string | null
          created_at?: string
          email_respondiente?: string | null
          empresa_id?: string | null
          empresa_nombre?: string | null
          id?: string
          nivel?: string | null
          nombre_respondiente?: string | null
          respuestas: NonNullable<Json>
          scores?: Json | null
        }
        Update: {
          cargo_respondiente?: string | null
          creado_por?: string | null
          created_at?: string
          email_respondiente?: string | null
          empresa_id?: string | null
          empresa_nombre?: string | null
          id?: string
          nivel?: string | null
          nombre_respondiente?: string | null
          respuestas?: NonNullable<Json>
          scores?: Json | null
        }
        Relationships: []
      }
      diagnosticos_ind: {
        Row: {
          area: string | null
          completado_en: string | null
          created_at: string
          email: string | null
          empresa_id: string | null
          id: string
          nombre: string | null
          origen: string | null
          perfil_id: string | null
          respuestas: Json | null
          scores: Json | null
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          completado_en?: string | null
          created_at?: string
          email?: string | null
          empresa_id?: string | null
          id?: string
          nombre?: string | null
          origen?: string | null
          perfil_id?: string | null
          respuestas?: Json | null
          scores?: Json | null
        }
        Update: {
          area?: string | null
          completado_en?: string | null
          created_at?: string
          email?: string | null
          empresa_id?: string | null
          id?: string
          nombre?: string | null
          origen?: string | null
          perfil_id?: string | null
          respuestas?: Json | null
          scores?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "diagnosticos_ind_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diagnosticos_ind_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      diagnosticos_org: {
        Row: {
          creado_por: string | null
          created_at: string
          email_respondiente: string | null
          empresa_id: string | null
          id: string
          nivel: string | null
          nombre_empresa: string | null
          nombre_respondiente: string | null
          respuestas: Json | null
          scores: Json | null
        }
        ComputedFields: never
        Insert: {
          creado_por?: string | null
          created_at?: string
          email_respondiente?: string | null
          empresa_id?: string | null
          id?: string
          nivel?: string | null
          nombre_empresa?: string | null
          nombre_respondiente?: string | null
          respuestas?: Json | null
          scores?: Json | null
        }
        Update: {
          creado_por?: string | null
          created_at?: string
          email_respondiente?: string | null
          empresa_id?: string | null
          id?: string
          nivel?: string | null
          nombre_empresa?: string | null
          nombre_respondiente?: string | null
          respuestas?: Json | null
          scores?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "diagnosticos_org_creado_por_fkey"
            columns: ["creado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diagnosticos_org_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      empresas: {
        Row: {
          created_at: string
          dominio_email: string | null
          id: string
          nombre: string
          plan: string | null
          sector: string | null
          tamano: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dominio_email?: string | null
          id?: string
          nombre: string
          plan?: string | null
          sector?: string | null
          tamano?: string | null
        }
        Update: {
          created_at?: string
          dominio_email?: string | null
          id?: string
          nombre?: string
          plan?: string | null
          sector?: string | null
          tamano?: string | null
        }
        Relationships: []
      }
      eventos: {
        Row: {
          created_at: string
          empresa_id: string | null
          id: string
          metadata: Json | null
          perfil_id: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          empresa_id?: string | null
          id?: string
          metadata?: Json | null
          perfil_id?: string | null
          tipo: string
        }
        Update: {
          created_at?: string
          empresa_id?: string | null
          id?: string
          metadata?: Json | null
          perfil_id?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "eventos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invitaciones: {
        Row: {
          area: string | null
          cargo: string | null
          created_at: string
          email: string
          empresa_id: string | null
          expira_en: string | null
          id: string
          nombre: string | null
          token: string
          usada: boolean | null
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          cargo?: string | null
          created_at?: string
          email: string
          empresa_id?: string | null
          expira_en?: string | null
          id?: string
          nombre?: string | null
          token?: string
          usada?: boolean | null
        }
        Update: {
          area?: string | null
          cargo?: string | null
          created_at?: string
          email?: string
          empresa_id?: string | null
          expira_en?: string | null
          id?: string
          nombre?: string | null
          token?: string
          usada?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "invitaciones_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      leads_chatbot: {
        Row: {
          created_at: string
          email: string
          id: string
          nombre: string
          resumen: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          nombre: string
          resumen?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          nombre?: string
          resumen?: string | null
        }
        Relationships: []
      }
      leads_individuales: {
        Row: {
          created_at: string
          email: string
          id: string
          nivel: string | null
          nombre: string | null
          score: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          nivel?: string | null
          nombre?: string | null
          score?: number | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          nivel?: string | null
          nombre?: string | null
          score?: number | null
        }
        Relationships: []
      }
      leads_org: {
        Row: {
          cargo: string | null
          created_at: string
          email: string
          id: string
          nivel: string | null
          nombre: string | null
          nombre_empresa: string | null
          num_empleados: number | null
          score: number | null
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cargo?: string | null
          created_at?: string
          email: string
          id?: string
          nivel?: string | null
          nombre?: string | null
          nombre_empresa?: string | null
          num_empleados?: number | null
          score?: number | null
          tipo: string
          updated_at?: string
        }
        Update: {
          cargo?: string | null
          created_at?: string
          email?: string
          id?: string
          nivel?: string | null
          nombre?: string | null
          nombre_empresa?: string | null
          num_empleados?: number | null
          score?: number | null
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      perfiles: {
        Row: {
          area: string | null
          cargo: string | null
          created_at: string
          empresa_id: string | null
          id: string
          nombre: string | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          area?: string | null
          cargo?: string | null
          created_at?: string
          empresa_id?: string | null
          id: string
          nombre?: string | null
          whatsapp?: string | null
        }
        Update: {
          area?: string | null
          cargo?: string | null
          created_at?: string
          empresa_id?: string | null
          id?: string
          nombre?: string | null
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "perfiles_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      pulsos: {
        Row: {
          created_at: string
          empresa_id: string | null
          id: string
          perfil_id: string | null
          respuestas: Json | null
          tipo: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          empresa_id?: string | null
          id?: string
          perfil_id?: string | null
          respuestas?: Json | null
          tipo?: string | null
        }
        Update: {
          created_at?: string
          empresa_id?: string | null
          id?: string
          perfil_id?: string | null
          respuestas?: Json | null
          tipo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pulsos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pulsos_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      referidos: {
        Row: {
          contacto_email: string
          contacto_nombre: string | null
          contacto_whatsapp: string | null
          created_at: string | null
          estado: string | null
          id: string
          nivel_colaborador: string | null
          nombre_colaborador: string
          nombre_empresa: string
          score_colaborador: number | null
          scores_dimensiones: Json | null
          tipo_rol: string | null
        }
        ComputedFields: never
        Insert: {
          contacto_email: string
          contacto_nombre?: string | null
          contacto_whatsapp?: string | null
          created_at?: string | null
          estado?: string | null
          id?: string
          nivel_colaborador?: string | null
          nombre_colaborador: string
          nombre_empresa: string
          score_colaborador?: number | null
          scores_dimensiones?: Json | null
          tipo_rol?: string | null
        }
        Update: {
          contacto_email?: string
          contacto_nombre?: string | null
          contacto_whatsapp?: string | null
          created_at?: string | null
          estado?: string | null
          id?: string
          nivel_colaborador?: string | null
          nombre_colaborador?: string
          nombre_empresa?: string
          score_colaborador?: number | null
          scores_dimensiones?: Json | null
          tipo_rol?: string | null
        }
        Relationships: []
      }
      soporte_acceso: {
        Row: {
          created_at: string | null
          dominio: string | null
          email: string
          estado: string | null
          id: string
          mensaje: string | null
          nombre: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          dominio?: string | null
          email: string
          estado?: string | null
          id?: string
          mensaje?: string | null
          nombre?: string | null
        }
        Update: {
          created_at?: string | null
          dominio?: string | null
          email?: string
          estado?: string | null
          id?: string
          mensaje?: string | null
          nombre?: string | null
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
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
      admin_list_empresas: {
        Args: Record<PropertyKey, never>
        Returns: {
          colaboradores_count: number
          created_at: string
          diagnosticos_ciber_org_count: number
          diagnosticos_ind_count: number
          diagnosticos_org_count: number
          id: string
          nombre: string
          registrado_por_email: string
          registrado_por_nombre: string
          registrado_por_whatsapp: string
          sector: string
          tamano: string
          tiene_cuenta: boolean
        }[]
      }
      assign_admin_empresa_role: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      check_empresa_dominio: {
        Args: { p_dominio: string }
        Returns: {
          id: string
          nombre: string
          plan: string
        }[]
      }
      crear_invitacion_publica: {
        Args: {
          p_area?: string
          p_email: string
          p_empresa_id: string
          p_nombre?: string
        }
        Returns: {
          empresa_id: string
          id: string
        }[]
      }
      crear_y_vincular_empresa: {
        Args: {
          p_cargo?: string
          p_dominio?: string
          p_nombre: string
          p_nombre_usuario?: string
          p_whatsapp?: string
        }
        Returns: string
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      empresa_exists: { Args: { _id: string }; Returns: boolean }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      get_diagnostico_ind_publico: {
        Args: { p_id: string }
        Returns: {
          created_at: string
          id: string
          nombre: string
          scores: Json
        }[]
      }
      get_empresa_publica: {
        Args: { p_id: string }
        Returns: {
          id: string
          nombre: string
        }[]
      }
      get_my_empresa_id: { Args: Record<PropertyKey, never>; Returns: string }
      get_total_diagnosticos_publico: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      marcar_invitacion_usada: {
        Args: {
          p_area?: string
          p_email?: string
          p_nombre?: string
          p_token: string
        }
        Returns: {
          empresa_id: string
          id: string
        }[]
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      verificar_email_invitacion: {
        Args: { p_email: string; p_empresa_id: string }
        Returns: {
          id: string
          usada: boolean
        }[]
      }
      verificar_token_invitacion: {
        Args: { p_token: string }
        Returns: {
          empresa_id: string
          expira_en: string
          usada: boolean
        }[]
      }
    }
    Enums: {
      app_role: "admin_empresa" | "colaborador" | "admin_betek"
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
      app_role: ["admin_empresa", "colaborador", "admin_betek"],
    },
  },
} as const
