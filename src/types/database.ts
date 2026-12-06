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
      academic_entity_requests: {
        Row: {
          created_at: string
          entity_type: string
          id: string
          parent_id: string | null
          proposed_data: NonNullable<Json>
          reason: string | null
          requester_id: string
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_type: string
          id?: string
          parent_id?: string | null
          proposed_data: NonNullable<Json>
          reason?: string | null
          requester_id: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          entity_type?: string
          id?: string
          parent_id?: string | null
          proposed_data?: NonNullable<Json>
          reason?: string | null
          requester_id?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'academic_entity_requests_requester_id_fkey'
            columns: ['requester_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'academic_entity_requests_reviewed_by_fkey'
            columns: ['reviewed_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      bookmarks: {
        Row: {
          created_at: string
          id: string
          resource_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          resource_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          resource_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'material_bookmarks_material_id_fkey'
            columns: ['resource_id']
            isOneToOne: false
            referencedRelation: 'resources'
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
      branches: {
        Row: {
          course_id: string
          created_at: string
          description: string | null
          id: string
          is_demo: boolean
          name: string
          short_code: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          description?: string | null
          id?: string
          is_demo?: boolean
          name: string
          short_code: string
          updated_at?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          description?: string | null
          id?: string
          is_demo?: boolean
          name?: string
          short_code?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'branches_course_id_fkey'
            columns: ['course_id']
            isOneToOne: false
            referencedRelation: 'courses'
            referencedColumns: ['id']
          },
        ]
      }
      colleges: {
        Row: {
          city: string | null
          created_at: string
          id: string
          is_demo: boolean
          name: string
          short_code: string
          slug: string
          state: string | null
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          created_at?: string
          id?: string
          is_demo?: boolean
          name: string
          short_code: string
          slug: string
          state?: string | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          city?: string | null
          created_at?: string
          id?: string
          is_demo?: boolean
          name?: string
          short_code?: string
          slug?: string
          state?: string | null
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      communities: {
        Row: {
          branch_id: string | null
          college_id: string
          course_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_demo: boolean
          name: string
          semester_id: string | null
          slug: string
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          branch_id?: string | null
          college_id: string
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_demo?: boolean
          name: string
          semester_id?: string | null
          slug: string
          updated_at?: string
          visibility?: string
        }
        Update: {
          branch_id?: string | null
          college_id?: string
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_demo?: boolean
          name?: string
          semester_id?: string | null
          slug?: string
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: 'communities_branch_id_fkey'
            columns: ['branch_id']
            isOneToOne: false
            referencedRelation: 'branches'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'communities_college_id_fkey'
            columns: ['college_id']
            isOneToOne: false
            referencedRelation: 'colleges'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'communities_course_id_fkey'
            columns: ['course_id']
            isOneToOne: false
            referencedRelation: 'courses'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'communities_created_by_fkey'
            columns: ['created_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'communities_semester_id_fkey'
            columns: ['semester_id']
            isOneToOne: false
            referencedRelation: 'semesters'
            referencedColumns: ['id']
          },
        ]
      }
      community_members: {
        Row: {
          community_id: string
          id: string
          joined_at: string
          member_role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          community_id: string
          id?: string
          joined_at?: string
          member_role?: string
          user_id: string
        }
        Update: {
          community_id?: string
          id?: string
          joined_at?: string
          member_role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'community_members_community_id_fkey'
            columns: ['community_id']
            isOneToOne: false
            referencedRelation: 'communities'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'community_members_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      community_resources: {
        Row: {
          community_id: string
          created_at: string
          id: string
          resource_id: string
          shared_by: string
        }
        ComputedFields: never
        Insert: {
          community_id: string
          created_at?: string
          id?: string
          resource_id: string
          shared_by: string
        }
        Update: {
          community_id?: string
          created_at?: string
          id?: string
          resource_id?: string
          shared_by?: string
        }
        Relationships: [
          {
            foreignKeyName: 'community_resources_community_id_fkey'
            columns: ['community_id']
            isOneToOne: false
            referencedRelation: 'communities'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'community_resources_resource_id_fkey'
            columns: ['resource_id']
            isOneToOne: false
            referencedRelation: 'resources'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'community_resources_shared_by_fkey'
            columns: ['shared_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      courses: {
        Row: {
          college_id: string
          created_at: string
          degree_level: string
          duration_semesters: number
          id: string
          is_demo: boolean
          name: string
          short_code: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          college_id: string
          created_at?: string
          degree_level?: string
          duration_semesters?: number
          id?: string
          is_demo?: boolean
          name: string
          short_code: string
          updated_at?: string
        }
        Update: {
          college_id?: string
          created_at?: string
          degree_level?: string
          duration_semesters?: number
          id?: string
          is_demo?: boolean
          name?: string
          short_code?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'courses_college_id_fkey'
            columns: ['college_id']
            isOneToOne: false
            referencedRelation: 'colleges'
            referencedColumns: ['id']
          },
        ]
      }
      curriculum_subjects: {
        Row: {
          created_at: string
          credits: number | null
          display_order: number
          id: string
          is_demo: boolean
          is_elective: boolean
          semester_id: string
          subject_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credits?: number | null
          display_order?: number
          id?: string
          is_demo?: boolean
          is_elective?: boolean
          semester_id: string
          subject_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          credits?: number | null
          display_order?: number
          id?: string
          is_demo?: boolean
          is_elective?: boolean
          semester_id?: string
          subject_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'curriculum_subjects_semester_id_fkey'
            columns: ['semester_id']
            isOneToOne: false
            referencedRelation: 'semesters'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'curriculum_subjects_subject_id_fkey'
            columns: ['subject_id']
            isOneToOne: false
            referencedRelation: 'subjects'
            referencedColumns: ['id']
          },
        ]
      }
      material_requests: {
        Row: {
          category_id: string
          community_id: string | null
          created_at: string
          curriculum_subject_id: string | null
          details: string | null
          fulfilled_resource_id: string | null
          id: string
          requester_id: string
          status: Database['public']['Enums']['request_status']
          subject_id: string | null
          title: string
          unit_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          community_id?: string | null
          created_at?: string
          curriculum_subject_id?: string | null
          details?: string | null
          fulfilled_resource_id?: string | null
          id?: string
          requester_id: string
          status?: Database['public']['Enums']['request_status']
          subject_id?: string | null
          title: string
          unit_id?: string | null
          updated_at?: string
        }
        Update: {
          category_id?: string
          community_id?: string | null
          created_at?: string
          curriculum_subject_id?: string | null
          details?: string | null
          fulfilled_resource_id?: string | null
          id?: string
          requester_id?: string
          status?: Database['public']['Enums']['request_status']
          subject_id?: string | null
          title?: string
          unit_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'material_requests_category_id_fkey'
            columns: ['category_id']
            isOneToOne: false
            referencedRelation: 'resource_categories'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'material_requests_community_id_fkey'
            columns: ['community_id']
            isOneToOne: false
            referencedRelation: 'communities'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'material_requests_curriculum_subject_id_fkey'
            columns: ['curriculum_subject_id']
            isOneToOne: false
            referencedRelation: 'curriculum_subjects'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'material_requests_fulfilled_material_id_fkey'
            columns: ['fulfilled_resource_id']
            isOneToOne: false
            referencedRelation: 'resources'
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
      notifications: {
        Row: {
          actor_id: string | null
          body: string | null
          created_at: string
          id: string
          is_read: boolean
          link_path: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          body?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          link_path?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          actor_id?: string | null
          body?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          link_path?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'notifications_actor_id_fkey'
            columns: ['actor_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'notifications_user_id_fkey'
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
          bio: string | null
          branch_id: string | null
          college_id: string | null
          course_id: string | null
          created_at: string
          current_semester: number | null
          full_name: string
          graduation_year: number | null
          id: string
          role: string
          semester_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          branch_id?: string | null
          college_id?: string | null
          course_id?: string | null
          created_at?: string
          current_semester?: number | null
          full_name: string
          graduation_year?: number | null
          id: string
          role?: string
          semester_id?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          branch_id?: string | null
          college_id?: string | null
          course_id?: string | null
          created_at?: string
          current_semester?: number | null
          full_name?: string
          graduation_year?: number | null
          id?: string
          role?: string
          semester_id?: string | null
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
            foreignKeyName: 'profiles_course_id_fkey'
            columns: ['course_id']
            isOneToOne: false
            referencedRelation: 'courses'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'profiles_semester_id_fkey'
            columns: ['semester_id']
            isOneToOne: false
            referencedRelation: 'semesters'
            referencedColumns: ['id']
          },
        ]
      }
      reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          reason: string
          reporter_id: string
          resource_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database['public']['Enums']['report_status']
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          reason: string
          reporter_id: string
          resource_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database['public']['Enums']['report_status']
          updated_at?: string
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          reason?: string
          reporter_id?: string
          resource_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database['public']['Enums']['report_status']
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'material_reports_material_id_fkey'
            columns: ['resource_id']
            isOneToOne: false
            referencedRelation: 'resources'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'material_reports_reporter_id_fkey'
            columns: ['reporter_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'reports_reviewed_by_fkey'
            columns: ['reviewed_by']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      request_responses: {
        Row: {
          created_at: string
          id: string
          message: string | null
          request_id: string
          resource_id: string | null
          responder_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message?: string | null
          request_id: string
          resource_id?: string | null
          responder_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string | null
          request_id?: string
          resource_id?: string | null
          responder_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'request_responses_request_id_fkey'
            columns: ['request_id']
            isOneToOne: false
            referencedRelation: 'material_requests'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'request_responses_resource_id_fkey'
            columns: ['resource_id']
            isOneToOne: false
            referencedRelation: 'resources'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'request_responses_responder_id_fkey'
            columns: ['responder_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      resource_categories: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          id: string
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      resource_files: {
        Row: {
          created_at: string
          file_name: string
          file_path: string
          file_size_bytes: number
          id: string
          is_primary: boolean
          mime_type: string
          resource_id: string
          storage_bucket: string
          uploader_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          file_path: string
          file_size_bytes: number
          id?: string
          is_primary?: boolean
          mime_type: string
          resource_id: string
          storage_bucket?: string
          uploader_id: string
        }
        Update: {
          created_at?: string
          file_name?: string
          file_path?: string
          file_size_bytes?: number
          id?: string
          is_primary?: boolean
          mime_type?: string
          resource_id?: string
          storage_bucket?: string
          uploader_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'resource_files_resource_id_fkey'
            columns: ['resource_id']
            isOneToOne: false
            referencedRelation: 'resources'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'resource_files_uploader_id_fkey'
            columns: ['uploader_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      resource_upvotes: {
        Row: {
          created_at: string
          id: string
          resource_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          resource_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          resource_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'material_votes_material_id_fkey'
            columns: ['resource_id']
            isOneToOne: false
            referencedRelation: 'resources'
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
      resources: {
        Row: {
          academic_year: string | null
          category_id: string
          created_at: string
          curriculum_subject_id: string
          description: string | null
          download_count: number
          id: string
          title: string
          unit_id: string | null
          updated_at: string
          uploader_id: string
          upvote_count: number
          visibility: string
        }
        ComputedFields: never
        Insert: {
          academic_year?: string | null
          category_id: string
          created_at?: string
          curriculum_subject_id: string
          description?: string | null
          download_count?: number
          id?: string
          title: string
          unit_id?: string | null
          updated_at?: string
          uploader_id: string
          upvote_count?: number
          visibility?: string
        }
        Update: {
          academic_year?: string | null
          category_id?: string
          created_at?: string
          curriculum_subject_id?: string
          description?: string | null
          download_count?: number
          id?: string
          title?: string
          unit_id?: string | null
          updated_at?: string
          uploader_id?: string
          upvote_count?: number
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: 'resources_category_id_fkey'
            columns: ['category_id']
            isOneToOne: false
            referencedRelation: 'resource_categories'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'resources_curriculum_subject_id_fkey'
            columns: ['curriculum_subject_id']
            isOneToOne: false
            referencedRelation: 'curriculum_subjects'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'resources_unit_id_fkey'
            columns: ['unit_id']
            isOneToOne: false
            referencedRelation: 'units'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'resources_uploader_id_fkey'
            columns: ['uploader_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      semesters: {
        Row: {
          branch_id: string
          created_at: string
          id: string
          is_demo: boolean
          label: string
          semester_number: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          id?: string
          is_demo?: boolean
          label: string
          semester_number: number
          updated_at?: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          id?: string
          is_demo?: boolean
          label?: string
          semester_number?: number
          updated_at?: string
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
      subjects: {
        Row: {
          code: string
          created_at: string
          credits: number | null
          description: string | null
          id: string
          is_demo: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          credits?: number | null
          description?: string | null
          id?: string
          is_demo?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          credits?: number | null
          description?: string | null
          id?: string
          is_demo?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      units: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_demo: boolean
          subject_id: string
          title: string
          unit_number: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_demo?: boolean
          subject_id: string
          title: string
          unit_number: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_demo?: boolean
          subject_id?: string
          title?: string
          unit_number?: number
          updated_at?: string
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
      accept_request_response: {
        Args: { target_response_id: string }
        Returns: undefined
      }
      increment_resource_download: {
        Args: { target_resource_id: string }
        Returns: undefined
      }
      review_academic_entity_request: {
        Args: { decision: string; notes?: string; target_request_id: string }
        Returns: {
          created_at: string
          entity_type: string
          id: string
          parent_id: string | null
          proposed_data: NonNullable<Json>
          reason: string | null
          requester_id: string
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
        }
        SetofOptions: {
          from: '*'
          to: 'academic_entity_requests'
          isOneToOne: true
          isSetofReturn: false
        }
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

export type RequestStatusDb = Database['public']['Enums']['request_status']
export type ReportStatusDb = Database['public']['Enums']['report_status']
export type ProfileRoleDb = 'student' | 'moderator' | 'admin'
export type ResourceVisibilityDb = 'public' | 'community' | 'private'
export type CommunityVisibilityDb = 'public' | 'campus' | 'members_only'
export type AcademicEntityTypeDb =
  | 'college'
  | 'course'
  | 'branch'
  | 'semester'
  | 'subject'
  | 'curriculum_subject'
  | 'unit'

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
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
