import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-vercel-postgres'

/** Lonne 14/12 #2: reviews can be about a merk (and its producten) instead of an opleiding. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "reviews" ALTER COLUMN "course_id" DROP NOT NULL;
    ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "brand_id" integer;
    DO $$ BEGIN
      ALTER TABLE "reviews" ADD CONSTRAINT "reviews_brand_id_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE set null ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN null; END $$;
    CREATE INDEX IF NOT EXISTS "reviews_brand_idx" ON "reviews" USING btree ("brand_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP INDEX IF EXISTS "reviews_brand_idx";
    ALTER TABLE "reviews" DROP CONSTRAINT IF EXISTS "reviews_brand_id_brands_id_fk";
    ALTER TABLE "reviews" DROP COLUMN IF EXISTS "brand_id";
  `)
}
