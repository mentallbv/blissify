import { getCurrentUser } from './session'

/** Who calls a sending job: Vercel's cron, an admin asking for a preview, or nobody. Closed when CRON_SECRET is missing. */
export async function cronCaller(req: Request): Promise<'cron' | 'preview' | null> {
  const secret = process.env.CRON_SECRET
  if (secret && req.headers.get('authorization') === `Bearer ${secret}`) return 'cron'
  if (new URL(req.url).searchParams.has('preview')) {
    const user = await getCurrentUser()
    if ((user as { role?: string } | null)?.role === 'admin') return 'preview'
  }
  return null
}
