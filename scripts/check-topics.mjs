import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import pg from "pg";
import { PrismaPg } from "@prisma/adapter-pg";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function check() {
  try {
    const tokens = await prisma.verificationToken.findMany({
      take: 50,
      orderBy: { expires: "desc" },
    });
    console.log(`Found ${tokens.length} verification tokens:`);
    tokens.forEach((t) => {
      console.log(
        `Token: ${t.token} | Expires: ${t.expires.toISOString()} | Ident: ${t.identifier.slice(0, 150)}`
      );
    });
  } catch (e) {
    console.error(e);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

check();
