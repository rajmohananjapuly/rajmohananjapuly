import { PrismaClient } from "@prisma/client";
import { syncMedia } from "./media";

const db = new PrismaClient();
syncMedia(db)
  .then((n) => console.log(`Synced images on ${n} rows.`))
  .finally(() => db.$disconnect());
