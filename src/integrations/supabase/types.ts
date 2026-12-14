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
      applications: {
        Row: {
          application_status: string
          applied_at: string
          course_source: string | null
          cv: string | null
          education_progress: string | null
          english_level: string | null
          gpa: number | null
          gpa_scale: number | null
          has_certificate: boolean
          match_score: number | null
          opened_at: string | null
          screening_reason: string | null
          std_id: string
          task_id: string
          volunteer_programs: number
        }
        ComputedFields: never
        Insert: {
          application_status?: string
          applied_at?: string
          course_source?: string | null
          cv?: string | null
          education_progress?: string | null
          english_level?: string | null
          gpa?: number | null
          gpa_scale?: number | null
          has_certificate?: boolean
          match_score?: number | null
          opened_at?: string | null
          screening_reason?: string | null
          std_id: string
          task_id: string
          volunteer_programs?: number
        }
        Update: {
          application_status?: string
          applied_at?: string
          course_source?: string | null
          cv?: string | null
          education_progress?: string | null
          english_level?: string | null
          gpa?: number | null
          gpa_scale?: number | null
          has_certificate?: boolean
          match_score?: number | null
          opened_at?: string | null
          screening_reason?: string | null
          std_id?: string
          task_id?: string
          volunteer_programs?: number
        }
        Relationships: [
          {
            foreignKeyName: "applications_std_id_fkey"
            columns: ["std_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["std_id"]
          },
          {
            foreignKeyName: "applications_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["task_id"]
          },
        ]
      }
      companies: {
        Row: {
          comp_email: string | null
          comp_id: string
          comp_name: string
          created_at: string
          description: string | null
          industry: string | null
          logo_path: string | null
          min_cv_score: number
          required_skills: string | null
          user_id: string | null
          web_url: string | null
        }
        ComputedFields: never
        Insert: {
          comp_email?: string | null
          comp_id?: string
          comp_name?: string
          created_at?: string
          description?: string | null
          industry?: string | null
          logo_path?: string | null
          min_cv_score?: number
          required_skills?: string | null
          user_id?: string | null
          web_url?: string | null
        }
        Update: {
          comp_email?: string | null
          comp_id?: string
          comp_name?: string
          created_at?: string
          description?: string | null
          industry?: string | null
          logo_path?: string | null
          min_cv_score?: number
          required_skills?: string | null
          user_id?: string | null
          web_url?: string | null
        }
        Relationships: []
      }
      evaluations: {
        Row: {
          comment: string | null
          evaluated_at: string
          evaluation_source: string
          grade: number
          requirement_results: NonNullable<Json>
          std_id: string
          task_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          evaluated_at?: string
          evaluation_source?: string
          grade: number
          requirement_results?: NonNullable<Json>
          std_id: string
          task_id: string
        }
        Update: {
          comment?: string | null
          evaluated_at?: string
          evaluation_source?: string
          grade?: number
          requirement_results?: NonNullable<Json>
          std_id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "evaluations_std_id_task_id_fkey"
            columns: ["std_id", "task_id"]
            isOneToOne: true
            referencedRelation: "submissions"
            referencedColumns: ["std_id", "task_id"]
          },
        ]
      }
      students: {
        Row: {
          access_status: string
          avatar_path: string | null
          course_source: string | null
          created_at: string
          cv: string | null
          cv_reason: string | null
          cv_score: number | null
          cv_status: string
          date_of_birth: string | null
          education_progress: string | null
          eligibility_email_sent_at: string | null
          email: string
          english_level: string | null
          gpa: number | null
          gpa_scale: number | null
          has_certificate: boolean
          phone: string[]
          skill: string[]
          std_id: string
          std_name: string
          std_uni: string | null
          username: string | null
          volunteer_programs: number
        }
        ComputedFields: never
        Insert: {
          access_status?: string
          avatar_path?: string | null
          course_source?: string | null
          created_at?: string
          cv?: string | null
          cv_reason?: string | null
          cv_score?: number | null
          cv_status?: string
          date_of_birth?: string | null
          education_progress?: string | null
          eligibility_email_sent_at?: string | null
          email: string
          english_level?: string | null
          gpa?: number | null
          gpa_scale?: number | null
          has_certificate?: boolean
          phone?: string[]
          skill?: string[]
          std_id: string
          std_name: string
          std_uni?: string | null
          username?: string | null
          volunteer_programs?: number
        }
        Update: {
          access_status?: string
          avatar_path?: string | null
          course_source?: string | null
          created_at?: string
          cv?: string | null
          cv_reason?: string | null
          cv_score?: number | null
          cv_status?: string
          date_of_birth?: string | null
          education_progress?: string | null
          eligibility_email_sent_at?: string | null
          email?: string
          english_level?: string | null
          gpa?: number | null
          gpa_scale?: number | null
          has_certificate?: boolean
          phone?: string[]
          skill?: string[]
          std_id?: string
          std_name?: string
          std_uni?: string | null
          username?: string | null
          volunteer_programs?: number
        }
        Relationships: []
      }
      submissions: {
        Row: {
          sol_link: string
          solution_summary: string
          std_id: string
          submitted_at: string
          task_id: string
        }
        ComputedFields: never
        Insert: {
          sol_link: string
          solution_summary?: string
          std_id: string
          submitted_at?: string
          task_id: string
        }
        Update: {
          sol_link?: string
          solution_summary?: string
          std_id?: string
          submitted_at?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "submissions_std_id_task_id_fkey"
            columns: ["std_id", "task_id"]
            isOneToOne: true
            referencedRelation: "applications"
            referencedColumns: ["std_id", "task_id"]
          },
        ]
      }
      task_openings: {
        Row: {
          opened_at: string
          std_id: string
          task_id: string
        }
        ComputedFields: never
        Insert: {
          opened_at?: string
          std_id: string
          task_id: string
        }
        Update: {
          opened_at?: string
          std_id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_openings_std_id_task_id_fkey"
            columns: ["std_id", "task_id"]
            isOneToOne: true
            referencedRelation: "applications"
            referencedColumns: ["std_id", "task_id"]
          },
        ]
      }
      tasks: {
        Row: {
          category: string
          comp_id: string
          created_at: string
          requirements: string
          task_discrip: string
          task_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          category: string
          comp_id: string
          created_at?: string
          requirements?: string
          task_discrip: string
          task_id?: string
          title: string
        }
        Update: {
          category?: string
          comp_id?: string
          created_at?: string
          requirements?: string
          task_discrip?: string
          task_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_comp_id_fkey"
            columns: ["comp_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["comp_id"]
          },
        ]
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
      claim_eligibility: { Args: Record<PropertyKey, never>; Returns: string }
      cv_accepted: { Args: { _uid: string }; Returns: boolean }
      get_my_company_email: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "company" | "student"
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
      app_role: ["company", "student"],
    },
  },
} as const
