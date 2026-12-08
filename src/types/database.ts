
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "attendees": {
                  Row: {
                    "code": string,"company": string,"created_at": string,"email": string,"event_id": string,"id": string,"name": string,"order_id": string,"position": number,"price_minor": number,"ticket_type_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code"?: string,"company"?: string,"created_at"?: string,"email": string,"event_id": string,"id"?: string,"name": string,"order_id": string,"position"?: number,"price_minor": number,"ticket_type_id": string
                  }
                  Update: {
                    "code"?: string,"company"?: string,"created_at"?: string,"email"?: string,"event_id"?: string,"id"?: string,"name"?: string,"order_id"?: string,"position"?: number,"price_minor"?: number,"ticket_type_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "attendees_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendees_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendees_ticket_type_id_fkey"
      columns: ["ticket_type_id"]
isOneToOne: false
      referencedRelation: "ticket_types"
      referencedColumns: ["id"]
    }
                  ]
                },"check_ins": {
                  Row: {
                    "attendee_id": string,"checked_in_at": string,"checked_in_by": string | null,"event_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attendee_id": string,"checked_in_at"?: string,"checked_in_by"?: string | null,"event_id": string
                  }
                  Update: {
                    "attendee_id"?: string,"checked_in_at"?: string,"checked_in_by"?: string | null,"event_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "check_ins_attendee_id_fkey"
      columns: ["attendee_id"]
isOneToOne: true
      referencedRelation: "attendees"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "check_ins_checked_in_by_fkey"
      columns: ["checked_in_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "check_ins_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    }
                  ]
                },"events": {
                  Row: {
                    "capacity": number,"category": string | null,"created_at": string,"description": string,"ends_at": string,"format": Database["public"]['Enums']["event_format"],"id": string,"language": string,"name": string,"organization_id": string,"slug": string,"starts_at": string,"status": Database["public"]['Enums']["event_status"],"summary": string,"tags": (string)[],"thumbnail_path": string | null,"timezone": string,"updated_at": string,"venue": string,"visibility": Database["public"]['Enums']["event_visibility"]
                  }
                  ComputedFields: never
                  Insert: {
                    "capacity": number,"category"?: string | null,"created_at"?: string,"description"?: string,"ends_at": string,"format": Database["public"]['Enums']["event_format"],"id"?: string,"language"?: string,"name": string,"organization_id": string,"slug": string,"starts_at": string,"status"?: Database["public"]['Enums']["event_status"],"summary"?: string,"tags"?: (string)[],"thumbnail_path"?: string | null,"timezone"?: string,"updated_at"?: string,"venue"?: string,"visibility"?: Database["public"]['Enums']["event_visibility"]
                  }
                  Update: {
                    "capacity"?: number,"category"?: string | null,"created_at"?: string,"description"?: string,"ends_at"?: string,"format"?: Database["public"]['Enums']["event_format"],"id"?: string,"language"?: string,"name"?: string,"organization_id"?: string,"slug"?: string,"starts_at"?: string,"status"?: Database["public"]['Enums']["event_status"],"summary"?: string,"tags"?: (string)[],"thumbnail_path"?: string | null,"timezone"?: string,"updated_at"?: string,"venue"?: string,"visibility"?: Database["public"]['Enums']["event_visibility"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"invitations": {
                  Row: {
                    "accepted_at": string | null,"created_at": string,"email": string,"expires_at": string,"id": string,"invited_by": string | null,"organization_id": string,"role": Database["public"]['Enums']["org_role"],"token_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"created_at"?: string,"email": string,"expires_at"?: string,"id"?: string,"invited_by"?: string | null,"organization_id": string,"role": Database["public"]['Enums']["org_role"],"token_hash": string
                  }
                  Update: {
                    "accepted_at"?: string | null,"created_at"?: string,"email"?: string,"expires_at"?: string,"id"?: string,"invited_by"?: string | null,"organization_id"?: string,"role"?: Database["public"]['Enums']["org_role"],"token_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitations_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invitations_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"memberships": {
                  Row: {
                    "created_at": string,"organization_id": string,"role": Database["public"]['Enums']["org_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"organization_id": string,"role": Database["public"]['Enums']["org_role"],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"organization_id"?: string,"role"?: Database["public"]['Enums']["org_role"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "memberships_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "memberships_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "buyer_email": string,"buyer_name": string,"cancelled_at": string | null,"client_hash": string | null,"created_at": string,"currency": string,"event_id": string,"id": string,"paid_at": string | null,"paid_by": string | null,"payment": Database["public"]['Enums']["payment_state"],"source": string,"status": Database["public"]['Enums']["order_status"],"token_hash": string | null,"total_minor": number
                  }
                  ComputedFields: never
                  Insert: {
                    "buyer_email": string,"buyer_name": string,"cancelled_at"?: string | null,"client_hash"?: string | null,"created_at"?: string,"currency": string,"event_id": string,"id"?: string,"paid_at"?: string | null,"paid_by"?: string | null,"payment": Database["public"]['Enums']["payment_state"],"source": string,"status"?: Database["public"]['Enums']["order_status"],"token_hash"?: string | null,"total_minor": number
                  }
                  Update: {
                    "buyer_email"?: string,"buyer_name"?: string,"cancelled_at"?: string | null,"client_hash"?: string | null,"created_at"?: string,"currency"?: string,"event_id"?: string,"id"?: string,"paid_at"?: string | null,"paid_by"?: string | null,"payment"?: Database["public"]['Enums']["payment_state"],"source"?: string,"status"?: Database["public"]['Enums']["order_status"],"token_hash"?: string | null,"total_minor"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_paid_by_fkey"
      columns: ["paid_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"organizations": {
                  Row: {
                    "contact_email": string | null,"created_at": string,"currency": string,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "contact_email"?: string | null,"created_at"?: string,"currency"?: string,"id"?: string,"name": string
                  }
                  Update: {
                    "contact_email"?: string | null,"created_at"?: string,"currency"?: string,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"email": string,"full_name": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"full_name"?: string,"id": string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"full_name"?: string,"id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"ticket_types": {
                  Row: {
                    "created_at": string,"currency": string,"event_id": string,"id": string,"name": string,"price_minor": number,"quantity": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"currency"?: string,"event_id": string,"id"?: string,"name": string,"price_minor": number,"quantity": number
                  }
                  Update: {
                    "created_at"?: string,"currency"?: string,"event_id"?: string,"id"?: string,"name"?: string,"price_minor"?: number,"quantity"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "ticket_types_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_invitation":
{ Args: { "token": string }; Returns: string
                           },
"cancel_order":
{ Args: { "target_order": string }; Returns: undefined
                           },
"check_in":
{ Args: { "allow_unpaid"?: boolean,"guest"?: string,"target_event": string,"ticket_code"?: string }; Returns: Json
                           },
"create_event":
{ Args: { "details": Json,"org": string,"publish": boolean,"ticket": Json }; Returns: string
                           },
"create_organization":
{ Args: { "org_name": string }; Returns: string
                           },
"event_guests":
{ Args: { "target_event": string }; Returns: {
              "attendee_id": string,"checked_in_at": string,"company": string,"created_at": string,"currency": string,"due_minor": number,"email": string,"name": string,"order_id": string,"payment": Database["public"]['Enums']["payment_state"],"source": string,"ticket": string
            }[]
                           },
"event_stats":
{ Args: Record<PropertyKey, never>; Returns: {
              "checked_in": number,"collected_minor": number,"due_minor": number,"event_id": string,"registered": number,"tickets": Json
            }[]
                           },
"get_public_event":
{ Args: { "event_slug": string }; Returns: Json
                           },
"get_ticket":
{ Args: { "token": string }; Returns: Json
                           },
"import_attendees":
{ Args: { "rows": Json,"target_event": string }; Returns: number
                           },
"list_public_events":
{ Args: Record<PropertyKey, never>; Returns: {
              "slug": string,"updated_at": string
            }[]
                           },
"register_for_event":
{ Args: { "buyer_email": string,"buyer_name": string,"client_hash": string,"event_slug": string,"items": Json,"token_hash": string }; Returns: Json
                           },
"set_paid":
{ Args: { "paid": boolean,"target_order": string }; Returns: undefined
                           }
          }
          Enums: {
            "event_format": "in-person"|"virtual"|"hybrid","event_status": "draft"|"on-sale"|"live"|"ended","event_visibility": "public"|"unlisted"|"private","order_status": "confirmed"|"cancelled","org_role": "owner"|"manager"|"finance"|"door_staff"|"volunteer","payment_state": "free"|"due"|"paid"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "event_format": ["in-person", "virtual", "hybrid"],"event_status": ["draft", "on-sale", "live", "ended"],"event_visibility": ["public", "unlisted", "private"],"order_status": ["confirmed", "cancelled"],"org_role": ["owner", "manager", "finance", "door_staff", "volunteer"],"payment_state": ["free", "due", "paid"]
          }
        }
} as const
