// Conexión al proyecto Supabase "Tuki".
// La clave publicable es pública por diseño: lo que cada persona puede leer o hacer lo deciden la RLS
// y las funciones del servidor. Nunca poner acá claves de servicio (service_role).
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://eikipkjfbwibdullbjrh.supabase.co';
export const SUPABASE_CLAVE_PUBLICABLE =
  process.env.NEXT_PUBLIC_SUPABASE_KEY ?? 'sb_publishable_aTRzmNFb495J2a3mLW0Elw_Wsv-_LFO';
