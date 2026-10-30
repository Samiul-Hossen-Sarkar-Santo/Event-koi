/** Creates the default categories (safe to run more than once). Usage: npm run seed */
import "./_env";
import mongoose from "mongoose";
import { connectDB } from "../src/server/db";
import { ensureDefaultCategories, DEFAULT_CATEGORIES } from "../src/server/services/categories";

async function main() {
  await connectDB();
  await ensureDefaultCategories();
  console.log(`Categories ready (${DEFAULT_CATEGORIES.length} defaults ensured).`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
