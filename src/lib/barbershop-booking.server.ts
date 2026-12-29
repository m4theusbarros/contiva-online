import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { bookingInfoSchema } from './barbershop-booking-schema';
export async function fetchBookingInfo(code: string) {
 const key = process.env['SUPABASE_PUBLISHABLE_KEY']!;
 const client = createClient<Database>(process.env['SUPABASE_URL']!, key, {
  auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  global: { fetch: (input, init) => {
   const headers = new Headers(init?.headers);
   if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
   headers.set('apikey', key);
   return fetch(input, { ...init, headers });
  } },
 });
 const r = await client.rpc('bs_public_info', { _code: code });
 if (r.error) throw new Error('Agendamento indisponível.');
 return r.data ? bookingInfoSchema.parse(r.data) : null;
}
