
const { PrismaClient } = require("./src/generated/prisma/client");
const { PrismaPg } = require("@prisma/adapter-pg");
require("dotenv").config();

async function main() {
    const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
    const prisma = new PrismaClient({ adapter });

    const voices = await prisma.voice.findMany({
        select: {
            name: true,
            language: true,
            variant: true,
        },
    });

    console.log("Voices in DB:");
    console.table(voices);

    await prisma.$disconnect();
}

main().catch(console.error);
