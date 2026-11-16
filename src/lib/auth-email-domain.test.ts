import { describe, expect, it, vi } from 'vitest'

const { capture } = vi.hoisted(() => ({
  capture: vi.fn((_options: { emails: Record<string, unknown>; senderDomain: string }) => () => new Response('ok')),
}))
vi.mock('@lovable.dev/email-js', () => ({ createAuthEmailHandler: capture }))
vi.mock('@tanstack/react-router', () => ({ createFileRoute: () => (options: unknown) => options }))

import { Route } from '../routes/lovable/email/auth/webhook'

describe('authentication email sender domain', () => {
  it('uses notify.contiva.online for all six authentication actions', async () => {
    const route = Route as unknown as {
      server: { handlers: { POST: (input: { request: Request }) => Response } }
    }
    route.server.handlers.POST({ request: new Request('https://contiva.online/lovable/email/auth/webhook', { method: 'POST' }) })
    expect(capture).toHaveBeenCalledWith(expect.objectContaining({
      senderDomain: 'notify.contiva.online',
      from: { name: 'Contiva', address: 'noreply@contiva.online' },
    }))
    const options = capture.mock.calls[0]?.[0] as unknown as { emails: Record<string, unknown> } | undefined
    expect(Object.keys(options?.emails ?? {}).sort()).toEqual([
      'email_change', 'invite', 'magiclink', 'reauthentication', 'recovery', 'signup',
    ])
  })
})