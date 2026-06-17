/**
 * scripts/seed-reviews.ts
 * ------------------------------------------------------------------
 * Seeds a handful of realistic customer reviews for each tenant so the
 * reviews widget + view have data to render. Idempotent: appends only.
 * All copy in English.
 */

import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const shops = await db.shop.findMany({ include: { services: true } });
  if (shops.length === 0) {
    console.log("No shops found — run `bun run scripts/seed.ts` first.");
    return;
  }

  const existing = await db.review.count();
  if (existing > 0) {
    console.log(`ℹ️  ${existing} reviews already exist — skipping seed.`);
    return;
  }

  const reviewsByShop: Record<string, { name: string; phone: string; rating: number; comment: string; serviceName?: string }[]> = {
    "shop-bellavista": [
      { name: "Chiara M.", phone: "+393331112200", rating: 5, comment: "Giulia is a true professional! The color came out perfect, exactly what I wanted. Highly recommended.", serviceName: "Full Color" },
      { name: "Alessandro R.", phone: "+393331112201", rating: 5, comment: "Marco gave me a fantastic cut. Welcoming atmosphere and genuinely kind staff.", serviceName: "Women's Cut & Style" },
      { name: "Federica B.", phone: "+393331112202", rating: 4, comment: "Highlights turned out great, a bit of a wait but worth it. I'll definitely be back.", serviceName: "Highlights & Balayage" },
      { name: "Valentina S.", phone: "+393331112203", rating: 5, comment: "The keratin treatment worked wonders! My hair has never been this smooth.", serviceName: "Keratin Treatment" },
      { name: "Roberto L.", phone: "+393331112204", rating: 5, comment: "Perfect blowout for a special event, I'm extremely happy. Top notch!", serviceName: "Blowout & Styling" },
    ],
    "shop-taglio-barba": [
      { name: "Andrea G.", phone: "+393344552200", rating: 5, comment: "The best barber in town. Classic hot-towel shave — a real vintage experience.", serviceName: "Beard Shave" },
      { name: "Matteo C.", phone: "+393344552201", rating: 5, comment: "Precise cut and a beautifully kept space. Luca is a true master barber.", serviceName: "Men's Cut" },
      { name: "Francesco D.", phone: "+393344552202", rating: 4, comment: "Great cut + beard combo, fair prices. A little crowded on Saturday mornings.", serviceName: "Cut + Beard Combo" },
      { name: "Simone P.", phone: "+393344552203", rating: 5, comment: "Very relaxing scalp treatment. Recommended!", serviceName: "Scalp Treatment" },
    ],
    "shop-lumiere": [
      { name: "Elena F.", phone: "+393377882200", rating: 5, comment: "The Deluxe Facial was a dream. I left relaxed and my skin was glowing.", serviceName: "Deluxe Facial" },
      { name: "Giorgia T.", phone: "+393377882201", rating: 5, comment: "Gel manicure lasted 3 weeks! Sofia is incredibly precise.", serviceName: "Gel Manicure" },
      { name: "Martina V.", phone: "+393377882202", rating: 4, comment: "Very relaxing massage, luxurious setting. Price matches the quality.", serviceName: "Relaxation Massage" },
      { name: "Sara B.", phone: "+393377882203", rating: 5, comment: "Stunning bridal makeup — the trial convinced me immediately. I was perfect on the day.", serviceName: "Bridal Makeup" },
    ],
  };

  let total = 0;
  for (const shop of shops) {
    const list = reviewsByShop[shop.id] ?? [];
    for (const r of list) {
      const svc = r.serviceName
        ? shop.services.find((s) => s.name === r.serviceName)
        : undefined;
      await db.review.create({
        data: {
          shopId: shop.id,
          serviceId: svc?.id ?? null,
          customerName: r.name,
          customerPhone: r.phone,
          rating: r.rating,
          comment: r.comment,
        },
      });
      total++;
    }
  }

  console.log(`✅ Seeded ${total} reviews across ${shops.length} shops.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
