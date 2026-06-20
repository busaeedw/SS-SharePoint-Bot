import { readFileSync } from "fs";
import { join } from "path";

export interface Facility {
  name: string;
  serviceCenter: string;
  city: string;
  deedNumber: string;
  ownership: string;
  totalArea: string;
  leaseExpiry: string;
  geoArea: string;
  longitude: string;
  latitude: string;
  utilities2022: string;
  rentCost: string;
}

function parseCSVLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      fields.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

let facilities: Facility[] = [];

export function loadFacilities(): void {
  try {
    const csvPath = join(process.cwd(), "server/data/facilities.csv");
    let content = readFileSync(csvPath, "utf-8");
    if (content.charCodeAt(0) === 0xfeff) content = content.slice(1);

    const lines = content.split("\n").filter((l) => l.trim());

    for (let i = 1; i < lines.length; i++) {
      const f = parseCSVLine(lines[i]);
      if (!f[0]) continue;
      facilities.push({
        name: f[0] || "",
        serviceCenter: f[1] || "",
        city: f[2] || "",
        deedNumber: f[3] || "",
        ownership: f[4] || "",
        totalArea: f[5] || "",
        leaseExpiry: f[6] || "",
        geoArea: f[7] || "",
        longitude: f[8] || "",
        latitude: f[9] || "",
        utilities2022: f[10] || "",
        rentCost: f[12] || "",
      });
    }

    console.log(`[facilities] Loaded ${facilities.length} facilities`);
  } catch (err) {
    console.error("[facilities] Failed to load CSV:", err);
  }
}

export function searchFacilities(query: string, limit = 25): Facility[] {
  if (facilities.length === 0) return [];

  const terms = query
    .split(/[\s،,]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 1);

  if (terms.length === 0) return facilities.slice(0, limit);

  const scored = facilities.map((f) => {
    const text = `${f.name} ${f.city} ${f.ownership} ${f.serviceCenter}`;
    let score = 0;
    for (const term of terms) {
      if (text.includes(term)) score += 2;
      else if (text.toLowerCase().includes(term.toLowerCase())) score += 1;
    }
    return { f, score };
  });

  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.f);
}

export function isFacilitiesQuery(text: string): boolean {
  const keywords = [
    "مرفق", "مرافق", "مكتب بريد", "فرع", "مبنى", "مباني",
    "إيجار", "ايجار", "مستأجر", "ملكية", "مساحة", "عقد الإيجار",
    "صك", "موقع المكتب", "مركز خدمة", "رقم المركز",
    "خط الطول", "خط العرض", "إحداثيات", "GPS",
    "كهرباء", "ميا", "مياه", "تكلفة المرافق",
    "الدمام", "الرياض", "جدة", "مكة", "المدينة",
    "الخبر", "الجبيل", "القطيف", "الأحساء", "الخفجي",
    "الجوف", "سكاكا", "الباحة", "حفر الباطن", "النعيرية",
    "بقيق", "رأس تنورة", "قرية العلياء", "طبرجل",
    "دومة الجندل", "القريات", "المخواة", "بلجرشي",
    "قلوة", "المندق", "العقيق", "الحجرة",
    "DPC", "مستودع", "مركز طباعة",
  ];

  return keywords.some((kw) => text.includes(kw));
}

export function facilityToText(f: Facility): string {
  const parts: string[] = [`• ${f.name}`];
  if (f.serviceCenter) parts.push(`رقم المركز: ${f.serviceCenter}`);
  if (f.city) parts.push(`المدينة: ${f.city}`);
  if (f.ownership) parts.push(`الملكية: ${f.ownership}`);
  if (f.totalArea) parts.push(`المساحة الكلية: ${f.totalArea} م²`);
  if (f.leaseExpiry && f.ownership.includes("يجار"))
    parts.push(`انتهاء الإيجار: ${f.leaseExpiry}`);
  if (f.geoArea) parts.push(`المساحة الجغرافية: ${f.geoArea} م²`);
  if (f.utilities2022) parts.push(`تكلفة المرافق 2022: ${f.utilities2022} ريال`);
  if (f.rentCost && f.rentCost !== "0" && f.rentCost.trim())
    parts.push(`تكلفة الإيجار: ${f.rentCost} ريال`);
  if (f.longitude && f.latitude)
    parts.push(`الإحداثيات: ${f.latitude}°N، ${f.longitude}°E`);
  return parts.join(" | ");
}

export function getFacilitiesCount(): number {
  return facilities.length;
}

export function getAllCities(): string[] {
  return Array.from(new Set(facilities.map((f) => f.city).filter(Boolean))).sort();
}
