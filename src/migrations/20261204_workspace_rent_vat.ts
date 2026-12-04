import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-vercel-postgres'

/** Feedback round 4 (4.3): whether a werkruimte's rent amount is excl./incl. btw or btw-vrij. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE "public"."enum_workspaces_rent_vat" AS ENUM('excl-btw', 'incl-btw', 'btw-vrij');
    EXCEPTION WHEN duplicate_object THEN null; END $$;
    ALTER TABLE "workspaces" ADD COLUMN IF NOT EXISTS "rent_vat" "enum_workspaces_rent_vat" DEFAULT 'excl-btw';
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "workspaces" DROP COLUMN IF EXISTS "rent_vat";
    DROP TYPE IF EXISTS "public"."enum_workspaces_rent_vat";
  `)
}
