// prisma/seed.ts
// Saves the built-in form templates into the database.
// Run with: npx prisma db seed
// Safe to run many times: it updates a template if that version already exists.

import "dotenv/config"; // load .env (this runs outside Next.js)
import { PrismaClient, type Prisma } from "../lib/generated/prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { builtInTemplates } from "../lib/templates/index"; // SSM, PSI, ... (one list)

// Own client here, NOT lib/db.ts: that file imports "server-only",
// which only works inside Next.js, not in a plain script.
const db = new PrismaClient({
  adapter: new PrismaNeon({ connectionString: process.env.DATABASE_URL! }),
});

async function main() {
  for (const template of builtInTemplates) {
    // Prisma's Json type is strict; our fields are plain data, so we tell TypeScript it's fine.
    const fields = template.fields as unknown as Prisma.InputJsonValue;

    // Everything that can change between seeds of the same version
    const settings = {
      name: template.name,
      shortName: template.shortName,
      intervalMonths: template.intervalMonths,
      fields,
    };

    // Is this exact template + version already saved as a built-in (orgId null)?
    const existing = await db.formTemplate.findFirst({
      where: { slug: template.slug, version: template.version, orgId: null },
    });

    if (existing) {
      await db.formTemplate.update({
        where: { id: existing.id },
        data: settings,
      });
      console.log(`Updated: ${template.slug} v${template.version}`);
    } else {
      await db.formTemplate.create({
        data: {
          orgId: null, // built-in: visible to every organization
          slug: template.slug,
          version: template.version,
          ...settings,
        },
      });
      console.log(`Created: ${template.slug} v${template.version}`);
    }
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1); // tell the terminal it failed
  })
  .finally(() => db.$disconnect()); // close the connection so the script can exit