import { z } from 'zod';
export const bookingInfoSchema = z.object({
 name: z.string(), phone: z.string(), address: z.string(), opening_time: z.string(), closing_time: z.string(), working_days: z.array(z.number()),
 services: z.array(z.object({ id: z.string(), name: z.string(), price: z.number(), duration: z.number() })),
 professionals: z.array(z.object({ id: z.string(), name: z.string(), specialty: z.string() })),
});
