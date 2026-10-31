import "server-only";
import { Types } from "mongoose";
import { connectDB } from "../db";
import { Category } from "../models/misc";
import { Event } from "../models/event";
import { AppError } from "../errors";
import { toCategory } from "./mappers";
import { cacheFor, CATEGORIES_TAG } from "../cache";
import { slugify } from "@/lib/utils";
import type { CategoryDTO } from "@/lib/types";
import type { CategoryIcon } from "@/lib/constants";

export const DEFAULT_CATEGORIES: { slug: string; name: string; description: string; icon: CategoryIcon; color: string }[] = [
  { slug: "hackathon", name: "Hackathons", description: "Build something in a weekend", icon: "code", color: "#7c3aed" },
  { slug: "programming-contest", name: "Programming Contests", description: "CPCs, ICPC style contests and coding rounds", icon: "terminal", color: "#2563eb" },
  { slug: "business-competition", name: "Business Competitions", description: "Bizcomps, case competitions and pitch battles", icon: "briefcase", color: "#0891b2" },
  { slug: "quiz", name: "Quizzes", description: "General knowledge, science and themed quizzes", icon: "help-circle", color: "#d97706" },
  { slug: "olympiad", name: "Olympiads", description: "Math, physics, informatics and more", icon: "medal", color: "#ca8a04" },
  { slug: "science-fair", name: "Science Fairs", description: "Projects, exhibitions and innovation fairs", icon: "flask", color: "#16a34a" },
  { slug: "debate", name: "Debates & MUN", description: "Debate tournaments and Model UN", icon: "mic", color: "#dc2626" },
  { slug: "robotics", name: "Robotics", description: "Robot wars, line followers and drone contests", icon: "bot", color: "#4f46e5" },
  { slug: "workshop", name: "Workshops", description: "Hands-on learning sessions and bootcamps", icon: "wrench", color: "#0d9488" },
  { slug: "seminar", name: "Seminars & Talks", description: "Talks, webinars and panel discussions", icon: "presentation", color: "#475569" },
  { slug: "career", name: "Career & Job Fairs", description: "Recruitment drives and career fairs", icon: "graduation-cap", color: "#0369a1" },
  { slug: "cultural", name: "Cultural", description: "Music, drama, dance and festivals", icon: "music", color: "#db2777" },
  { slug: "sports", name: "Sports", description: "Tournaments and sports days", icon: "trophy", color: "#ea580c" },
  { slug: "esports", name: "Esports & Gaming", description: "Gaming tournaments", icon: "gamepad", color: "#9333ea" },
  { slug: "art-photography", name: "Art & Photography", description: "Exhibitions and creative contests", icon: "camera", color: "#be185d" },
  { slug: "other", name: "Other", description: "Everything else", icon: "calendar", color: "#6b7280" },
];

/** Ignore malformed documents (for example left over from an older version of the app). */
const VALID = { slug: { $type: "string" as const, $gt: "" } };

export async function ensureDefaultCategories() {
  await connectDB();
  const ops = DEFAULT_CATEGORIES.map((c, i) => ({
    updateOne: {
      filter: { slug: c.slug },
      update: { $setOnInsert: { ...c, sortOrder: (i + 1) * 10, status: "approved", isActive: true } },
      upsert: true,
    },
  }));
  await Category.bulkWrite(ops);
}

/** Active categories for menus and filters, with counts of upcoming published events. */
export async function listActiveCategories(): Promise<CategoryDTO[]> {
  "use cache";
  cacheFor(CATEGORIES_TAG);
  await connectDB();
  const [cats, counts] = await Promise.all([
    Category.find({ status: "approved", isActive: true, ...VALID }).sort({ sortOrder: 1, name: 1 }).lean(),
    Event.aggregate<{ _id: string; n: number }>([
      { $match: { status: "published", startAt: { $gte: new Date() } } },
      { $group: { _id: "$category", n: { $sum: 1 } } },
    ]),
  ]);
  const map = new Map(counts.map((c) => [c._id, c.n]));
  return cats.map((c) => toCategory(c, map.get(c.slug) ?? 0));
}

export async function getCategoryMap(): Promise<Map<string, CategoryDTO>> {
  return new Map((await listAllCategoriesCached()).map((c) => [c.slug, c]));
}

async function listAllCategoriesCached(): Promise<CategoryDTO[]> {
  "use cache";
  cacheFor(CATEGORIES_TAG);
  await connectDB();
  const cats = await Category.find(VALID).lean();
  return cats.map((c) => toCategory(c));
}

export async function isSelectableCategory(slug: string): Promise<boolean> {
  await connectDB();
  return Boolean(await Category.exists({ slug, status: "approved", isActive: true }));
}

export async function listAllCategories(): Promise<CategoryDTO[]> {
  await connectDB();
  const [cats, counts] = await Promise.all([
    Category.find(VALID).sort({ status: 1, sortOrder: 1, name: 1 }).lean(),
    Event.aggregate<{ _id: string; n: number }>([{ $group: { _id: "$category", n: { $sum: 1 } } }]),
  ]);
  const map = new Map(counts.map((c) => [c._id, c.n]));
  return cats.map((c) => toCategory(c, map.get(c.slug) ?? 0));
}

export async function saveCategory(
  id: string | null,
  data: { name: string; slug: string; description: string; icon: string; color: string; sortOrder: number; isActive: boolean },
) {
  await connectDB();
  const clash = await Category.findOne({ slug: data.slug, ...(id ? { _id: { $ne: new Types.ObjectId(id) } } : {}) }).lean();
  if (clash) throw new AppError("Another category already uses that slug.", "CONFLICT", { slug: "Already in use" });
  if (id) {
    const existing = await Category.findById(id);
    if (!existing) throw new AppError("Category not found.", "NOT_FOUND");
    if (existing.slug !== data.slug) {
      // Keep events pointing at the renamed category.
      await Event.updateMany({ category: existing.slug }, { $set: { category: data.slug } });
    }
    Object.assign(existing, data, { status: "approved" });
    await existing.save();
    return existing;
  }
  return Category.create({ ...data, status: "approved" });
}

export async function suggestCategory(userId: string, name: string, description: string) {
  await connectDB();
  const slug = slugify(name, 50);
  const existing = await Category.findOne({ slug }).lean();
  if (existing) {
    if (existing.status === "approved") throw new AppError(`"${existing.name}" already exists. Pick it from the list.`, "CONFLICT");
    if (existing.status === "pending") return; // already suggested
  }
  const pendingByUser = await Category.countDocuments({ suggestedBy: new Types.ObjectId(userId), status: "pending" });
  if (pendingByUser >= 3) throw new AppError("You already have 3 suggestions waiting for review.", "RATE_LIMITED");
  await Category.create({
    slug,
    name,
    description,
    status: "pending",
    isActive: false,
    suggestedBy: new Types.ObjectId(userId),
  });
}

export async function moderateCategory(id: string, approve: boolean) {
  await connectDB();
  const cat = await Category.findById(id);
  if (!cat) throw new AppError("Category not found.", "NOT_FOUND");
  cat.status = approve ? "approved" : "rejected";
  cat.isActive = approve;
  await cat.save();
  return cat;
}
