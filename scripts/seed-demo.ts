/**
 * Fills a development database with a demo organizer, a demo participant and sample events.
 * Refuses to run when NODE_ENV=production.   Usage: npm run seed:demo
 */
import "./_env";
import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import { connectDB } from "../src/server/db";
import { User } from "../src/server/models/user";
import { Event } from "../src/server/models/event";
import { hashPassword } from "../src/server/auth/crypto";
import { ensureDefaultCategories } from "../src/server/services/categories";
import { siteConfig } from "../src/config/site";
import { slugify } from "../src/lib/utils";

const DAY = 86400_000;

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("seed:demo is for development databases only.");
  await connectDB();
  await ensureDefaultCategories();
  const terms = { version: siteConfig.legalVersion, acceptedAt: new Date(), ageConfirmed: true };
  const passwordHash = await hashPassword("demo-pass-123");

  const organizer =
    (await User.findOne({ email: "organizer@demo.test" })) ??
    (await User.create({
      name: "Demo Organizer",
      username: "demo_club",
      email: "organizer@demo.test",
      passwordHash,
      role: "organizer",
      organization: "Demo University Computer Club",
      emailVerifiedAt: new Date(),
      bio: "We run programming contests, hackathons and workshops for students.",
      terms,
    }));
  await User.findOne({ email: "student@demo.test" }).then(
    (u) =>
      u ??
      User.create({ name: "Demo Student", username: "demo_student", email: "student@demo.test", passwordHash, role: "user", emailVerifiedAt: new Date(), terms }),
  );

  const now = Date.now();
  const samples = [
    { title: "Inter-University Hackathon 2026", category: "hackathon", days: 12, mode: "in_person", venue: "Main Auditorium", city: "Dhaka", fee: "Free", prizes: "Champion: BDT 50,000\nRunner-up: BDT 30,000" },
    { title: "National Collegiate Programming Contest Warm-up", category: "programming-contest", days: 5, mode: "online", venue: "", city: "", fee: "Free" },
    { title: "Case Crackers Business Competition", category: "business-competition", days: 20, mode: "in_person", venue: "Business Faculty Hall", city: "Dhaka", fee: "BDT 600 per team" },
    { title: "Science Olympiad Regional Round", category: "olympiad", days: 9, mode: "in_person", venue: "City College", city: "Chattogram", fee: "BDT 200" },
    { title: "Young Innovators Science Fair", category: "science-fair", days: 30, mode: "hybrid", venue: "Expo Centre", city: "Rajshahi", fee: "Free" },
    { title: "Tech Quiz Night", category: "quiz", days: 3, mode: "in_person", venue: "Student Centre", city: "Sylhet", fee: "Free" },
    { title: "Robotics Line-Follower Challenge", category: "robotics", days: 16, mode: "in_person", venue: "Engineering Building", city: "Khulna", fee: "BDT 500 per team" },
    { title: "Intro to Machine Learning Workshop", category: "workshop", days: 7, mode: "online", venue: "", city: "", fee: "Free" },
  ] as const;

  let created = 0;
  for (const s of samples) {
    if (await Event.exists({ title: s.title })) continue;
    const startAt = new Date(now + s.days * DAY);
    await Event.create({
      title: s.title,
      slug: `${slugify(s.title)}-${randomBytes(3).toString("hex")}`,
      summary: `Join ${s.title}: meet students from across the country, learn something new and compete for prizes.`,
      description:
        "This is sample content for local development.\n\nIt shows how a full event description looks with paragraphs, line breaks and practical details for participants.\n\nBring your student ID and a laptop.",
      category: s.category,
      organizer: organizer._id,
      startAt,
      endAt: new Date(startAt.getTime() + 8 * 3600_000),
      registrationDeadline: new Date(startAt.getTime() - 2 * DAY),
      mode: s.mode,
      venue: s.venue,
      city: s.city,
      eligibility: "Undergraduate students of any university",
      teamSize: "1 to 3 members",
      fee: s.fee,
      prizes: "prizes" in s ? s.prizes : "Certificates for all participants",
      registrationUrl: "https://forms.gle/example",
      contact: { email: "club@demo.test" },
      faqs: [{ question: "Can first-year students join?", answer: "Yes, everyone is welcome." }],
      status: "published",
      publishedAt: new Date(),
    });
    created++;
  }
  console.log(`Demo data ready. ${created} new events.`);
  console.log("Sign in as organizer@demo.test or student@demo.test with password demo-pass-123");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
