import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required to seed the database.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const categories = [
  { slug: "personality", title: "شخصیت‌شناسی", description: "ارزیابی ویژگی‌ها و الگوهای شخصیتی", sortOrder: 1 },
  { slug: "schemas", title: "طرحواره‌ها", description: "شناخت طرحواره‌ها و سبک‌های مقابله‌ای", sortOrder: 2 },
  { slug: "relationships", title: "روابط و دلبستگی", description: "شناخت الگوهای ارتباطی و عاطفی", sortOrder: 3 },
  { slug: "personal-skills", title: "مهارت‌های فردی", description: "ارزیابی مهارت‌ها و توانمندی‌های فردی", sortOrder: 4 },
  { slug: "mental-health", title: "سلامت روان و غربالگری", description: "ابزارهای آگاهی و غربالگری با محدودیت‌های روشن", sortOrder: 5 },
  { slug: "career-aptitude", title: "استعداد و مسیر شغلی", description: "علایق، ارزش‌ها و ترجیحات شغلی", sortOrder: 6 },
];

try {
  for (const category of categories) {
    await prisma.assessmentCategory.upsert({
      where: { slug: category.slug },
      create: category,
      update: {
        title: category.title,
        description: category.description,
        sortOrder: category.sortOrder,
      },
    });
  }
  console.info(`Seeded ${categories.length} assessment categories.`);
} finally {
  await prisma.$disconnect();
}
