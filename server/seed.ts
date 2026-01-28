import { db } from "./db";
import { categories, services } from "@shared/schema";

async function seed() {
  console.log("Seeding database...");

  // Seed categories
  const categoryData = [
    { id: "fleet", title: "خدمات إدارة الأسطول" },
    { id: "office", title: "خدمات إدارة المكاتب" },
    { id: "facilities", title: "خدمات صيانة ونظافة المرافق" },
    { id: "security", title: "خدمات الأمن والسلامة" },
    { id: "projects", title: "خدمات المشاريع الإنشائية" },
    { id: "contracts", title: "خدمات عقود المباني والأصول" },
    { id: "docs", title: "خدمات الوثائق والمطبوعات" },
  ];

  await db.insert(categories).values(categoryData).onConflictDoNothing();
  console.log("✓ Categories seeded");

  // Seed services
  const serviceData = [
    {
      id: "car-cleaning",
      categoryId: "fleet",
      titleAr: "تنظيف و غسيل سيارة و تكييف و تغيير إطارات و فرامل و فحوصات و بطارية",
      titleEn: "Car Cleaning, Washing, AC, Tire and Brake Change",
      descriptionAr:
        "خدمة شاملة لتنظيف وغسيل السيارات وصيانة التكييف وتغيير الإطارات والفرامل والفحوصات والبطارية",
    },
    {
      id: "incidents",
      categoryId: "fleet",
      titleAr: "حوادث و مشاكل أخرى",
      titleEn: "Incidents & Other Issues",
      descriptionAr: "الإبلاغ عن حادث أو مشكلة متعلقة بالمركبات وطلب الدعم اللازم",
    },
    {
      id: "office-redesign",
      categoryId: "office",
      titleAr: "إعادة تصميم المكتب",
      titleEn: "Office Redesign",
      descriptionAr: "خدمة إعادة تصميم وتجهيز المكاتب بمعايير عالية الجودة",
    },
    {
      id: "office-relocation",
      categoryId: "office",
      titleAr: "نقل المكتب",
      titleEn: "Office Relocation",
      descriptionAr: "خدمة نقل المكاتب والأثاث بشكل احترافي وآمن",
    },
    {
      id: "new-office-setup",
      categoryId: "office",
      titleAr: "تخصيص مكتب جديد",
      titleEn: "New Office Setup",
      descriptionAr: "خدمة تخصيص وتجهيز مكتب جديد بكل المتطلبات",
    },
    {
      id: "furniture-provision",
      categoryId: "office",
      titleAr: "توفير قطعة أثاث",
      titleEn: "Furniture Provision",
      descriptionAr: "خدمة توفير قطع الأثاث المكتبي حسب الحاجة",
    },
  ];

  await db.insert(services).values(serviceData).onConflictDoNothing();
  console.log("✓ Services seeded");

  console.log("Database seeded successfully!");
  process.exit(0);
}

seed().catch((error) => {
  console.error("Error seeding database:", error);
  process.exit(1);
});
