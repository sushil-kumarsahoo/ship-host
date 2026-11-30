const { PrismaPg } = require("@prisma/adapter-pg");
const { PrismaClient } = require("./generated/prisma");


const globalForPrisma = globalThis;

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

/** @type {import("./generated/prisma").PrismaClient} */
const prisma = globalForPrisma.prisma || new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

module.exports = prisma;