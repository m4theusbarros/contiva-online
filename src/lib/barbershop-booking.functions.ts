import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
export const getBarberBookingInfo = createServerFn({ method: 'GET' })
 .inputValidator((d) => z.object({ code: z.string() }).parse(d))
 .handler(async ({ data }) => {
  if (!/^[a-z0-9]{10}$/.test(data.code)) return null;
  const { fetchBookingInfo } = await import('./barbershop-booking.server');
  return fetchBookingInfo(data.code);
 });
