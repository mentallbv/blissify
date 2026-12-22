import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-vercel-postgres'

/** Weekly provider report: opt-out and last send date per account. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "weekly_report_opt_out" boolean DEFAULT false;
    ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "weekly_report_sent_at" timestamp(3) with time zone;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "users" DROP COLUMN IF EXISTS "weekly_report_opt_out";
    ALTER TABLE "users" DROP COLUMN IF EXISTS "weekly_report_sent_at";
  `)
}
