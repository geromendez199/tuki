// Generado con: npx supabase gen types typescript --schema public (CLI, sin formatear, como exige la CI).
// Fuente: cadena de migraciones de supabase/migrations (igual que la CI). Regenerar tras cada migración.
// No editar a mano: regenerar después de cada migración.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      audit_log: {
        Row: {
          accion: string;
          actor: string | null;
          creado_en: string;
          detalle: NonNullable<Json>;
          id: number;
          registro_id: string;
          tabla: string;
          venue_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          accion: string;
          actor?: string | null;
          creado_en?: string;
          detalle?: NonNullable<Json>;
          id?: never;
          registro_id: string;
          tabla: string;
          venue_id?: string | null;
        };
        Update: {
          accion?: string;
          actor?: string | null;
          creado_en?: string;
          detalle?: NonNullable<Json>;
          id?: never;
          registro_id?: string;
          tabla?: string;
          venue_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "audit_log_venue_id_fkey";
            columns: ["venue_id"];
            isOneToOne: false;
            referencedRelation: "venues";
            referencedColumns: ["id"];
          },
        ];
      };
      booking_extras: {
        Row: {
          booking_id: string;
          cantidad: number;
          creado_en: string;
          extra_id: string;
          id: string;
          nombre_congelado: string;
          precio_congelado_centavos: number;
        };
        ComputedFields: never;
        Insert: {
          booking_id: string;
          cantidad: number;
          creado_en?: string;
          extra_id: string;
          id?: string;
          nombre_congelado: string;
          precio_congelado_centavos: number;
        };
        Update: {
          booking_id?: string;
          cantidad?: number;
          creado_en?: string;
          extra_id?: string;
          id?: string;
          nombre_congelado?: string;
          precio_congelado_centavos?: number;
        };
        Relationships: [
          {
            foreignKeyName: "booking_extras_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "booking_extras_extra_id_fkey";
            columns: ["extra_id"];
            isOneToOne: false;
            referencedRelation: "venue_extras";
            referencedColumns: ["id"];
          },
        ];
      };
      bookings: {
        Row: {
          actualizado_en: string;
          cancelado_en: string | null;
          codigo: string;
          contacto_email: string | null;
          contacto_nombre: string | null;
          contacto_telefono: string | null;
          creado_en: string;
          customer_id: string | null;
          estado: string;
          expires_at: string | null;
          id: string;
          inicia_en: string;
          metodo_pago: string | null;
          monto_sena_centavos: number;
          monto_total_centavos: number;
          motivo_cancelacion: string | null;
          notas: string | null;
          recurring_booking_id: string | null;
          resource_id: string;
          sena_cobrada_en: string | null;
          sena_registrada_por: string | null;
          termina_en: string;
          venue_id: string;
        };
        ComputedFields: never;
        Insert: {
          actualizado_en?: string;
          cancelado_en?: string | null;
          codigo?: string;
          contacto_email?: string | null;
          contacto_nombre?: string | null;
          contacto_telefono?: string | null;
          creado_en?: string;
          customer_id?: string | null;
          estado?: string;
          expires_at?: string | null;
          id?: string;
          inicia_en: string;
          metodo_pago?: string | null;
          monto_sena_centavos?: number;
          monto_total_centavos: number;
          motivo_cancelacion?: string | null;
          notas?: string | null;
          recurring_booking_id?: string | null;
          resource_id: string;
          sena_cobrada_en?: string | null;
          sena_registrada_por?: string | null;
          termina_en: string;
          venue_id: string;
        };
        Update: {
          actualizado_en?: string;
          cancelado_en?: string | null;
          codigo?: string;
          contacto_email?: string | null;
          contacto_nombre?: string | null;
          contacto_telefono?: string | null;
          creado_en?: string;
          customer_id?: string | null;
          estado?: string;
          expires_at?: string | null;
          id?: string;
          inicia_en?: string;
          metodo_pago?: string | null;
          monto_sena_centavos?: number;
          monto_total_centavos?: number;
          motivo_cancelacion?: string | null;
          notas?: string | null;
          recurring_booking_id?: string | null;
          resource_id?: string;
          sena_cobrada_en?: string | null;
          sena_registrada_por?: string | null;
          termina_en?: string;
          venue_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bookings_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_recurring_booking_id_fkey";
            columns: ["recurring_booking_id"];
            isOneToOne: false;
            referencedRelation: "recurring_bookings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_resource_id_venue_id_fkey";
            columns: ["resource_id", "venue_id"];
            isOneToOne: false;
            referencedRelation: "resources";
            referencedColumns: ["id", "venue_id"];
          },
          {
            foreignKeyName: "bookings_sena_registrada_por_fkey";
            columns: ["sena_registrada_por"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_venue_id_fkey";
            columns: ["venue_id"];
            isOneToOne: false;
            referencedRelation: "venues";
            referencedColumns: ["id"];
          },
        ];
      };
      busqueda_interes: {
        Row: {
          actualizado_en: string;
          busqueda_id: string;
          creado_en: string;
          estado: string;
          id: string;
          usuario_id: string;
        };
        ComputedFields: never;
        Insert: {
          actualizado_en?: string;
          busqueda_id: string;
          creado_en?: string;
          estado?: string;
          id?: string;
          usuario_id: string;
        };
        Update: {
          actualizado_en?: string;
          busqueda_id?: string;
          creado_en?: string;
          estado?: string;
          id?: string;
          usuario_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "busqueda_interes_busqueda_id_fkey";
            columns: ["busqueda_id"];
            isOneToOne: false;
            referencedRelation: "busquedas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "busqueda_interes_usuario_id_fkey";
            columns: ["usuario_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      busquedas: {
        Row: {
          actualizado_en: string;
          category_id: string;
          ciudad_id: string | null;
          creado_en: string;
          cupos: number;
          estado: string;
          expira_en: string;
          fecha: string;
          franja: string;
          id: string;
          nivel: string;
          texto: string | null;
          tipo: string;
          usuario_id: string;
          venue_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          actualizado_en?: string;
          category_id: string;
          ciudad_id?: string | null;
          creado_en?: string;
          cupos: number;
          estado?: string;
          expira_en: string;
          fecha: string;
          franja: string;
          id?: string;
          nivel: string;
          texto?: string | null;
          tipo: string;
          usuario_id: string;
          venue_id?: string | null;
        };
        Update: {
          actualizado_en?: string;
          category_id?: string;
          ciudad_id?: string | null;
          creado_en?: string;
          cupos?: number;
          estado?: string;
          expira_en?: string;
          fecha?: string;
          franja?: string;
          id?: string;
          nivel?: string;
          texto?: string | null;
          tipo?: string;
          usuario_id?: string;
          venue_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "busquedas_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "busquedas_ciudad_id_fkey";
            columns: ["ciudad_id"];
            isOneToOne: false;
            referencedRelation: "cities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "busquedas_usuario_id_fkey";
            columns: ["usuario_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "busquedas_venue_id_fkey";
            columns: ["venue_id"];
            isOneToOne: false;
            referencedRelation: "venues";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          activa: boolean;
          creado_en: string;
          descripcion: string;
          icono: string;
          id: string;
          nombre: string;
          orden: number;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          activa?: boolean;
          creado_en?: string;
          descripcion?: string;
          icono?: string;
          id?: string;
          nombre: string;
          orden?: number;
          slug: string;
        };
        Update: {
          activa?: boolean;
          creado_en?: string;
          descripcion?: string;
          icono?: string;
          id?: string;
          nombre?: string;
          orden?: number;
          slug?: string;
        };
        Relationships: [];
      };
      cities: {
        Row: {
          activa: boolean;
          creado_en: string;
          id: string;
          moneda: string;
          nombre: string;
          pais: string;
          provincia: string;
          slug: string;
          zona_horaria: string;
        };
        ComputedFields: never;
        Insert: {
          activa?: boolean;
          creado_en?: string;
          id?: string;
          moneda?: string;
          nombre: string;
          pais?: string;
          provincia?: string;
          slug: string;
          zona_horaria?: string;
        };
        Update: {
          activa?: boolean;
          creado_en?: string;
          id?: string;
          moneda?: string;
          nombre?: string;
          pais?: string;
          provincia?: string;
          slug?: string;
          zona_horaria?: string;
        };
        Relationships: [];
      };
      cliente_local: {
        Row: {
          actualizado_en: string;
          bloqueado: boolean;
          clave: string;
          nota: string;
          venue_id: string;
        };
        ComputedFields: never;
        Insert: {
          actualizado_en?: string;
          bloqueado?: boolean;
          clave: string;
          nota?: string;
          venue_id: string;
        };
        Update: {
          actualizado_en?: string;
          bloqueado?: boolean;
          clave?: string;
          nota?: string;
          venue_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cliente_local_venue_id_fkey";
            columns: ["venue_id"];
            isOneToOne: false;
            referencedRelation: "venues";
            referencedColumns: ["id"];
          },
        ];
      };
      commission_rules: {
        Row: {
          creado_en: string;
          creado_por: string | null;
          id: string;
          plan_id: string;
          porcentaje: number;
          vigente_desde: string;
        };
        ComputedFields: never;
        Insert: {
          creado_en?: string;
          creado_por?: string | null;
          id?: string;
          plan_id: string;
          porcentaje: number;
          vigente_desde?: string;
        };
        Update: {
          creado_en?: string;
          creado_por?: string | null;
          id?: string;
          plan_id?: string;
          porcentaje?: number;
          vigente_desde?: string;
        };
        Relationships: [
          {
            foreignKeyName: "commission_rules_creado_por_fkey";
            columns: ["creado_por"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "commission_rules_plan_id_fkey";
            columns: ["plan_id"];
            isOneToOne: false;
            referencedRelation: "plans";
            referencedColumns: ["id"];
          },
        ];
      };
      notification_outbox: {
        Row: {
          booking_id: string;
          creado_en: string;
          enviar_en: string;
          estado: string;
          id: string;
          intentos: number;
          reclamado_en: string | null;
          tipo: string;
        };
        ComputedFields: never;
        Insert: {
          booking_id: string;
          creado_en?: string;
          enviar_en: string;
          estado?: string;
          id?: string;
          intentos?: number;
          reclamado_en?: string | null;
          tipo: string;
        };
        Update: {
          booking_id?: string;
          creado_en?: string;
          enviar_en?: string;
          estado?: string;
          id?: string;
          intentos?: number;
          reclamado_en?: string | null;
          tipo?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notification_outbox_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
        ];
      };
      operating_hours: {
        Row: {
          abre_min: number;
          cierra_min: number;
          dia_semana: number;
          id: string;
          venue_id: string;
        };
        ComputedFields: never;
        Insert: {
          abre_min: number;
          cierra_min: number;
          dia_semana: number;
          id?: string;
          venue_id: string;
        };
        Update: {
          abre_min?: number;
          cierra_min?: number;
          dia_semana?: number;
          id?: string;
          venue_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "operating_hours_venue_id_fkey";
            columns: ["venue_id"];
            isOneToOne: false;
            referencedRelation: "venues";
            referencedColumns: ["id"];
          },
        ];
      };
      payments: {
        Row: {
          actualizado_en: string;
          booking_id: string;
          creado_en: string;
          estado: string;
          id: string;
          id_externo: string;
          monto_centavos: number;
          payload: NonNullable<Json>;
          proveedor: string;
        };
        ComputedFields: never;
        Insert: {
          actualizado_en?: string;
          booking_id: string;
          creado_en?: string;
          estado: string;
          id?: string;
          id_externo: string;
          monto_centavos: number;
          payload?: NonNullable<Json>;
          proveedor: string;
        };
        Update: {
          actualizado_en?: string;
          booking_id?: string;
          creado_en?: string;
          estado?: string;
          id?: string;
          id_externo?: string;
          monto_centavos?: number;
          payload?: NonNullable<Json>;
          proveedor?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payments_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
        ];
      };
      plans: {
        Row: {
          activo: boolean;
          codigo: string;
          creado_en: string;
          id: string;
          max_recursos: number;
          nombre: string;
          precio_mensual_centavos: number;
        };
        ComputedFields: never;
        Insert: {
          activo?: boolean;
          codigo: string;
          creado_en?: string;
          id?: string;
          max_recursos: number;
          nombre: string;
          precio_mensual_centavos: number;
        };
        Update: {
          activo?: boolean;
          codigo?: string;
          creado_en?: string;
          id?: string;
          max_recursos?: number;
          nombre?: string;
          precio_mensual_centavos?: number;
        };
        Relationships: [];
      };
      plataforma_ajustes: {
        Row: {
          actualizado_en: string;
          id: number;
          moderar_fotos: boolean;
          moderar_logos: boolean;
          moderar_torneos: boolean;
        };
        ComputedFields: never;
        Insert: {
          actualizado_en?: string;
          id?: number;
          moderar_fotos?: boolean;
          moderar_logos?: boolean;
          moderar_torneos?: boolean;
        };
        Update: {
          actualizado_en?: string;
          id?: number;
          moderar_fotos?: boolean;
          moderar_logos?: boolean;
          moderar_torneos?: boolean;
        };
        Relationships: [];
      };
      plataforma_roles: {
        Row: {
          creado_en: string;
          rol: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          creado_en?: string;
          rol: string;
          user_id: string;
        };
        Update: {
          creado_en?: string;
          rol?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "plataforma_roles_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      pos_transactions: {
        Row: {
          booking_id: string | null;
          concepto: string;
          creado_en: string;
          id: string;
          metodo_pago: string;
          monto_centavos: number;
          registrado_por: string | null;
          tipo: string;
          venue_id: string;
        };
        ComputedFields: never;
        Insert: {
          booking_id?: string | null;
          concepto: string;
          creado_en?: string;
          id?: string;
          metodo_pago: string;
          monto_centavos: number;
          registrado_por?: string | null;
          tipo: string;
          venue_id: string;
        };
        Update: {
          booking_id?: string | null;
          concepto?: string;
          creado_en?: string;
          id?: string;
          metodo_pago?: string;
          monto_centavos?: number;
          registrado_por?: string | null;
          tipo?: string;
          venue_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "pos_transactions_booking_id_venue_id_fkey";
            columns: ["booking_id", "venue_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id", "venue_id"];
          },
          {
            foreignKeyName: "pos_transactions_registrado_por_fkey";
            columns: ["registrado_por"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pos_transactions_venue_id_fkey";
            columns: ["venue_id"];
            isOneToOne: false;
            referencedRelation: "venues";
            referencedColumns: ["id"];
          },
        ];
      };
      pricing_rules: {
        Row: {
          activa: boolean;
          creado_en: string;
          desde_min: number;
          dias_semana: number[] | null;
          etiqueta: string;
          hasta_min: number;
          id: string;
          precio_centavos: number;
          prioridad: number;
          resource_id: string | null;
          venue_id: string;
          vigente_desde: string | null;
          vigente_hasta: string | null;
        };
        ComputedFields: never;
        Insert: {
          activa?: boolean;
          creado_en?: string;
          desde_min: number;
          dias_semana?: number[] | null;
          etiqueta: string;
          hasta_min: number;
          id?: string;
          precio_centavos: number;
          prioridad?: number;
          resource_id?: string | null;
          venue_id: string;
          vigente_desde?: string | null;
          vigente_hasta?: string | null;
        };
        Update: {
          activa?: boolean;
          creado_en?: string;
          desde_min?: number;
          dias_semana?: number[] | null;
          etiqueta?: string;
          hasta_min?: number;
          id?: string;
          precio_centavos?: number;
          prioridad?: number;
          resource_id?: string | null;
          venue_id?: string;
          vigente_desde?: string | null;
          vigente_hasta?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "pricing_rules_resource_id_venue_id_fkey";
            columns: ["resource_id", "venue_id"];
            isOneToOne: false;
            referencedRelation: "resources";
            referencedColumns: ["id", "venue_id"];
          },
          {
            foreignKeyName: "pricing_rules_venue_id_fkey";
            columns: ["venue_id"];
            isOneToOne: false;
            referencedRelation: "venues";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          actualizado_en: string;
          apellido: string;
          creado_en: string;
          dni: string | null;
          email_contacto: string | null;
          id: string;
          nombre: string;
          rol: string;
          telefono: string | null;
        };
        ComputedFields: never;
        Insert: {
          actualizado_en?: string;
          apellido?: string;
          creado_en?: string;
          dni?: string | null;
          email_contacto?: string | null;
          id: string;
          nombre?: string;
          rol?: string;
          telefono?: string | null;
        };
        Update: {
          actualizado_en?: string;
          apellido?: string;
          creado_en?: string;
          dni?: string | null;
          email_contacto?: string | null;
          id?: string;
          nombre?: string;
          rol?: string;
          telefono?: string | null;
        };
        Relationships: [];
      };
      recurring_bookings: {
        Row: {
          creado_en: string;
          customer_id: string | null;
          dia_semana: number;
          estado: string;
          fecha_fin: string | null;
          fecha_inicio: string;
          fin_min: number;
          id: string;
          inicio_min: number;
          nombre_cliente: string;
          notas: string | null;
          resource_id: string;
          telefono: string;
          venue_id: string;
        };
        ComputedFields: never;
        Insert: {
          creado_en?: string;
          customer_id?: string | null;
          dia_semana: number;
          estado?: string;
          fecha_fin?: string | null;
          fecha_inicio: string;
          fin_min: number;
          id?: string;
          inicio_min: number;
          nombre_cliente: string;
          notas?: string | null;
          resource_id: string;
          telefono: string;
          venue_id: string;
        };
        Update: {
          creado_en?: string;
          customer_id?: string | null;
          dia_semana?: number;
          estado?: string;
          fecha_fin?: string | null;
          fecha_inicio?: string;
          fin_min?: number;
          id?: string;
          inicio_min?: number;
          nombre_cliente?: string;
          notas?: string | null;
          resource_id?: string;
          telefono?: string;
          venue_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "recurring_bookings_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recurring_bookings_resource_id_venue_id_fkey";
            columns: ["resource_id", "venue_id"];
            isOneToOne: false;
            referencedRelation: "resources";
            referencedColumns: ["id", "venue_id"];
          },
          {
            foreignKeyName: "recurring_bookings_venue_id_fkey";
            columns: ["venue_id"];
            isOneToOne: false;
            referencedRelation: "venues";
            referencedColumns: ["id"];
          },
        ];
      };
      reportes: {
        Row: {
          creado_en: string;
          estado: string;
          id: string;
          motivo: string;
          objeto_id: string;
          tipo: string;
          usuario_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          creado_en?: string;
          estado?: string;
          id?: string;
          motivo: string;
          objeto_id: string;
          tipo: string;
          usuario_id?: string | null;
        };
        Update: {
          creado_en?: string;
          estado?: string;
          id?: string;
          motivo?: string;
          objeto_id?: string;
          tipo?: string;
          usuario_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "reportes_usuario_id_fkey";
            columns: ["usuario_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      resources: {
        Row: {
          activo: boolean;
          actualizado_en: string;
          caracteristicas: NonNullable<Json>;
          category_id: string;
          creado_en: string;
          duracion_minutos: number;
          duraciones_permitidas: number[] | null;
          id: string;
          nombre: string;
          orden: number;
          precio_base_centavos: number;
          superficie: string | null;
          techada: boolean;
          venue_id: string;
        };
        ComputedFields: never;
        Insert: {
          activo?: boolean;
          actualizado_en?: string;
          caracteristicas?: NonNullable<Json>;
          category_id: string;
          creado_en?: string;
          duracion_minutos: number;
          duraciones_permitidas?: number[] | null;
          id?: string;
          nombre: string;
          orden?: number;
          precio_base_centavos: number;
          superficie?: string | null;
          techada?: boolean;
          venue_id: string;
        };
        Update: {
          activo?: boolean;
          actualizado_en?: string;
          caracteristicas?: NonNullable<Json>;
          category_id?: string;
          creado_en?: string;
          duracion_minutos?: number;
          duraciones_permitidas?: number[] | null;
          id?: string;
          nombre?: string;
          orden?: number;
          precio_base_centavos?: number;
          superficie?: string | null;
          techada?: boolean;
          venue_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "resources_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "resources_venue_id_fkey";
            columns: ["venue_id"];
            isOneToOne: false;
            referencedRelation: "venues";
            referencedColumns: ["id"];
          },
        ];
      };
      reviews: {
        Row: {
          booking_id: string;
          comentario: string | null;
          creado_en: string;
          customer_id: string;
          id: string;
          oculta: boolean;
          oculta_en: string | null;
          oculta_por: string | null;
          puntaje: number;
          restaurada_en: string | null;
          venue_id: string;
        };
        ComputedFields: never;
        Insert: {
          booking_id: string;
          comentario?: string | null;
          creado_en?: string;
          customer_id: string;
          id?: string;
          oculta?: boolean;
          oculta_en?: string | null;
          oculta_por?: string | null;
          puntaje: number;
          restaurada_en?: string | null;
          venue_id: string;
        };
        Update: {
          booking_id?: string;
          comentario?: string | null;
          creado_en?: string;
          customer_id?: string;
          id?: string;
          oculta?: boolean;
          oculta_en?: string | null;
          oculta_por?: string | null;
          puntaje?: number;
          restaurada_en?: string | null;
          venue_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reviews_booking_id_venue_id_fkey";
            columns: ["booking_id", "venue_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id", "venue_id"];
          },
          {
            foreignKeyName: "reviews_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_venue_id_fkey";
            columns: ["venue_id"];
            isOneToOne: false;
            referencedRelation: "venues";
            referencedColumns: ["id"];
          },
        ];
      };
      torneo_inscripciones: {
        Row: {
          contacto_whatsapp: string;
          creado_en: string;
          equipo_nombre: string;
          estado: string;
          id: string;
          torneo_id: string;
          usuario_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          contacto_whatsapp: string;
          creado_en?: string;
          equipo_nombre: string;
          estado?: string;
          id?: string;
          torneo_id: string;
          usuario_id?: string | null;
        };
        Update: {
          contacto_whatsapp?: string;
          creado_en?: string;
          equipo_nombre?: string;
          estado?: string;
          id?: string;
          torneo_id?: string;
          usuario_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "torneo_inscripciones_torneo_id_fkey";
            columns: ["torneo_id"];
            isOneToOne: false;
            referencedRelation: "torneos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "torneo_inscripciones_usuario_id_fkey";
            columns: ["usuario_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      torneos: {
        Row: {
          actualizado_en: string;
          bases: string;
          category_id: string;
          cierre_inscripcion: string;
          creado_en: string;
          cupos: number;
          estado: string;
          fin: string;
          id: string;
          inicio: string;
          nivel: string;
          nombre: string;
          precio_inscripcion_centavos: number | null;
          venue_id: string;
        };
        ComputedFields: never;
        Insert: {
          actualizado_en?: string;
          bases?: string;
          category_id: string;
          cierre_inscripcion: string;
          creado_en?: string;
          cupos: number;
          estado?: string;
          fin: string;
          id?: string;
          inicio: string;
          nivel: string;
          nombre: string;
          precio_inscripcion_centavos?: number | null;
          venue_id: string;
        };
        Update: {
          actualizado_en?: string;
          bases?: string;
          category_id?: string;
          cierre_inscripcion?: string;
          creado_en?: string;
          cupos?: number;
          estado?: string;
          fin?: string;
          id?: string;
          inicio?: string;
          nivel?: string;
          nombre?: string;
          precio_inscripcion_centavos?: number | null;
          venue_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "torneos_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "torneos_venue_id_fkey";
            columns: ["venue_id"];
            isOneToOne: false;
            referencedRelation: "venues";
            referencedColumns: ["id"];
          },
        ];
      };
      turno_enlaces: {
        Row: {
          booking_id: string;
          creado_en: string;
          expira_en: string;
          id: string;
          revocado_en: string | null;
          token_hash: string;
        };
        ComputedFields: never;
        Insert: {
          booking_id: string;
          creado_en?: string;
          expira_en: string;
          id?: string;
          revocado_en?: string | null;
          token_hash: string;
        };
        Update: {
          booking_id?: string;
          creado_en?: string;
          expira_en?: string;
          id?: string;
          revocado_en?: string | null;
          token_hash?: string;
        };
        Relationships: [
          {
            foreignKeyName: "turno_enlaces_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: true;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
        ];
      };
      venue_blocks: {
        Row: {
          creado_en: string;
          creado_por: string | null;
          detalle: string;
          id: string;
          inicia_en: string;
          motivo: string;
          resource_id: string | null;
          termina_en: string;
          venue_id: string;
        };
        ComputedFields: never;
        Insert: {
          creado_en?: string;
          creado_por?: string | null;
          detalle?: string;
          id?: string;
          inicia_en: string;
          motivo: string;
          resource_id?: string | null;
          termina_en: string;
          venue_id: string;
        };
        Update: {
          creado_en?: string;
          creado_por?: string | null;
          detalle?: string;
          id?: string;
          inicia_en?: string;
          motivo?: string;
          resource_id?: string | null;
          termina_en?: string;
          venue_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "venue_blocks_creado_por_fkey";
            columns: ["creado_por"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "venue_blocks_resource_id_venue_id_fkey";
            columns: ["resource_id", "venue_id"];
            isOneToOne: false;
            referencedRelation: "resources";
            referencedColumns: ["id", "venue_id"];
          },
          {
            foreignKeyName: "venue_blocks_venue_id_fkey";
            columns: ["venue_id"];
            isOneToOne: false;
            referencedRelation: "venues";
            referencedColumns: ["id"];
          },
        ];
      };
      venue_extras: {
        Row: {
          activo: boolean;
          actualizado_en: string;
          creado_en: string;
          id: string;
          nombre: string;
          precio_centavos: number;
          venue_id: string;
        };
        ComputedFields: never;
        Insert: {
          activo?: boolean;
          actualizado_en?: string;
          creado_en?: string;
          id?: string;
          nombre: string;
          precio_centavos: number;
          venue_id: string;
        };
        Update: {
          activo?: boolean;
          actualizado_en?: string;
          creado_en?: string;
          id?: string;
          nombre?: string;
          precio_centavos?: number;
          venue_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "venue_extras_venue_id_fkey";
            columns: ["venue_id"];
            isOneToOne: false;
            referencedRelation: "venues";
            referencedColumns: ["id"];
          },
        ];
      };
      venue_fotos: {
        Row: {
          creado_en: string;
          estado: string;
          id: string;
          orden: number;
          path: string;
          venue_id: string;
        };
        ComputedFields: never;
        Insert: {
          creado_en?: string;
          estado?: string;
          id?: string;
          orden?: number;
          path: string;
          venue_id: string;
        };
        Update: {
          creado_en?: string;
          estado?: string;
          id?: string;
          orden?: number;
          path?: string;
          venue_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "venue_fotos_venue_id_fkey";
            columns: ["venue_id"];
            isOneToOne: false;
            referencedRelation: "venues";
            referencedColumns: ["id"];
          },
        ];
      };
      venue_members: {
        Row: {
          creado_en: string;
          rol: string;
          user_id: string;
          venue_id: string;
        };
        ComputedFields: never;
        Insert: {
          creado_en?: string;
          rol: string;
          user_id: string;
          venue_id: string;
        };
        Update: {
          creado_en?: string;
          rol?: string;
          user_id?: string;
          venue_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "venue_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "venue_members_venue_id_fkey";
            columns: ["venue_id"];
            isOneToOne: false;
            referencedRelation: "venues";
            referencedColumns: ["id"];
          },
        ];
      };
      venue_payment_accounts: {
        Row: {
          actualizado_en: string;
          cuenta_referencia: string | null;
          proveedor: string;
          venue_id: string;
        };
        ComputedFields: never;
        Insert: {
          actualizado_en?: string;
          cuenta_referencia?: string | null;
          proveedor: string;
          venue_id: string;
        };
        Update: {
          actualizado_en?: string;
          cuenta_referencia?: string | null;
          proveedor?: string;
          venue_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "venue_payment_accounts_venue_id_fkey";
            columns: ["venue_id"];
            isOneToOne: true;
            referencedRelation: "venues";
            referencedColumns: ["id"];
          },
        ];
      };
      venue_subscriptions: {
        Row: {
          creado_en: string;
          estado: string;
          fin_en: string | null;
          id: string;
          inicia_en: string;
          plan_id: string;
          venue_id: string;
        };
        ComputedFields: never;
        Insert: {
          creado_en?: string;
          estado?: string;
          fin_en?: string | null;
          id?: string;
          inicia_en?: string;
          plan_id: string;
          venue_id: string;
        };
        Update: {
          creado_en?: string;
          estado?: string;
          fin_en?: string | null;
          id?: string;
          inicia_en?: string;
          plan_id?: string;
          venue_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "venue_subscriptions_plan_id_fkey";
            columns: ["plan_id"];
            isOneToOne: false;
            referencedRelation: "plans";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "venue_subscriptions_venue_id_fkey";
            columns: ["venue_id"];
            isOneToOne: false;
            referencedRelation: "venues";
            referencedColumns: ["id"];
          },
        ];
      };
      venues: {
        Row: {
          actualizado_en: string;
          amenities: NonNullable<Json>;
          barrio: string | null;
          cancelacion_horas: number;
          ciudad_id: string;
          creado_en: string;
          descripcion: string;
          direccion: string;
          estado: string;
          fotos: string[];
          id: string;
          latitud: number | null;
          logo_estado: string;
          logo_path: string | null;
          longitud: number | null;
          medios_cobro: string[];
          nombre: string;
          pausado_whatsapp: boolean;
          politica_cancelacion: string;
          referencia_acceso: string | null;
          sena_porcentaje: number;
          slug: string;
          whatsapp: string | null;
          zona_horaria: string;
        };
        ComputedFields: never;
        Insert: {
          actualizado_en?: string;
          amenities?: NonNullable<Json>;
          barrio?: string | null;
          cancelacion_horas?: number;
          ciudad_id: string;
          creado_en?: string;
          descripcion?: string;
          direccion: string;
          estado?: string;
          fotos?: string[];
          id?: string;
          latitud?: number | null;
          logo_estado?: string;
          logo_path?: string | null;
          longitud?: number | null;
          medios_cobro?: string[];
          nombre: string;
          pausado_whatsapp?: boolean;
          politica_cancelacion?: string;
          referencia_acceso?: string | null;
          sena_porcentaje?: number;
          slug: string;
          whatsapp?: string | null;
          zona_horaria?: string;
        };
        Update: {
          actualizado_en?: string;
          amenities?: NonNullable<Json>;
          barrio?: string | null;
          cancelacion_horas?: number;
          ciudad_id?: string;
          creado_en?: string;
          descripcion?: string;
          direccion?: string;
          estado?: string;
          fotos?: string[];
          id?: string;
          latitud?: number | null;
          logo_estado?: string;
          logo_path?: string | null;
          longitud?: number | null;
          medios_cobro?: string[];
          nombre?: string;
          pausado_whatsapp?: boolean;
          politica_cancelacion?: string;
          referencia_acceso?: string | null;
          sena_porcentaje?: number;
          slug?: string;
          whatsapp?: string | null;
          zona_horaria?: string;
        };
        Relationships: [
          {
            foreignKeyName: "venues_ciudad_id_fkey";
            columns: ["ciudad_id"];
            isOneToOne: false;
            referencedRelation: "cities";
            referencedColumns: ["id"];
          },
        ];
      };
      webhook_events: {
        Row: {
          id: string;
          id_evento: string;
          procesado_en: string | null;
          proveedor: string;
          recibido_en: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          id_evento: string;
          procesado_en?: string | null;
          proveedor: string;
          recibido_en?: string;
        };
        Update: {
          id?: string;
          id_evento?: string;
          procesado_en?: string | null;
          proveedor?: string;
          recibido_en?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      actualizar_local: {
        Args: {
          p_amenities: Json;
          p_cancelacion_horas: number;
          p_descripcion: string;
          p_fotos: string[];
          p_politica_cancelacion: string;
          p_sena_porcentaje: number;
          p_venue_id: string;
        };
        Returns: {
          actualizado_en: string;
          amenities: NonNullable<Json>;
          barrio: string | null;
          cancelacion_horas: number;
          ciudad_id: string;
          creado_en: string;
          descripcion: string;
          direccion: string;
          estado: string;
          fotos: string[];
          id: string;
          latitud: number | null;
          logo_estado: string;
          logo_path: string | null;
          longitud: number | null;
          medios_cobro: string[];
          nombre: string;
          pausado_whatsapp: boolean;
          politica_cancelacion: string;
          referencia_acceso: string | null;
          sena_porcentaje: number;
          slug: string;
          whatsapp: string | null;
          zona_horaria: string;
        };
        SetofOptions: {
          from: "*";
          to: "venues";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      actualizar_turno_fijo: {
        Args: {
          p_nombre: string;
          p_notas: string;
          p_recurrente_id: string;
          p_telefono: string;
        };
        Returns: Json;
      };
      admin_buscar_persona_por_email: {
        Args: { p_email: string };
        Returns: {
          apellido: string;
          creado_en: string;
          dni: string;
          es_admin_general: boolean;
          id: string;
          nombre: string;
        }[];
      };
      admin_cambiar_estado_local: {
        Args: { p_estado: string; p_motivo?: string; p_venue_id: string };
        Returns: {
          actualizado_en: string;
          amenities: NonNullable<Json>;
          barrio: string | null;
          cancelacion_horas: number;
          ciudad_id: string;
          creado_en: string;
          descripcion: string;
          direccion: string;
          estado: string;
          fotos: string[];
          id: string;
          latitud: number | null;
          logo_estado: string;
          logo_path: string | null;
          longitud: number | null;
          medios_cobro: string[];
          nombre: string;
          pausado_whatsapp: boolean;
          politica_cancelacion: string;
          referencia_acceso: string | null;
          sena_porcentaje: number;
          slug: string;
          whatsapp: string | null;
          zona_horaria: string;
        };
        SetofOptions: {
          from: "*";
          to: "venues";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      admin_editar_local: {
        Args: {
          p_ciudad_id: string;
          p_nombre: string;
          p_sena_porcentaje: number;
          p_slug: string;
          p_venue_id: string;
        };
        Returns: {
          actualizado_en: string;
          amenities: NonNullable<Json>;
          barrio: string | null;
          cancelacion_horas: number;
          ciudad_id: string;
          creado_en: string;
          descripcion: string;
          direccion: string;
          estado: string;
          fotos: string[];
          id: string;
          latitud: number | null;
          logo_estado: string;
          logo_path: string | null;
          longitud: number | null;
          medios_cobro: string[];
          nombre: string;
          pausado_whatsapp: boolean;
          politica_cancelacion: string;
          referencia_acceso: string | null;
          sena_porcentaje: number;
          slug: string;
          whatsapp: string | null;
          zona_horaria: string;
        };
        SetofOptions: {
          from: "*";
          to: "venues";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      admin_guardar_ciudad: {
        Args: {
          p_activa: boolean;
          p_id: string;
          p_moneda: string;
          p_nombre: string;
          p_pais: string;
          p_provincia: string;
          p_slug: string;
          p_zona_horaria: string;
        };
        Returns: {
          activa: boolean;
          creado_en: string;
          id: string;
          moneda: string;
          nombre: string;
          pais: string;
          provincia: string;
          slug: string;
          zona_horaria: string;
        };
        SetofOptions: {
          from: "*";
          to: "cities";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      admin_listar_ciudades: {
        Args: Record<PropertyKey, never>;
        Returns: {
          activa: boolean;
          id: string;
          locales: number;
          moneda: string;
          nombre: string;
          pais: string;
          provincia: string;
          slug: string;
          zona_horaria: string;
        }[];
      };
      admin_listar_locales: {
        Args: { p_busqueda?: string; p_ciudad_id?: string; p_estado?: string };
        Returns: {
          canchas: number;
          ciudad: string;
          ciudad_id: string;
          creado_en: string;
          estado: string;
          id: string;
          nombre: string;
          pais: string;
          slug: string;
          titulares: number;
        }[];
      };
      admin_listar_personas: {
        Args: { p_busqueda?: string; p_limite?: number };
        Returns: {
          apellido: string;
          creado_en: string;
          dni: string;
          email_contacto: string;
          id: string;
          nombre: string;
          rol: string;
          telefono: string;
        }[];
      };
      admin_locales_de_persona: {
        Args: { p_user_id: string };
        Returns: {
          estado: string;
          nombre: string;
          rol: string;
          slug: string;
          venue_id: string;
        }[];
      };
      admin_reasignar_titular: {
        Args: { p_user_id: string; p_venue_id: string };
        Returns: undefined;
      };
      admin_registrar_clave_temporal: {
        Args: { p_user_id: string };
        Returns: undefined;
      };
      admin_resumen_plataforma: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      admin_soy_admin_general: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      agregar_extra_reserva: {
        Args: { p_booking_id: string; p_cantidad: number; p_extra_id: string };
        Returns: {
          booking_id: string;
          cantidad: number;
          creado_en: string;
          extra_id: string;
          id: string;
          nombre_congelado: string;
          precio_congelado_centavos: number;
        };
        SetofOptions: {
          from: "*";
          to: "booking_extras";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      agregar_miembro_local: {
        Args: { p_dni: string; p_rol: string; p_venue_id: string };
        Returns: undefined;
      };
      caja_movimientos: {
        Args: { p_desde: string; p_hasta: string; p_venue_id: string };
        Returns: {
          booking_id: string;
          concepto: string;
          contacto_nombre: string;
          creado_en: string;
          id: string;
          metodo_pago: string;
          monto_centavos: number;
          tipo: string;
          turno_cancelado: boolean;
        }[];
      };
      calificar_reserva: {
        Args: { p_booking_id: string; p_comentario?: string; p_puntaje: number };
        Returns: {
          booking_id: string;
          comentario: string | null;
          creado_en: string;
          customer_id: string;
          id: string;
          oculta: boolean;
          oculta_en: string | null;
          oculta_por: string | null;
          puntaje: number;
          restaurada_en: string | null;
          venue_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "reviews";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      cambiar_estado_busqueda: {
        Args: { p_busqueda_id: string; p_estado: string };
        Returns: {
          actualizado_en: string;
          category_id: string;
          ciudad_id: string | null;
          creado_en: string;
          cupos: number;
          estado: string;
          expira_en: string;
          fecha: string;
          franja: string;
          id: string;
          nivel: string;
          texto: string | null;
          tipo: string;
          usuario_id: string;
          venue_id: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "busquedas";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      cambiar_estado_local:
        | {
            Args: { p_activo: boolean; p_venue_id: string };
            Returns: {
              actualizado_en: string;
              amenities: NonNullable<Json>;
              barrio: string | null;
              cancelacion_horas: number;
              ciudad_id: string;
              creado_en: string;
              descripcion: string;
              direccion: string;
              estado: string;
              fotos: string[];
              id: string;
              latitud: number | null;
              logo_estado: string;
              logo_path: string | null;
              longitud: number | null;
              medios_cobro: string[];
              nombre: string;
              pausado_whatsapp: boolean;
              politica_cancelacion: string;
              referencia_acceso: string | null;
              sena_porcentaje: number;
              slug: string;
              whatsapp: string | null;
              zona_horaria: string;
            };
            SetofOptions: {
              from: "*";
              to: "venues";
              isOneToOne: true;
              isSetofReturn: false;
            };
          }
        | {
            Args: { p_estado: string; p_venue_id: string };
            Returns: {
              actualizado_en: string;
              amenities: NonNullable<Json>;
              barrio: string | null;
              cancelacion_horas: number;
              ciudad_id: string;
              creado_en: string;
              descripcion: string;
              direccion: string;
              estado: string;
              fotos: string[];
              id: string;
              latitud: number | null;
              logo_estado: string;
              logo_path: string | null;
              longitud: number | null;
              medios_cobro: string[];
              nombre: string;
              pausado_whatsapp: boolean;
              politica_cancelacion: string;
              referencia_acceso: string | null;
              sena_porcentaje: number;
              slug: string;
              whatsapp: string | null;
              zona_horaria: string;
            };
            SetofOptions: {
              from: "*";
              to: "venues";
              isOneToOne: true;
              isSetofReturn: false;
            };
          };
      cambiar_estado_reserva: {
        Args: { p_booking_id: string; p_estado: string; p_motivo?: string };
        Returns: {
          actualizado_en: string;
          cancelado_en: string | null;
          codigo: string;
          contacto_email: string | null;
          contacto_nombre: string | null;
          contacto_telefono: string | null;
          creado_en: string;
          customer_id: string | null;
          estado: string;
          expires_at: string | null;
          id: string;
          inicia_en: string;
          metodo_pago: string | null;
          monto_sena_centavos: number;
          monto_total_centavos: number;
          motivo_cancelacion: string | null;
          notas: string | null;
          recurring_booking_id: string | null;
          resource_id: string;
          sena_cobrada_en: string | null;
          sena_registrada_por: string | null;
          termina_en: string;
          venue_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "bookings";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      cambiar_estado_torneo: {
        Args: { p_estado: string; p_torneo_id: string };
        Returns: {
          actualizado_en: string;
          bases: string;
          category_id: string;
          cierre_inscripcion: string;
          creado_en: string;
          cupos: number;
          estado: string;
          fin: string;
          id: string;
          inicio: string;
          nivel: string;
          nombre: string;
          precio_inscripcion_centavos: number | null;
          venue_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "torneos";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      cambiar_rol_miembro: {
        Args: { p_rol: string; p_user_id: string; p_venue_id: string };
        Returns: undefined;
      };
      cambiar_suscripcion: {
        Args: { p_plan_codigo: string; p_venue_id: string };
        Returns: {
          creado_en: string;
          estado: string;
          fin_en: string | null;
          id: string;
          inicia_en: string;
          plan_id: string;
          venue_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "venue_subscriptions";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      cancelar_inscripcion: {
        Args: { p_inscripcion_id: string };
        Returns: {
          contacto_whatsapp: string;
          creado_en: string;
          equipo_nombre: string;
          estado: string;
          id: string;
          torneo_id: string;
          usuario_id: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "torneo_inscripciones";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      cancelar_reserva: {
        Args: { p_booking_id?: string; p_codigo?: string; p_motivo?: string };
        Returns: {
          actualizado_en: string;
          cancelado_en: string | null;
          codigo: string;
          contacto_email: string | null;
          contacto_nombre: string | null;
          contacto_telefono: string | null;
          creado_en: string;
          customer_id: string | null;
          estado: string;
          expires_at: string | null;
          id: string;
          inicia_en: string;
          metodo_pago: string | null;
          monto_sena_centavos: number;
          monto_total_centavos: number;
          motivo_cancelacion: string | null;
          notas: string | null;
          recurring_booking_id: string | null;
          resource_id: string;
          sena_cobrada_en: string | null;
          sena_registrada_por: string | null;
          termina_en: string;
          venue_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "bookings";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      cancelar_reserva_recurrente: {
        Args: { p_recurrente_id: string };
        Returns: Json;
      };
      configurar_moderacion: {
        Args: { p_fotos: boolean; p_logos: boolean; p_torneos: boolean };
        Returns: {
          actualizado_en: string;
          id: number;
          moderar_fotos: boolean;
          moderar_logos: boolean;
          moderar_torneos: boolean;
        };
        SetofOptions: {
          from: "*";
          to: "plataforma_ajustes";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      confirmar_hold: {
        Args: { p_booking_id: string };
        Returns: {
          actualizado_en: string;
          cancelado_en: string | null;
          codigo: string;
          contacto_email: string | null;
          contacto_nombre: string | null;
          contacto_telefono: string | null;
          creado_en: string;
          customer_id: string | null;
          estado: string;
          expires_at: string | null;
          id: string;
          inicia_en: string;
          metodo_pago: string | null;
          monto_sena_centavos: number;
          monto_total_centavos: number;
          motivo_cancelacion: string | null;
          notas: string | null;
          recurring_booking_id: string | null;
          resource_id: string;
          sena_cobrada_en: string | null;
          sena_registrada_por: string | null;
          termina_en: string;
          venue_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "bookings";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      consultar_reserva: { Args: { p_codigo: string }; Returns: Json };
      contacto_interes: { Args: { p_interes_id: string }; Returns: string };
      convertir_reserva_en_turno_fijo: {
        Args: { p_booking_id: string; p_semanas?: number };
        Returns: Json;
      };
      crear_bloqueo: {
        Args: {
          p_detalle: string;
          p_inicia_en: string;
          p_motivo: string;
          p_resource_id: string;
          p_termina_en: string;
          p_venue_id: string;
        };
        Returns: Json;
      };
      crear_busqueda: {
        Args: {
          p_category_id: string;
          p_ciudad_id?: string;
          p_cupos: number;
          p_fecha: string;
          p_franja: string;
          p_nivel: string;
          p_texto?: string;
          p_tipo: string;
          p_venue_id?: string;
        };
        Returns: {
          actualizado_en: string;
          category_id: string;
          ciudad_id: string | null;
          creado_en: string;
          cupos: number;
          estado: string;
          expira_en: string;
          fecha: string;
          franja: string;
          id: string;
          nivel: string;
          texto: string | null;
          tipo: string;
          usuario_id: string;
          venue_id: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "busquedas";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      crear_enlace_turno: {
        Args: { p_booking_id: string };
        Returns: {
          expira_en: string;
          token: string;
        }[];
      };
      crear_hold: {
        Args: {
          p_duracion_minutos?: number;
          p_email?: string;
          p_inicia_en: string;
          p_nombre?: string;
          p_notas?: string;
          p_resource_id: string;
          p_telefono?: string;
        };
        Returns: {
          actualizado_en: string;
          cancelado_en: string | null;
          codigo: string;
          contacto_email: string | null;
          contacto_nombre: string | null;
          contacto_telefono: string | null;
          creado_en: string;
          customer_id: string | null;
          estado: string;
          expires_at: string | null;
          id: string;
          inicia_en: string;
          metodo_pago: string | null;
          monto_sena_centavos: number;
          monto_total_centavos: number;
          motivo_cancelacion: string | null;
          notas: string | null;
          recurring_booking_id: string | null;
          resource_id: string;
          sena_cobrada_en: string | null;
          sena_registrada_por: string | null;
          termina_en: string;
          venue_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "bookings";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      crear_local: {
        Args: {
          p_ciudad?: string;
          p_direccion: string;
          p_latitud?: number;
          p_longitud?: number;
          p_nombre: string;
          p_provincia?: string;
          p_slug: string;
          p_whatsapp?: string;
        };
        Returns: {
          actualizado_en: string;
          amenities: NonNullable<Json>;
          barrio: string | null;
          cancelacion_horas: number;
          ciudad_id: string;
          creado_en: string;
          descripcion: string;
          direccion: string;
          estado: string;
          fotos: string[];
          id: string;
          latitud: number | null;
          logo_estado: string;
          logo_path: string | null;
          longitud: number | null;
          medios_cobro: string[];
          nombre: string;
          pausado_whatsapp: boolean;
          politica_cancelacion: string;
          referencia_acceso: string | null;
          sena_porcentaje: number;
          slug: string;
          whatsapp: string | null;
          zona_horaria: string;
        };
        SetofOptions: {
          from: "*";
          to: "venues";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      crear_reserva: {
        Args: {
          p_duracion_minutos?: number;
          p_email?: string;
          p_inicia_en: string;
          p_nombre?: string;
          p_notas?: string;
          p_resource_id: string;
          p_telefono?: string;
        };
        Returns: {
          actualizado_en: string;
          cancelado_en: string | null;
          codigo: string;
          contacto_email: string | null;
          contacto_nombre: string | null;
          contacto_telefono: string | null;
          creado_en: string;
          customer_id: string | null;
          estado: string;
          expires_at: string | null;
          id: string;
          inicia_en: string;
          metodo_pago: string | null;
          monto_sena_centavos: number;
          monto_total_centavos: number;
          motivo_cancelacion: string | null;
          notas: string | null;
          recurring_booking_id: string | null;
          resource_id: string;
          sena_cobrada_en: string | null;
          sena_registrada_por: string | null;
          termina_en: string;
          venue_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "bookings";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      crear_reserva_recurrente: {
        Args: {
          p_dia_semana: number;
          p_fecha_inicio?: string;
          p_inicio_min: number;
          p_nombre: string;
          p_resource_id: string;
          p_semanas?: number;
          p_telefono: string;
        };
        Returns: Json;
      };
      crm_clientes_local: {
        Args: { p_umbral_no_show?: number; p_venue_id: string };
        Returns: {
          alerta: boolean;
          bloqueado: boolean;
          clave: string;
          dni: string;
          no_shows: number;
          nombre: string;
          nota: string;
          reservas: number;
          telefono: string;
          ultima_reserva: string;
        }[];
      };
      disponibilidad: {
        Args: {
          p_duracion_minutos?: number;
          p_fecha: string;
          p_resource_id: string;
        };
        Returns: {
          disponible: boolean;
          precio_centavos: number;
          turno_inicia_en: string;
          turno_termina_en: string;
        }[];
      };
      editar_reserva_panel: {
        Args: { p_codigo: string; p_notas?: string; p_total_centavos?: number };
        Returns: {
          actualizado_en: string;
          cancelado_en: string | null;
          codigo: string;
          contacto_email: string | null;
          contacto_nombre: string | null;
          contacto_telefono: string | null;
          creado_en: string;
          customer_id: string | null;
          estado: string;
          expires_at: string | null;
          id: string;
          inicia_en: string;
          metodo_pago: string | null;
          monto_sena_centavos: number;
          monto_total_centavos: number;
          motivo_cancelacion: string | null;
          notas: string | null;
          recurring_booking_id: string | null;
          resource_id: string;
          sena_cobrada_en: string | null;
          sena_registrada_por: string | null;
          termina_en: string;
          venue_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "bookings";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      enlace_turno_publico: {
        Args: { p_token: string };
        Returns: {
          cancha: string;
          complejo: string;
          deporte: string;
          estado_publico: string;
          inicia_en: string;
          termina_en: string;
          zona_horaria: string;
        }[];
      };
      expirar_reservas_pendientes: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      extender_turno_fijo: {
        Args: { p_recurrente_id: string; p_semanas?: number };
        Returns: Json;
      };
      guardar_categoria: {
        Args: {
          p_activa?: boolean;
          p_descripcion?: string;
          p_icono?: string;
          p_id: string;
          p_nombre: string;
          p_orden?: number;
          p_slug: string;
        };
        Returns: {
          activa: boolean;
          creado_en: string;
          descripcion: string;
          icono: string;
          id: string;
          nombre: string;
          orden: number;
          slug: string;
        };
        SetofOptions: {
          from: "*";
          to: "categories";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      guardar_cliente_local: {
        Args: {
          p_bloqueado: boolean;
          p_clave: string;
          p_nota: string;
          p_venue_id: string;
        };
        Returns: {
          actualizado_en: string;
          bloqueado: boolean;
          clave: string;
          nota: string;
          venue_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "cliente_local";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      guardar_comision: {
        Args: { p_plan_codigo: string; p_porcentaje: number };
        Returns: {
          creado_en: string;
          creado_por: string | null;
          id: string;
          plan_id: string;
          porcentaje: number;
          vigente_desde: string;
        };
        SetofOptions: {
          from: "*";
          to: "commission_rules";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      guardar_cuenta_cobro: {
        Args: {
          p_cuenta_referencia?: string;
          p_proveedor: string;
          p_venue_id: string;
        };
        Returns: {
          actualizado_en: string;
          cuenta_referencia: string | null;
          proveedor: string;
          venue_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "venue_payment_accounts";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      guardar_duraciones_cancha: {
        Args: { p_duraciones: number[]; p_resource_id: string };
        Returns: undefined;
      };
      guardar_extra: {
        Args: {
          p_activo?: boolean;
          p_id: string;
          p_nombre: string;
          p_precio_centavos: number;
          p_venue_id: string;
        };
        Returns: {
          activo: boolean;
          actualizado_en: string;
          creado_en: string;
          id: string;
          nombre: string;
          precio_centavos: number;
          venue_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "venue_extras";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      guardar_ficha_local: {
        Args: {
          p_amenities: Json;
          p_barrio: string;
          p_descripcion: string;
          p_direccion: string;
          p_latitud: number;
          p_longitud: number;
          p_pausado_whatsapp: boolean;
          p_referencia: string;
          p_venue_id: string;
          p_whatsapp: string;
        };
        Returns: {
          actualizado_en: string;
          amenities: NonNullable<Json>;
          barrio: string | null;
          cancelacion_horas: number;
          ciudad_id: string;
          creado_en: string;
          descripcion: string;
          direccion: string;
          estado: string;
          fotos: string[];
          id: string;
          latitud: number | null;
          logo_estado: string;
          logo_path: string | null;
          longitud: number | null;
          medios_cobro: string[];
          nombre: string;
          pausado_whatsapp: boolean;
          politica_cancelacion: string;
          referencia_acceso: string | null;
          sena_porcentaje: number;
          slug: string;
          whatsapp: string | null;
          zona_horaria: string;
        };
        SetofOptions: {
          from: "*";
          to: "venues";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      guardar_horarios_local: {
        Args: { p_horarios: Json; p_venue_id: string };
        Returns: {
          abre_min: number;
          cierra_min: number;
          dia_semana: number;
          id: string;
          venue_id: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "operating_hours";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      guardar_perfil: {
        Args: {
          p_apellido: string;
          p_dni: string;
          p_email_contacto?: string;
          p_nombre: string;
          p_telefono: string;
        };
        Returns: {
          actualizado_en: string;
          apellido: string;
          creado_en: string;
          dni: string | null;
          email_contacto: string | null;
          id: string;
          nombre: string;
          rol: string;
          telefono: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "profiles";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      guardar_plan: {
        Args: {
          p_activo?: boolean;
          p_codigo: string;
          p_max_recursos: number;
          p_nombre: string;
          p_precio_mensual_centavos: number;
        };
        Returns: {
          activo: boolean;
          codigo: string;
          creado_en: string;
          id: string;
          max_recursos: number;
          nombre: string;
          precio_mensual_centavos: number;
        };
        SetofOptions: {
          from: "*";
          to: "plans";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      guardar_recurso: {
        Args: {
          p_activo?: boolean;
          p_category_id: string;
          p_duracion_minutos: number;
          p_id: string;
          p_nombre: string;
          p_precio_base_centavos: number;
          p_superficie?: string;
          p_techada?: boolean;
          p_venue_id: string;
        };
        Returns: {
          activo: boolean;
          actualizado_en: string;
          caracteristicas: NonNullable<Json>;
          category_id: string;
          creado_en: string;
          duracion_minutos: number;
          duraciones_permitidas: number[] | null;
          id: string;
          nombre: string;
          orden: number;
          precio_base_centavos: number;
          superficie: string | null;
          techada: boolean;
          venue_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "resources";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      guardar_tarifa: {
        Args: {
          p_activa?: boolean;
          p_desde_min: number;
          p_dias_semana: number[];
          p_etiqueta: string;
          p_hasta_min: number;
          p_id: string;
          p_precio_centavos: number;
          p_prioridad?: number;
          p_resource_id: string;
          p_venue_id: string;
          p_vigente_desde?: string;
          p_vigente_hasta?: string;
        };
        Returns: {
          activa: boolean;
          creado_en: string;
          desde_min: number;
          dias_semana: number[] | null;
          etiqueta: string;
          hasta_min: number;
          id: string;
          precio_centavos: number;
          prioridad: number;
          resource_id: string | null;
          venue_id: string;
          vigente_desde: string | null;
          vigente_hasta: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "pricing_rules";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      guardar_torneo: {
        Args: {
          p_bases: string;
          p_category_id: string;
          p_cierre_inscripcion: string;
          p_cupos: number;
          p_fin: string;
          p_id: string;
          p_inicio: string;
          p_nivel: string;
          p_nombre: string;
          p_precio_centavos: number;
          p_venue_id: string;
        };
        Returns: {
          actualizado_en: string;
          bases: string;
          category_id: string;
          cierre_inscripcion: string;
          creado_en: string;
          cupos: number;
          estado: string;
          fin: string;
          id: string;
          inicio: string;
          nivel: string;
          nombre: string;
          precio_inscripcion_centavos: number | null;
          venue_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "torneos";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      inscribir_equipo: {
        Args: { p_equipo: string; p_torneo_id: string; p_whatsapp: string };
        Returns: {
          contacto_whatsapp: string;
          creado_en: string;
          equipo_nombre: string;
          estado: string;
          id: string;
          torneo_id: string;
          usuario_id: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "torneo_inscripciones";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      levantar_bloqueo: { Args: { p_bloqueo_id: string }; Returns: Json };
      liberar_fecha_turno_fijo: {
        Args: { p_booking_id: string };
        Returns: Json;
      };
      listar_busquedas: {
        Args: {
          p_category_id?: string;
          p_ciudad_slug?: string;
          p_franja?: string;
          p_tipo?: string;
        };
        Returns: {
          autor: string;
          category_id: string;
          ciudad_slug: string;
          complejo: string;
          cupos: number;
          deporte: string;
          expira_en: string;
          fecha: string;
          franja: string;
          id: string;
          moneda: string;
          nivel: string;
          texto: string;
          tipo: string;
          zona_horaria: string;
        }[];
      };
      listar_equipo_local: {
        Args: { p_venue_id: string };
        Returns: {
          apellido: string;
          creado_en: string;
          dni: string;
          nombre: string;
          rol: string;
          user_id: string;
        }[];
      };
      listar_inscriptos: {
        Args: { p_torneo_id: string };
        Returns: {
          contacto_whatsapp: string;
          creado_en: string;
          equipo_nombre: string;
          estado: string;
          id: string;
        }[];
      };
      listar_reportes: {
        Args: { p_estado?: string };
        Returns: {
          creado_en: string;
          estado: string;
          id: string;
          motivo: string;
          objeto_id: string;
          tipo: string;
        }[];
      };
      listar_resenas_panel: {
        Args: { p_venue_id: string };
        Returns: {
          autor: string;
          comentario: string;
          creado_en: string;
          id: string;
          oculta: boolean;
          puntaje: number;
          reportes_abiertos: number;
          restaurada: boolean;
        }[];
      };
      listar_resenas_reportadas: {
        Args: { p_estado?: string };
        Returns: {
          autor: string;
          comentario: string;
          local: string;
          motivo: string;
          oculta: boolean;
          puntaje: number;
          reportado_en: string;
          reporte_estado: string;
          reporte_id: string;
          resena_id: string;
          total_reportes: number;
          venue_id: string;
        }[];
      };
      listar_torneos: {
        Args: {
          p_category_id?: string;
          p_ciudad_slug?: string;
          p_desde?: string;
          p_hasta?: string;
          p_nivel?: string;
        };
        Returns: {
          category_id: string;
          cierre_inscripcion: string;
          ciudad_slug: string;
          complejo: string;
          cupos: number;
          cupos_libres: number;
          deporte: string;
          estado: string;
          fin: string;
          id: string;
          inicio: string;
          moneda: string;
          nivel: string;
          nombre: string;
          precio_inscripcion_centavos: number;
          zona_horaria: string;
        }[];
      };
      listar_torneos_local: {
        Args: { p_venue_id: string };
        Returns: {
          bases: string;
          category_id: string;
          cierre_inscripcion: string;
          confirmadas: number;
          cupos: number;
          deporte: string;
          estado: string;
          fin: string;
          id: string;
          inicio: string;
          nivel: string;
          nombre: string;
          pendientes: number;
          precio_inscripcion_centavos: number;
        }[];
      };
      manifestar_interes: {
        Args: { p_busqueda_id: string };
        Returns: {
          actualizado_en: string;
          busqueda_id: string;
          creado_en: string;
          estado: string;
          id: string;
          usuario_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "busqueda_interes";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      marcar_notificacion: {
        Args: { p_estado: string; p_id: string };
        Returns: undefined;
      };
      mi_perfil: {
        Args: Record<PropertyKey, never>;
        Returns: {
          actualizado_en: string;
          apellido: string;
          creado_en: string;
          dni: string | null;
          email_contacto: string | null;
          id: string;
          nombre: string;
          rol: string;
          telefono: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "profiles";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      mis_inscripciones_torneo: {
        Args: { p_torneo_id: string };
        Returns: {
          creado_en: string;
          equipo_nombre: string;
          estado: string;
          id: string;
        }[];
      };
      mis_locales: {
        Args: Record<PropertyKey, never>;
        Returns: {
          estado: string;
          nombre: string;
          rol: string;
          slug: string;
          venue_id: string;
        }[];
      };
      moderar_busqueda: {
        Args: { p_busqueda_id: string; p_estado: string };
        Returns: {
          actualizado_en: string;
          category_id: string;
          ciudad_id: string | null;
          creado_en: string;
          cupos: number;
          estado: string;
          expira_en: string;
          fecha: string;
          franja: string;
          id: string;
          nivel: string;
          texto: string | null;
          tipo: string;
          usuario_id: string;
          venue_id: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "busquedas";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      moderar_foto: {
        Args: { p_estado: string; p_foto_id: string };
        Returns: {
          creado_en: string;
          estado: string;
          id: string;
          orden: number;
          path: string;
          venue_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "venue_fotos";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      moderar_logo: {
        Args: { p_estado: string; p_venue_id: string };
        Returns: {
          actualizado_en: string;
          amenities: NonNullable<Json>;
          barrio: string | null;
          cancelacion_horas: number;
          ciudad_id: string;
          creado_en: string;
          descripcion: string;
          direccion: string;
          estado: string;
          fotos: string[];
          id: string;
          latitud: number | null;
          logo_estado: string;
          logo_path: string | null;
          longitud: number | null;
          medios_cobro: string[];
          nombre: string;
          pausado_whatsapp: boolean;
          politica_cancelacion: string;
          referencia_acceso: string | null;
          sena_porcentaje: number;
          slug: string;
          whatsapp: string | null;
          zona_horaria: string;
        };
        SetofOptions: {
          from: "*";
          to: "venues";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      moderar_resena: {
        Args: { p_oculta: boolean; p_resena_id: string };
        Returns: {
          booking_id: string;
          comentario: string | null;
          creado_en: string;
          customer_id: string;
          id: string;
          oculta: boolean;
          oculta_en: string | null;
          oculta_por: string | null;
          puntaje: number;
          restaurada_en: string | null;
          venue_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "reviews";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      moderar_torneo: {
        Args: { p_accion: string; p_torneo_id: string };
        Returns: {
          actualizado_en: string;
          bases: string;
          category_id: string;
          cierre_inscripcion: string;
          creado_en: string;
          cupos: number;
          estado: string;
          fin: string;
          id: string;
          inicio: string;
          nivel: string;
          nombre: string;
          precio_inscripcion_centavos: number | null;
          venue_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "torneos";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      ordenar_fotos_local: {
        Args: { p_ids: string[]; p_venue_id: string };
        Returns: undefined;
      };
      pausar_turno_fijo: { Args: { p_recurrente_id: string }; Returns: Json };
      precio_turno: {
        Args: { p_inicia_en: string; p_resource_id: string };
        Returns: number;
      };
      puntaje_local: { Args: { p_venue_id: string }; Returns: Json };
      quitar_foto_local: { Args: { p_foto_id: string }; Returns: string };
      quitar_miembro_local: {
        Args: { p_user_id: string; p_venue_id: string };
        Returns: undefined;
      };
      reactivar_turno_fijo: {
        Args: { p_recurrente_id: string; p_semanas?: number };
        Returns: Json;
      };
      reclamar_notificaciones: {
        Args: { p_lote?: number };
        Returns: {
          booking_id: string;
          creado_en: string;
          enviar_en: string;
          estado: string;
          id: string;
          intentos: number;
          reclamado_en: string | null;
          tipo: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "notification_outbox";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      reemplazar_horarios: {
        Args: { p_horarios: Json; p_venue_id: string };
        Returns: number;
      };
      registrar_foto_local: {
        Args: { p_path: string; p_venue_id: string };
        Returns: {
          creado_en: string;
          estado: string;
          id: string;
          orden: number;
          path: string;
          venue_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "venue_fotos";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      registrar_logo_local: {
        Args: { p_path: string; p_venue_id: string };
        Returns: {
          actualizado_en: string;
          amenities: NonNullable<Json>;
          barrio: string | null;
          cancelacion_horas: number;
          ciudad_id: string;
          creado_en: string;
          descripcion: string;
          direccion: string;
          estado: string;
          fotos: string[];
          id: string;
          latitud: number | null;
          logo_estado: string;
          logo_path: string | null;
          longitud: number | null;
          medios_cobro: string[];
          nombre: string;
          pausado_whatsapp: boolean;
          politica_cancelacion: string;
          referencia_acceso: string | null;
          sena_porcentaje: number;
          slug: string;
          whatsapp: string | null;
          zona_horaria: string;
        };
        SetofOptions: {
          from: "*";
          to: "venues";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      registrar_movimiento_caja: {
        Args: {
          p_booking_id?: string;
          p_concepto: string;
          p_metodo: string;
          p_monto_centavos: number;
          p_tipo: string;
          p_venue_id: string;
        };
        Returns: {
          booking_id: string | null;
          concepto: string;
          creado_en: string;
          id: string;
          metodo_pago: string;
          monto_centavos: number;
          registrado_por: string | null;
          tipo: string;
          venue_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "pos_transactions";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      registrar_pago_mercadopago: {
        Args: {
          p_booking_id: string;
          p_estado: string;
          p_id_evento: string;
          p_id_externo: string;
          p_monto_centavos: number;
          p_payload?: Json;
        };
        Returns: string;
      };
      registrar_sena: {
        Args: { p_booking_id: string; p_metodo: string };
        Returns: {
          actualizado_en: string;
          cancelado_en: string | null;
          codigo: string;
          contacto_email: string | null;
          contacto_nombre: string | null;
          contacto_telefono: string | null;
          creado_en: string;
          customer_id: string | null;
          estado: string;
          expires_at: string | null;
          id: string;
          inicia_en: string;
          metodo_pago: string | null;
          monto_sena_centavos: number;
          monto_total_centavos: number;
          motivo_cancelacion: string | null;
          notas: string | null;
          recurring_booking_id: string | null;
          resource_id: string;
          sena_cobrada_en: string | null;
          sena_registrada_por: string | null;
          termina_en: string;
          venue_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "bookings";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      reportar: {
        Args: { p_motivo: string; p_objeto_id: string; p_tipo: string };
        Returns: {
          creado_en: string;
          estado: string;
          id: string;
          motivo: string;
          objeto_id: string;
          tipo: string;
          usuario_id: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "reportes";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      reprogramar_reserva: {
        Args: {
          p_codigo: string;
          p_nueva_fecha_inicio: string;
          p_nuevo_recurso_id?: string;
        };
        Returns: {
          actualizado_en: string;
          cancelado_en: string | null;
          codigo: string;
          contacto_email: string | null;
          contacto_nombre: string | null;
          contacto_telefono: string | null;
          creado_en: string;
          customer_id: string | null;
          estado: string;
          expires_at: string | null;
          id: string;
          inicia_en: string;
          metodo_pago: string | null;
          monto_sena_centavos: number;
          monto_total_centavos: number;
          motivo_cancelacion: string | null;
          notas: string | null;
          recurring_booking_id: string | null;
          resource_id: string;
          sena_cobrada_en: string | null;
          sena_registrada_por: string | null;
          termina_en: string;
          venue_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "bookings";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      resenas_local: {
        Args: { p_limite?: number; p_venue_id: string };
        Returns: Json;
      };
      resolver_reporte: {
        Args: { p_estado: string; p_reporte_id: string };
        Returns: {
          creado_en: string;
          estado: string;
          id: string;
          motivo: string;
          objeto_id: string;
          tipo: string;
          usuario_id: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "reportes";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      responder_inscripcion: {
        Args: { p_estado: string; p_inscripcion_id: string };
        Returns: {
          contacto_whatsapp: string;
          creado_en: string;
          equipo_nombre: string;
          estado: string;
          id: string;
          torneo_id: string;
          usuario_id: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "torneo_inscripciones";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      responder_interes: {
        Args: { p_aceptar: boolean; p_interes_id: string };
        Returns: {
          actualizado_en: string;
          busqueda_id: string;
          creado_en: string;
          estado: string;
          id: string;
          usuario_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "busqueda_interes";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      retirar_interes: {
        Args: { p_interes_id: string };
        Returns: {
          actualizado_en: string;
          busqueda_id: string;
          creado_en: string;
          estado: string;
          id: string;
          usuario_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "busqueda_interes";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      revocar_enlace_turno: {
        Args: { p_booking_id: string };
        Returns: undefined;
      };
      servidor_alta_perfil: {
        Args: {
          p_apellido: string;
          p_dni: string;
          p_nombre: string;
          p_user_id: string;
        };
        Returns: undefined;
      };
      servidor_buscar_cuenta_dni: { Args: { p_dni: string }; Returns: string };
      servidor_definir_clave: {
        Args: { p_clave: string; p_user_id: string };
        Returns: undefined;
      };
      servidor_verificar_clave: {
        Args: { p_clave: string; p_user_id: string };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
