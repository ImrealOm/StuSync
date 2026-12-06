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
    PostgrestVersion: '17.1'
  }
  public: {
    Tables: {
      branches: {
        Row: {
          created_at: string
          degree_course_id: string
          id: string
          name: string
          short_code: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          degree_course_id: string
          id?: string
          name: string
          short_code: string
        }
        Update: {
          created_at?: string
          degree_course_id?: string
          id?: string
          name?: string
          short_code?: string
        }
        Relationships: [
          {
            foreignKeyName: 'branches_degree_course_id_fkey'
            columns: ['degree_course_id']
            isOneToOne: false
            referencedRelation: 'degree_courses'
            referencedColumns: ['id']
          },
        ]
      }
      colleges: {
        Row: {
          city: string | null
          created_at: string
          id: string
          name: string
          short_code: string
          state: string | null
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          created_at?: string
          id?: string
          name: string
          short_code: string
          state?: string | null
        }
        Update: {
          city?: string | null
          created_at?: string
          id?: string
          name?: string
          short_code?: string
          state?: string | null
        }
        Relationships: []
      }
      degree_courses: {
        Row: {
          college_id: string
          created_at: string
          duration_semesters: number
          id: string
          name: string
          short_code: string
        }
        ComputedFields: never
        Insert: {
          college_id: string
          created_at?: string
          duration_semesters?: number
          id?: string
          name: string
          short_code: string
        }
        Update: {
          college_id?: string
          created_at?: string
          duration_semesters?: number
          id?: string
          name?: string
          short_code?: string
        }
        Relationships: [
          {
            foreignKeyName: 'degree_courses_college_id_fkey'
            columns: ['college_id']
            isOneToOne: false
            referencedRelation: 'colleges'
            referencedColumns: ['id']
          },
        ]
      }
      material_bookmarks: {
        Row: {
          created_at: string
          material_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          material_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          material_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'material_bookmarks_material_id_fkey'
            columns: ['material_id']
            isOneToOne: false
            referencedRelation: 'study_materials'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'material_bookmarks_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      material_reports: {
        Row: {
          created_at: string
          id: string
          material_id: string
          reason: string
          reporter_id: string
          status: Database['public']['Enums']['report_status']
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          material_id: string
          reason: string
          reporter_id: string
          status?: Database['public']['Enums']['report_status']
        }
        Update: {
          created_at?: string
          id?: string
          material_id?: string
          reason?: string
          reporter_id?: string
          status?: Database['public']['Enums']['report_status']
        }
        Relationships: [
          {
            foreignKeyName: 'material_reports_material_id_fkey'
            columns: ['material_id']
            isOneToOne: false
            referencedRelation: 'study_materials'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'material_reports_reporter_id_fkey'
            columns: ['reporter_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      material_requests: {
        Row: {
          category: Database['public']['Enums']['material_category']
          created_at: string
          details: string | null
          fulfilled_material_id: string | null
          id: string
          requester_id: string
          status: Database['public']['Enums']['request_status']
          subject_id: string
          title: string
          unit_id: string | null
        }
        ComputedFields: never
        Insert: {
          category: Database['public']['Enums']['material_category']
          created_at?: string
          details?: string | null
          fulfilled_material_id?: string | null
          id?: string
          requester_id: string
          status?: Database['public']['Enums']['request_status']
          subject_id: string
          title: string
          unit_id?: string | null
        }
        Update: {
          category?: Database['public']['Enums']['material_category']
          created_at?: string
          details?: string | null
          fulfilled_material_id?: string | null
          id?: string
          requester_id?: string
          status?: Database['public']['Enums']['request_status']
          subject_id?: string
          title?: string
          unit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'material_requests_fulfilled_material_id_fkey'
            columns: ['fulfilled_material_id']
            isOneToOne: false
            referencedRelation: 'study_materials'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'material_requests_requester_id_fkey'
            columns: ['requester_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'material_requests_subject_id_fkey'
            columns: ['subject_id']
            isOneToOne: false
            referencedRelation: 'subjects'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'material_requests_unit_id_fkey'
            columns: ['unit_id']
            isOneToOne: false
            referencedRelation: 'units'
            referencedColumns: ['id']
          },
        ]
      }
      material_votes: {
        Row: {
          created_at: string
          material_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          material_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          material_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'material_votes_material_id_fkey'
            columns: ['material_id']
            isOneToOne: false
            referencedRelation: 'study_materials'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'material_votes_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          branch_id: string | null
          college_id: string | null
          created_at: string
          current_semester: number | null
          degree_course_id: string | null
          full_name: string
          graduation_year: number | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          branch_id?: string | null
          college_id?: string | null
          created_at?: string
          current_semester?: number | null
          degree_course_id?: string | null
          full_name: string
          graduation_year?: number | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          branch_id?: string | null
          college_id?: string | null
          created_at?: string
          current_semester?: number | null
          degree_course_id?: string | null
          full_name?: string
          graduation_year?: number | null
          id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'profiles_branch_id_fkey'
            columns: ['branch_id']
            isOneToOne: false
            referencedRelation: 'branches'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'profiles_college_id_fkey'
            columns: ['college_id']
            isOneToOne: false
            referencedRelation: 'colleges'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'profiles_degree_course_id_fkey'
            columns: ['degree_course_id']
            isOneToOne: false
            referencedRelation: 'degree_courses'
            referencedColumns: ['id']
          },
        ]
      }
      semesters: {
        Row: {
          branch_id: string
          created_at: string
          id: string
          label: string
          semester_number: number
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          id?: string
          label: string
          semester_number: number
        }
        Update: {
          branch_id?: string
          created_at?: string
          id?: string
          label?: string
          semester_number?: number
        }
        Relationships: [
          {
            foreignKeyName: 'semesters_branch_id_fkey'
            columns: ['branch_id']
            isOneToOne: false
            referencedRelation: 'branches'
            referencedColumns: ['id']
          },
        ]
      }
      study_materials: {
        Row: {
          academic_year: string | null
          category: Database['public']['Enums']['material_category']
          created_at: string
          description: string | null
          download_count: number
          file_name: string
          file_path: string
          file_size_bytes: number
          id: string
          mime_type: string
          title: string
          unit_id: string
          uploader_id: string
          upvote_count: number
        }
        ComputedFields: never
        Insert: {
          academic_year?: string | null
          category: Database['public']['Enums']['material_category']
          created_at?: string
          description?: string | null
          download_count?: number
          file_name: string
          file_path: string
          file_size_bytes: number
          id?: string
          mime_type: string
          title: string
          unit_id: string
          uploader_id: string
          upvote_count?: number
        }
        Update: {
          academic_year?: string | null
          category?: Database['public']['Enums']['material_category']
          created_at?: string
          description?: string | null
          download_count?: number
          file_name?: string
          file_path?: string
          file_size_bytes?: number
          id?: string
          mime_type?: string
          title?: string
          unit_id?: string
          uploader_id?: string
          upvote_count?: number
        }
        Relationships: [
          {
            foreignKeyName: 'study_materials_unit_id_fkey'
            columns: ['unit_id']
            isOneToOne: false
            referencedRelation: 'units'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'study_materials_uploader_id_fkey'
            columns: ['uploader_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      subjects: {
        Row: {
          code: string
          created_at: string
          credits: number | null
          id: string
          name: string
          semester_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          credits?: number | null
          id?: string
          name: string
          semester_id: string
        }
        Update: {
          code?: string
          created_at?: string
          credits?: number | null
          id?: string
          name?: string
          semester_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'subjects_semester_id_fkey'
            columns: ['semester_id']
            isOneToOne: false
            referencedRelation: 'semesters'
            referencedColumns: ['id']
          },
        ]
      }
      units: {
        Row: {
          created_at: string
          description: string | null
          id: string
          subject_id: string
          title: string
          unit_number: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          subject_id: string
          title: string
          unit_number: number
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          subject_id?: string
          title?: string
          unit_number?: number
        }
        Relationships: [
          {
            foreignKeyName: 'units_subject_id_fkey'
            columns: ['subject_id']
            isOneToOne: false
            referencedRelation: 'subjects'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      ensure_unit: {
        Args: {
          target_description?: string
          target_subject_id: string
          target_title: string
          target_unit_number: number
        }
        Returns: {
          created_at: string
          description: string | null
          id: string
          subject_id: string
          title: string
          unit_number: number
        }
        SetofOptions: {
          from: '*'
          to: 'units'
          isOneToOne: true
          isSetofReturn: false
        }
      }
      fulfill_material_request: {
        Args: { target_material_id: string; target_request_id: string }
        Returns: undefined
      }
      increment_material_download: {
        Args: { target_material_id: string }
        Returns: undefined
      }
    }
    Enums: {
      material_category:
        | 'notes'
        | 'pyq'
        | 'assignment'
        | 'lab_manual'
        | 'reference'
      report_status: 'pending' | 'reviewed' | 'resolved'
      request_status: 'open' | 'fulfilled' | 'closed'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type PublicSchema = Database['public']

export type MaterialCategoryDb = Database['public']['Enums']['material_category']
export type RequestStatusDb = Database['public']['Enums']['request_status']
export type ReportStatusDb = Database['public']['Enums']['report_status']

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] &
        DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] &
        DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema['Enums']
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      material_category: [
        'notes',
        'pyq',
        'assignment',
        'lab_manual',
        'reference',
      ],
      report_status: ['pending', 'reviewed', 'resolved'],
      request_status: ['open', 'fulfilled', 'closed'],
    },
  },
} as const
