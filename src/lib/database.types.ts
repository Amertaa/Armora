export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      order_items: {
        Row: {
          id: number;
          line_total: number | null;
          order_id: number;
          product_id: number | null;
          product_name: string;
          quantity: number;
          unit_price: number;
        };
        ComputedFields: never;
        Insert: {
          id?: never;
          line_total?: never;
          order_id: number;
          product_id?: number | null;
          product_name: string;
          quantity: number;
          unit_price: number;
        };
        Update: {
          id?: never;
          line_total?: never;
          order_id?: number;
          product_id?: number | null;
          product_name?: string;
          quantity?: number;
          unit_price?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'order_items_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'order_items_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
        ];
      };
      orders: {
        Row: {
          address: string;
          city: string;
          created_at: string;
          id: number;
          notes: string | null;
          order_number: string;
          payment_method: Database['public']['Enums']['payment_method'];
          phone: string;
          postal_code: string;
          recipient_name: string;
          shipping_fee: number;
          status: Database['public']['Enums']['order_status'];
          subtotal: number;
          total: number | null;
          updated_at: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          address: string;
          city: string;
          created_at?: string;
          id?: never;
          notes?: string | null;
          order_number: string;
          payment_method: Database['public']['Enums']['payment_method'];
          phone: string;
          postal_code: string;
          recipient_name: string;
          shipping_fee?: number;
          status?: Database['public']['Enums']['order_status'];
          subtotal?: number;
          total?: never;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          address?: string;
          city?: string;
          created_at?: string;
          id?: never;
          notes?: string | null;
          order_number?: string;
          payment_method?: Database['public']['Enums']['payment_method'];
          phone?: string;
          postal_code?: string;
          recipient_name?: string;
          shipping_fee?: number;
          status?: Database['public']['Enums']['order_status'];
          subtotal?: number;
          total?: never;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'orders_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      products: {
        Row: {
          created_at: string;
          description_en: string;
          description_id: string;
          format: Database['public']['Enums']['product_format'];
          id: number;
          is_active: boolean;
          name: string;
          price: number;
          scent_id: string | null;
          slug: string;
          sort_order: number;
          stock: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description_en?: string;
          description_id?: string;
          format: Database['public']['Enums']['product_format'];
          id?: never;
          is_active?: boolean;
          name: string;
          price: number;
          scent_id?: string | null;
          slug: string;
          sort_order?: number;
          stock?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description_en?: string;
          description_id?: string;
          format?: Database['public']['Enums']['product_format'];
          id?: never;
          is_active?: boolean;
          name?: string;
          price?: number;
          scent_id?: string | null;
          slug?: string;
          sort_order?: number;
          stock?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'products_scent_id_fkey';
            columns: ['scent_id'];
            isOneToOne: false;
            referencedRelation: 'scents';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          email: string | null;
          full_name: string;
          id: string;
          phone: string | null;
          role: Database['public']['Enums']['app_role'];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email?: string | null;
          full_name?: string;
          id: string;
          phone?: string | null;
          role?: Database['public']['Enums']['app_role'];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          email?: string | null;
          full_name?: string;
          id?: string;
          phone?: string | null;
          role?: Database['public']['Enums']['app_role'];
          updated_at?: string;
        };
        Relationships: [];
      };
      scents: {
        Row: {
          character: string;
          id: string;
          name: string;
          number: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          character: string;
          id: string;
          name: string;
          number: string;
          sort_order?: number;
        };
        Update: {
          character?: string;
          id?: string;
          name?: string;
          number?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      cancel_my_order: {
        Args: { target_order_id: number };
        Returns: {
          address: string;
          city: string;
          created_at: string;
          id: number;
          notes: string | null;
          order_number: string;
          payment_method: Database['public']['Enums']['payment_method'];
          phone: string;
          postal_code: string;
          recipient_name: string;
          shipping_fee: number;
          status: Database['public']['Enums']['order_status'];
          subtotal: number;
          total: number | null;
          updated_at: string;
          user_id: string | null;
        };
        SetofOptions: {
          from: '*';
          to: 'orders';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      create_order: {
        Args: { items: Json; shipping: Json };
        Returns: {
          address: string;
          city: string;
          created_at: string;
          id: number;
          notes: string | null;
          order_number: string;
          payment_method: Database['public']['Enums']['payment_method'];
          phone: string;
          postal_code: string;
          recipient_name: string;
          shipping_fee: number;
          status: Database['public']['Enums']['order_status'];
          subtotal: number;
          total: number | null;
          updated_at: string;
          user_id: string | null;
        };
        SetofOptions: {
          from: '*';
          to: 'orders';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
    };
    Enums: {
      app_role: 'customer' | 'admin';
      order_status:
        | 'pending'
        | 'paid'
        | 'processing'
        | 'shipped'
        | 'completed'
        | 'cancelled';
      payment_method: 'bank_transfer' | 'cod';
      product_format: 'starter_kit' | 'refill' | 'case_only' | 'discovery_set';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  'public'
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] &
        DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] &
        DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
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
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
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
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema['Enums']
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ['customer', 'admin'],
      order_status: [
        'pending',
        'paid',
        'processing',
        'shipped',
        'completed',
        'cancelled',
      ],
      payment_method: ['bank_transfer', 'cod'],
      product_format: ['starter_kit', 'refill', 'case_only', 'discovery_set'],
    },
  },
} as const;
