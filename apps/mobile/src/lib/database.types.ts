export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: { Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json }; Returns: Json };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      expense_revisions: {
        Row: {
          before: NonNullable<Json>;
          created_at: string;
          edited_by: string;
          expense_id: string;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          before: NonNullable<Json>;
          created_at?: string;
          edited_by: string;
          expense_id: string;
          id?: string;
        };
        Update: {
          before?: NonNullable<Json>;
          created_at?: string;
          edited_by?: string;
          expense_id?: string;
          id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'expense_revisions_edited_by_fkey';
            columns: ['edited_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'expense_revisions_expense_id_fkey';
            columns: ['expense_id'];
            isOneToOne: false;
            referencedRelation: 'expenses';
            referencedColumns: ['id'];
          },
        ];
      };
      expense_splits: {
        Row: {
          amount_cents: number;
          expense_id: string;
          user_id: string;
          weight: number | null;
        };
        ComputedFields: never;
        Insert: {
          amount_cents: number;
          expense_id: string;
          user_id: string;
          weight?: number | null;
        };
        Update: {
          amount_cents?: number;
          expense_id?: string;
          user_id?: string;
          weight?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'expense_splits_expense_id_fkey';
            columns: ['expense_id'];
            isOneToOne: false;
            referencedRelation: 'expenses';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'expense_splits_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      expenses: {
        Row: {
          /** Computed column (visible_items): the items as the reader may see them. Read-only. */
          visible_items: Json | null;
          amount_cents: number;
          category: string | null;
          created_at: string;
          created_by: string;
          deleted_at: string | null;
          description: string;
          exchange_rate: number | null;
          group_id: string;
          id: string;
          items: Json | null;
          notes: string | null;
          occurred_at: string;
          original_amount: number | null;
          original_currency: string | null;
          payer_id: string;
          rate_date: string | null;
          rate_source: string | null;
          receipt_path: string | null;
          recurring_id: string | null;
          split_method: Database['public']['Enums']['split_method'];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount_cents: number;
          category?: string | null;
          created_at?: string;
          created_by: string;
          deleted_at?: string | null;
          description: string;
          exchange_rate?: number | null;
          group_id: string;
          id?: string;
          items?: Json | null;
          notes?: string | null;
          occurred_at?: string;
          original_amount?: number | null;
          original_currency?: string | null;
          payer_id: string;
          rate_date?: string | null;
          rate_source?: string | null;
          receipt_path?: string | null;
          recurring_id?: string | null;
          split_method: Database['public']['Enums']['split_method'];
          updated_at?: string;
        };
        Update: {
          amount_cents?: number;
          category?: string | null;
          created_at?: string;
          created_by?: string;
          deleted_at?: string | null;
          description?: string;
          exchange_rate?: number | null;
          group_id?: string;
          id?: string;
          items?: Json | null;
          notes?: string | null;
          occurred_at?: string;
          original_amount?: number | null;
          original_currency?: string | null;
          payer_id?: string;
          rate_date?: string | null;
          rate_source?: string | null;
          receipt_path?: string | null;
          recurring_id?: string | null;
          split_method?: Database['public']['Enums']['split_method'];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'expenses_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'expenses_group_id_fkey';
            columns: ['group_id'];
            isOneToOne: false;
            referencedRelation: 'groups';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'expenses_payer_id_fkey';
            columns: ['payer_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'expenses_recurring_id_fkey';
            columns: ['recurring_id'];
            isOneToOne: false;
            referencedRelation: 'recurring_expenses';
            referencedColumns: ['id'];
          },
        ];
      };
      group_invites: {
        Row: {
          accepted_at: string | null;
          accepted_by: string | null;
          created_at: string;
          expires_at: string;
          group_id: string;
          guest_id: string | null;
          id: string;
          invited_by: string;
          revoked_at: string | null;
          revoked_by: string | null;
          token: string;
        };
        ComputedFields: never;
        Insert: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          created_at?: string;
          expires_at?: string;
          group_id: string;
          guest_id?: string | null;
          id?: string;
          invited_by: string;
          revoked_at?: string | null;
          revoked_by?: string | null;
          token?: string;
        };
        Update: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          created_at?: string;
          expires_at?: string;
          group_id?: string;
          guest_id?: string | null;
          id?: string;
          invited_by?: string;
          revoked_at?: string | null;
          revoked_by?: string | null;
          token?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'group_invites_accepted_by_fkey';
            columns: ['accepted_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'group_invites_group_id_fkey';
            columns: ['group_id'];
            isOneToOne: false;
            referencedRelation: 'groups';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'group_invites_guest_id_fkey';
            columns: ['guest_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'group_invites_invited_by_fkey';
            columns: ['invited_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'group_invites_revoked_by_fkey';
            columns: ['revoked_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      group_members: {
        Row: {
          group_id: string;
          joined_at: string;
          left_at: string | null;
          role: Database['public']['Enums']['group_role'];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          group_id: string;
          joined_at?: string;
          left_at?: string | null;
          role?: Database['public']['Enums']['group_role'];
          user_id: string;
        };
        Update: {
          group_id?: string;
          joined_at?: string;
          left_at?: string | null;
          role?: Database['public']['Enums']['group_role'];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'group_members_group_id_fkey';
            columns: ['group_id'];
            isOneToOne: false;
            referencedRelation: 'groups';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'group_members_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      groups: {
        Row: {
          archived_at: string | null;
          closed_at: string | null;
          closed_by: string | null;
          created_at: string;
          created_by: string;
          currency: string;
          default_split_id: string | null;
          icon: string | null;
          id: string;
          name: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          closed_at?: string | null;
          closed_by?: string | null;
          created_at?: string;
          created_by: string;
          currency: string;
          default_split_id?: string | null;
          icon?: string | null;
          id?: string;
          name: string;
          updated_at?: string;
        };
        Update: {
          archived_at?: string | null;
          closed_at?: string | null;
          closed_by?: string | null;
          created_at?: string;
          created_by?: string;
          currency?: string;
          default_split_id?: string | null;
          icon?: string | null;
          id?: string;
          name?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'groups_closed_by_fkey';
            columns: ['closed_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'groups_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'groups_default_split_id_fkey';
            columns: ['default_split_id'];
            isOneToOne: false;
            referencedRelation: 'saved_splits';
            referencedColumns: ['id'];
          },
        ];
      };
      guest_claims: {
        Row: {
          created_at: string;
          group_id: string;
          guest_id: string;
          id: string;
          merged_by: string | null;
          moved: NonNullable<Json>;
          undone_at: string | null;
          undone_by: string | null;
          user_id: string;
          via: string;
          was_member: boolean;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          group_id: string;
          guest_id: string;
          id?: string;
          merged_by?: string | null;
          moved: NonNullable<Json>;
          undone_at?: string | null;
          undone_by?: string | null;
          user_id: string;
          via: string;
          was_member: boolean;
        };
        Update: {
          created_at?: string;
          group_id?: string;
          guest_id?: string;
          id?: string;
          merged_by?: string | null;
          moved?: NonNullable<Json>;
          undone_at?: string | null;
          undone_by?: string | null;
          user_id?: string;
          via?: string;
          was_member?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'guest_claims_group_id_fkey';
            columns: ['group_id'];
            isOneToOne: false;
            referencedRelation: 'groups';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'guest_claims_guest_id_fkey';
            columns: ['guest_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'guest_claims_merged_by_fkey';
            columns: ['merged_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'guest_claims_undone_by_fkey';
            columns: ['undone_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'guest_claims_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      guest_links: {
        Row: {
          created_at: string;
          created_by: string | null;
          group_id: string;
          guest_id: string;
          last_viewed_at: string | null;
          revoked_at: string | null;
          revoked_by: string | null;
          token: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          group_id: string;
          guest_id: string;
          last_viewed_at?: string | null;
          revoked_at?: string | null;
          revoked_by?: string | null;
          token?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          group_id?: string;
          guest_id?: string;
          last_viewed_at?: string | null;
          revoked_at?: string | null;
          revoked_by?: string | null;
          token?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'guest_links_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'guest_links_group_id_fkey';
            columns: ['group_id'];
            isOneToOne: false;
            referencedRelation: 'groups';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'guest_links_guest_id_fkey';
            columns: ['guest_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'guest_links_revoked_by_fkey';
            columns: ['revoked_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      hidden_groups: {
        Row: {
          group_id: string;
          hidden_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          group_id: string;
          hidden_at?: string;
          user_id?: string;
        };
        Update: {
          group_id?: string;
          hidden_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'hidden_groups_group_id_fkey';
            columns: ['group_id'];
            isOneToOne: false;
            referencedRelation: 'groups';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'hidden_groups_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      notifications: {
        Row: {
          actor_id: string | null;
          amount_cents: number | null;
          claim_id: string | null;
          created_at: string;
          group_id: string | null;
          id: string;
          kind: string;
          read_at: string | null;
          recurring_id: string | null;
          settlement_id: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          actor_id?: string | null;
          amount_cents?: number | null;
          claim_id?: string | null;
          created_at?: string;
          group_id?: string | null;
          id?: string;
          kind: string;
          read_at?: string | null;
          recurring_id?: string | null;
          settlement_id?: string | null;
          user_id: string;
        };
        Update: {
          actor_id?: string | null;
          amount_cents?: number | null;
          claim_id?: string | null;
          created_at?: string;
          group_id?: string | null;
          id?: string;
          kind?: string;
          read_at?: string | null;
          recurring_id?: string | null;
          settlement_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'notifications_actor_id_fkey';
            columns: ['actor_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'notifications_claim_id_fkey';
            columns: ['claim_id'];
            isOneToOne: false;
            referencedRelation: 'guest_claims';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'notifications_group_id_fkey';
            columns: ['group_id'];
            isOneToOne: false;
            referencedRelation: 'groups';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'notifications_recurring_id_fkey';
            columns: ['recurring_id'];
            isOneToOne: false;
            referencedRelation: 'recurring_expenses';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'notifications_settlement_id_fkey';
            columns: ['settlement_id'];
            isOneToOne: false;
            referencedRelation: 'settlements';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'notifications_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      payment_methods: {
        Row: {
          account_name: string | null;
          created_at: string;
          id: string;
          kind: string;
          payid_type: string;
          updated_at: string;
          user_id: string;
          value: string;
        };
        ComputedFields: never;
        Insert: {
          account_name?: string | null;
          created_at?: string;
          id?: string;
          kind: string;
          payid_type: string;
          updated_at?: string;
          user_id: string;
          value: string;
        };
        Update: {
          account_name?: string | null;
          created_at?: string;
          id?: string;
          kind?: string;
          payid_type?: string;
          updated_at?: string;
          user_id?: string;
          value?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'payment_methods_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      pro_accounts: {
        Row: {
          since: string;
          source: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          since?: string;
          source?: string;
          user_id: string;
        };
        Update: {
          since?: string;
          source?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'pro_accounts_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          claimed_at: string | null;
          claimed_by: string | null;
          created_at: string;
          created_by: string | null;
          currency: string;
          currency_chosen: boolean;
          deleted_at: string | null;
          guest_group_id: string | null;
          id: string;
          is_guest: boolean;
          name: string;
          receipt_scan_consent: boolean | null;
          receipt_scan_consent_at: string | null;
          time_zone: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          claimed_at?: string | null;
          claimed_by?: string | null;
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          currency_chosen?: boolean;
          deleted_at?: string | null;
          guest_group_id?: string | null;
          id: string;
          is_guest?: boolean;
          name: string;
          receipt_scan_consent?: boolean | null;
          receipt_scan_consent_at?: string | null;
          time_zone?: string | null;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          claimed_at?: string | null;
          claimed_by?: string | null;
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          currency_chosen?: boolean;
          deleted_at?: string | null;
          guest_group_id?: string | null;
          id?: string;
          is_guest?: boolean;
          name?: string;
          receipt_scan_consent?: boolean | null;
          receipt_scan_consent_at?: string | null;
          time_zone?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'profiles_claimed_by_fkey';
            columns: ['claimed_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'profiles_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'profiles_guest_group_id_fkey';
            columns: ['guest_group_id'];
            isOneToOne: false;
            referencedRelation: 'groups';
            referencedColumns: ['id'];
          },
        ];
      };
      receipt_scans: {
        Row: {
          created_at: string;
          id: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: never;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: never;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'receipt_scans_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      receipt_trash: {
        Row: {
          attempts: number;
          last_error: string | null;
          path: string;
          queued_at: string;
          tried_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          attempts?: number;
          last_error?: string | null;
          path: string;
          queued_at?: string;
          tried_at?: string | null;
        };
        Update: {
          attempts?: number;
          last_error?: string | null;
          path?: string;
          queued_at?: string;
          tried_at?: string | null;
        };
        Relationships: [];
      };
      recurring_expenses: {
        Row: {
          amount_cents: number | null;
          category: string | null;
          created_at: string;
          created_by: string;
          description: string;
          due_date: string | null;
          due_reminded: boolean;
          end_date: string | null;
          frequency: string;
          group_id: string;
          heads_up_days: number;
          heads_up_for: string | null;
          id: string;
          items: Json | null;
          next_date: string;
          occurrences: number;
          paused: boolean;
          payer_id: string;
          remaining: number | null;
          split_input: NonNullable<Json>;
          split_method: Database['public']['Enums']['split_method'];
          splits: Json | null;
          start_date: string;
          stopped_at: string | null;
          updated_at: string;
          variable: boolean;
          recurring_audience: string | null;
        };
        ComputedFields: 'recurring_audience';
        Insert: {
          amount_cents?: number | null;
          category?: string | null;
          created_at?: string;
          created_by: string;
          description: string;
          due_date?: string | null;
          due_reminded?: boolean;
          end_date?: string | null;
          frequency: string;
          group_id: string;
          heads_up_days?: number;
          heads_up_for?: string | null;
          id?: string;
          items?: Json | null;
          next_date: string;
          occurrences?: number;
          paused?: boolean;
          payer_id: string;
          remaining?: number | null;
          split_input: NonNullable<Json>;
          split_method: Database['public']['Enums']['split_method'];
          splits?: Json | null;
          start_date: string;
          stopped_at?: string | null;
          updated_at?: string;
          variable?: boolean;
        };
        Update: {
          amount_cents?: number | null;
          category?: string | null;
          created_at?: string;
          created_by?: string;
          description?: string;
          due_date?: string | null;
          due_reminded?: boolean;
          end_date?: string | null;
          frequency?: string;
          group_id?: string;
          heads_up_days?: number;
          heads_up_for?: string | null;
          id?: string;
          items?: Json | null;
          next_date?: string;
          occurrences?: number;
          paused?: boolean;
          payer_id?: string;
          remaining?: number | null;
          split_input?: NonNullable<Json>;
          split_method?: Database['public']['Enums']['split_method'];
          splits?: Json | null;
          start_date?: string;
          stopped_at?: string | null;
          updated_at?: string;
          variable?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'recurring_expenses_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'recurring_expenses_group_id_fkey';
            columns: ['group_id'];
            isOneToOne: false;
            referencedRelation: 'groups';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'recurring_expenses_payer_id_fkey';
            columns: ['payer_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      saved_splits: {
        Row: {
          created_at: string;
          created_by: string | null;
          group_id: string;
          id: string;
          method: string;
          name: string;
          shares: NonNullable<Json>;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          group_id: string;
          id?: string;
          method: string;
          name: string;
          shares: NonNullable<Json>;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          group_id?: string;
          id?: string;
          method?: string;
          name?: string;
          shares?: NonNullable<Json>;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'saved_splits_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'saved_splits_group_id_fkey';
            columns: ['group_id'];
            isOneToOne: false;
            referencedRelation: 'groups';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'saved_splits_updated_by_fkey';
            columns: ['updated_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      settlements: {
        Row: {
          amount_cents: number;
          created_at: string;
          created_by: string;
          expense_id: string | null;
          from_user_id: string;
          group_id: string;
          id: string;
          note: string | null;
          occurred_at: string;
          replaces_id: string | null;
          responded_at: string | null;
          responded_by: string | null;
          status: Database['public']['Enums']['settlement_status'];
          to_user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount_cents: number;
          created_at?: string;
          created_by: string;
          expense_id?: string | null;
          from_user_id: string;
          group_id: string;
          id?: string;
          note?: string | null;
          occurred_at?: string;
          replaces_id?: string | null;
          responded_at?: string | null;
          responded_by?: string | null;
          status?: Database['public']['Enums']['settlement_status'];
          to_user_id: string;
        };
        Update: {
          amount_cents?: number;
          created_at?: string;
          created_by?: string;
          expense_id?: string | null;
          from_user_id?: string;
          group_id?: string;
          id?: string;
          note?: string | null;
          occurred_at?: string;
          replaces_id?: string | null;
          responded_at?: string | null;
          responded_by?: string | null;
          status?: Database['public']['Enums']['settlement_status'];
          to_user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'settlements_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'settlements_expense_id_fkey';
            columns: ['expense_id'];
            isOneToOne: false;
            referencedRelation: 'expenses';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'settlements_from_user_id_fkey';
            columns: ['from_user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'settlements_group_id_fkey';
            columns: ['group_id'];
            isOneToOne: false;
            referencedRelation: 'groups';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'settlements_replaces_id_fkey';
            columns: ['replaces_id'];
            isOneToOne: false;
            referencedRelation: 'settlements';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'settlements_responded_by_fkey';
            columns: ['responded_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'settlements_to_user_id_fkey';
            columns: ['to_user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      accept_invite: { Args: { p_guest_id?: string; p_token: string }; Returns: string };
      add_guest: { Args: { p_group_id: string; p_name: string }; Returns: string };
      add_members: { Args: { p_group_id: string; p_user_ids: string[] }; Returns: undefined };
      can_manage_recurring: { Args: { p_created_by: string; p_group_id: string }; Returns: boolean };
      can_manage_saved_split: { Args: { p_created_by: string; p_group_id: string }; Returns: boolean };
      can_read_expense: { Args: { p_created_by: string; p_expense_id: string; p_group_id: string }; Returns: boolean };
      can_see_expense: { Args: { p_created_by: string; p_group_id: string }; Returns: boolean };
      can_see_settlement: { Args: { p_created_by: string; p_from: string; p_group_id: string; p_to: string }; Returns: boolean };
      check_original: { Args: { p_amount_cents: number; p_group_id: string; p_original: Json }; Returns: number };
      check_recurring_input: {
        Args: {
          p_amount_cents: number;
          p_frequency: string;
          p_group_id: string;
          p_heads_up_days: number;
          p_items: Json;
          p_payer_id: string;
          p_split_method: Database['public']['Enums']['split_method'];
          p_splits: Json;
          p_variable: boolean;
        };
        Returns: undefined;
      };
      check_saved_split: { Args: { p_group_id: string; p_method: string; p_shares: Json }; Returns: Json };
      claim_receipt_scan: { Args: Record<PropertyKey, never>; Returns: undefined };
      close_group: { Args: { p_group_id: string }; Returns: undefined };
      complete_recurring_due: { Args: { p_expense_id: string; p_id: string }; Returns: undefined };
      correct_settlement: {
        Args: { p_amount_cents: number; p_note?: string; p_occurred_at?: string; p_settlement_id: string };
        Returns: string;
      };
      create_expense: {
        Args: {
          p_amount_cents: number;
          p_category?: string;
          p_description: string;
          p_group_id: string;
          p_id?: string;
          p_items?: Json;
          p_notes?: string;
          p_occurred_at?: string;
          p_original?: Json;
          p_payer_id: string;
          p_split_method: Database['public']['Enums']['split_method'];
          p_splits: Json;
        };
        Returns: string;
      };
      create_group: {
        Args: { p_currency: string; p_icon?: string; p_name: string };
        Returns: {
          archived_at: string | null;
          closed_at: string | null;
          closed_by: string | null;
          created_at: string;
          created_by: string;
          currency: string;
          default_split_id: string | null;
          icon: string | null;
          id: string;
          name: string;
          updated_at: string;
        };
        SetofOptions: {
          from: '*';
          to: 'groups';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      create_invite: { Args: { p_group_id: string; p_guest_id?: string }; Returns: string };
      create_recurring: {
        Args: {
          p_amount_cents: number;
          p_description: string;
          p_end_date: string;
          p_first_expense_id?: string;
          p_frequency: string;
          p_group_id: string;
          p_heads_up_days: number;
          p_items: Json;
          p_payer_id: string;
          p_remaining: number;
          p_split_input: Json;
          p_split_method: Database['public']['Enums']['split_method'];
          p_splits: Json;
          p_start_date: string;
          p_variable: boolean;
        };
        Returns: string;
      };
      delete_expense: { Args: { p_expense_id: string }; Returns: undefined };
      delete_group: { Args: { p_group_id: string }; Returns: undefined };
      delete_my_account: { Args: Record<PropertyKey, never>; Returns: undefined };
      delete_split: { Args: { p_id: string }; Returns: undefined };
      expense_snapshot: { Args: { p_expense_id: string }; Returns: Json };
      group_balances: {
        Args: { p_group_id: string };
        Returns: {
          balance_cents: number;
          user_id: string;
        }[];
      };
      group_reminders: {
        Args: { p_group_id: string };
        Returns: {
          last_reminded_at: string;
          user_id: string;
        }[];
      };
      group_role_of: { Args: { p_group_id: string; p_user_id: string }; Returns: Database['public']['Enums']['group_role'] };
      guest_link: { Args: { p_group_id: string; p_guest_id: string }; Returns: string };
      guest_view: { Args: { p_token: string }; Returns: Json };
      in_expense_split: { Args: { p_expense_id: string }; Returns: boolean };
      invite_guests: {
        Args: { p_token: string };
        Returns: {
          group_name: string;
          guest_id: string;
          guest_name: string;
        }[];
      };
      is_deleted_member: { Args: { p_user_id: string }; Returns: boolean };
      is_group_closed: { Args: { p_group_id: string }; Returns: boolean };
      is_group_member: { Args: { p_group_id: string }; Returns: boolean };
      is_group_owner: { Args: { p_group_id: string }; Returns: boolean };
      is_member_of: { Args: { p_group_id: string; p_user_id: string }; Returns: boolean };
      is_valid_abn: { Args: { p_abn: string }; Returns: boolean };
      leave_group: { Args: { p_group_id: string }; Returns: undefined };
      mark_notifications_read: { Args: Record<PropertyKey, never>; Returns: undefined };
      member_net_balance: { Args: { p_group_id: string; p_user_id: string }; Returns: number };
      merge_guest: { Args: { p_group_id: string; p_guest_id: string; p_user_id: string }; Returns: undefined };
      move_guest_to: { Args: { p_group_id: string; p_guest_id: string; p_user_id: string }; Returns: Json };
      my_group_summaries: { Args: Record<PropertyKey, never>; Returns: Json };
      my_notifications: {
        Args: Record<PropertyKey, never>;
        Returns: {
          actor_name: string;
          amount_cents: number;
          claim_guest_name: string;
          claim_id: string;
          claim_undone: boolean;
          claim_via: string;
          created_at: string;
          group_currency: string;
          group_icon: string;
          group_id: string;
          group_name: string;
          id: string;
          kind: string;
          read_at: string;
          recurring_description: string;
          recurring_id: string;
          settlement_id: string;
          settlement_status: string;
        }[];
      };
      group_receipts: {
        Args: { p_group_id: string };
        Returns: {
          expense_id: string;
          description: string;
          amount_cents: number;
          payer_id: string;
          occurred_at: string;
          category: string | null;
          original_currency: string | null;
          original_amount: number | null;
          receipt_path: string;
        }[];
      };
      my_spending_between: {
        Args: { p_from: string; p_to: string };
        Returns: {
          group_id: string;
          my_share: number;
        }[];
      };
      notify_group_managers: {
        Args: { p_actor: string; p_claim?: string; p_group_id: string; p_include_me?: boolean; p_kind: string };
        Returns: undefined;
      };
      open_invites: {
        Args: { p_group_id: string };
        Returns: {
          created_at: string;
          expires_at: string;
          guest_id: string;
          guest_name: string;
          id: string;
          invited_by: string;
          invited_by_name: string;
          token: string;
        }[];
      };
      owns_group_with: { Args: { p_user_id: string }; Returns: boolean };
      payments_to_confirm: {
        Args: Record<PropertyKey, never>;
        Returns: {
          amount_cents: number;
          created_at: string;
          from_name: string;
          from_user_id: string;
          group_currency: string;
          group_icon: string;
          group_id: string;
          group_name: string;
          id: string;
          occurred_at: string;
          to_name: string;
          to_user_id: string;
        }[];
      };
      queue_orphan_receipts: { Args: Record<PropertyKey, never>; Returns: number };
      receipt_group: { Args: { p_name: string }; Returns: string };
      receipts_not_removed: { Args: { p_error: string; p_paths: string[] }; Returns: undefined };
      receipts_removed: { Args: { p_paths: string[] }; Returns: undefined };
      receipts_to_remove: { Args: { p_limit?: number }; Returns: string[] };
      record_settlement: {
        Args: {
          p_amount_cents: number;
          p_expense_id?: string;
          p_from_user_id: string;
          p_group_id: string;
          p_id?: string;
          p_note?: string;
          p_occurred_at?: string;
          p_to_user_id: string;
        };
        Returns: string;
      };
      recurring_audience: {
        Args: {
          r: Omit<
            Database['public']['Tables']['recurring_expenses']['Row'],
            Database['public']['Tables']['recurring_expenses']['ComputedFields']
          >;
        };
        Returns: string[];
      };
      recurring_date: { Args: { p_frequency: string; p_n: number; p_start: string }; Returns: string };
      recurring_due: {
        Args: Record<PropertyKey, never>;
        Returns: {
          description: string;
          due_date: string;
          frequency: string;
          group_id: string;
          id: string;
          next_date: string;
          payer_id: string;
          split_input: Json;
          split_method: string;
        }[];
      };
      recurring_today: { Args: { p_user_id: string }; Returns: string };
      remind_to_confirm: { Args: { p_settlement_id: string }; Returns: undefined };
      remind_to_settle: { Args: { p_group_id: string; p_user_id: string }; Returns: undefined };
      remove_member: { Args: { p_group_id: string; p_user_id: string }; Returns: undefined };
      remove_payid: { Args: Record<PropertyKey, never>; Returns: undefined };
      reopen_group: { Args: { p_group_id: string }; Returns: undefined };
      replace_invite: { Args: { p_invite_id: string }; Returns: string };
      require_user: { Args: Record<PropertyKey, never>; Returns: string };
      respond_to_payment: { Args: { p_received: boolean; p_settlement_id: string }; Returns: undefined };
      retire_account: { Args: { p_user_id: string }; Returns: undefined };
      run_recurring: { Args: { p_only?: string }; Returns: number };
      save_split: { Args: { p_group_id: string; p_method: string; p_name: string; p_shares: Json }; Returns: string };
      set_co_owner: { Args: { p_co_owner: boolean; p_group_id: string; p_user_id: string }; Returns: undefined };
      set_default_split: { Args: { p_group_id: string; p_split_id: string }; Returns: undefined };
      set_expense_receipt: { Args: { p_expense_id: string; p_path: string }; Returns: undefined };
      set_group_icon: { Args: { p_group_id: string; p_icon: string }; Returns: undefined };
      set_my_time_zone: { Args: { p_time_zone: string }; Returns: undefined };
      set_payid: { Args: { p_account_name?: string; p_type: string; p_value: string }; Returns: undefined };
      set_recurring_category: { Args: { p_category: string; p_id: string }; Returns: undefined };
      set_recurring_paused: { Args: { p_id: string; p_paused: boolean }; Returns: undefined };
      shares_group_with: { Args: { p_user_id: string }; Returns: boolean };
      simplified_transfers: {
        Args: { p_group_id: string };
        Returns: {
          amount_cents: number;
          from_user_id: string;
          to_user_id: string;
        }[];
      };
      split_name_taken: { Args: { p_except: string; p_group_id: string; p_name: string }; Returns: boolean };
      split_partners: {
        Args: Record<PropertyKey, never>;
        Returns: {
          last_shared_at: string;
          name: string;
          shared_groups: number;
          user_id: string;
        }[];
      };
      stop_recurring: { Args: { p_id: string }; Returns: undefined };
      transfer_ownership: { Args: { p_group_id: string; p_new_owner_id: string }; Returns: undefined };
      turn_off_guest_link: { Args: { p_group_id: string; p_guest_id: string }; Returns: undefined };
      turn_off_invite: { Args: { p_invite_id: string }; Returns: undefined };
      undo_guest_claim: { Args: { p_claim_id: string }; Returns: undefined };
      update_expense: {
        Args: {
          p_amount_cents: number;
          p_category?: string;
          p_description: string;
          p_expense_id: string;
          p_items?: Json;
          p_notes?: string;
          p_occurred_at: string;
          p_original?: Json;
          p_payer_id: string;
          p_split_method: Database['public']['Enums']['split_method'];
          p_splits: Json;
        };
        Returns: undefined;
      };
      update_recurring: {
        Args: {
          p_amount_cents: number;
          p_description: string;
          p_end_date: string;
          p_frequency: string;
          p_heads_up_days: number;
          p_id: string;
          p_items: Json;
          p_next_date?: string;
          p_payer_id: string;
          p_remaining: number;
          p_split_input: Json;
          p_split_method: Database['public']['Enums']['split_method'];
          p_splits: Json;
          p_variable: boolean;
        };
        Returns: undefined;
      };
      update_split: { Args: { p_id: string; p_method: string; p_name: string; p_shares: Json }; Returns: undefined };
      validate_items: { Args: { p_amount_cents: number; p_items: Json; p_splits: Json }; Returns: undefined };
      validate_splits: { Args: { p_amount_cents: number; p_group_id: string; p_splits: Json }; Returns: undefined };
      void_settlement: { Args: { p_settlement_id: string }; Returns: undefined };
    };
    Enums: {
      group_role: 'owner' | 'admin' | 'member';
      settlement_status: 'recorded' | 'voided' | 'pending' | 'declined';
      split_method: 'equal' | 'exact' | 'percentage' | 'shares' | 'items' | 'adjustment';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    keyof (DefaultSchema['Tables'] & DefaultSchema['Views']) | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      group_role: ['owner', 'admin', 'member'],
      settlement_status: ['recorded', 'voided', 'pending', 'declined'],
      split_method: ['equal', 'exact', 'percentage', 'shares', 'items', 'adjustment'],
    },
  },
} as const;
