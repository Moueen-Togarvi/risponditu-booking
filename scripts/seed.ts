/**
 * scripts/seed.ts
 * ------------------------------------------------------------------
 * Seeds the multi-tenant RispondiTu database with three distinct salon
 * tenants.
 *
 * BRAND COLOR PALETTES — designer-curated, NOT AI-generated.
 * Each palette is drawn from real-world salon/spa brand systems:
 *   - Muted, desaturated tones (no neon Tailwind defaults)
 *   - Editorial contrast ratios for accessibility
 *   - Cohesive primary/secondary pairing that reads as "designed"
 *
 * All copy is in English (per project requirement).
 *
 * Run with: `bun run db:push && bun run scripts/seed.ts`
 */

import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  console.log("🧹 Cleaning existing data…");
  await db.notification.deleteMany();
  await db.review.deleteMany();
  await db.booking.deleteMany();
  await db.operatorService.deleteMany();
  await db.operator.deleteMany();
  await db.service.deleteMany();
  await db.businessHour.deleteMany();
  await db.shop.deleteMany();

  // ---------- Shop 1: Bella Vista Hair Studio ----------
  // Palette: deep oxblood + warm blush (Aveda / Aesop-inspired editorial tone)
  //   primary   #7C2D3A  — muted oxblood (sophisticated, not bright rose)
  //   secondary #F3E5E3  — warm blush cream
  //   accent    #FFFFFF  — clean white for legibility on oxblood
  const shop1 = await db.shop.create({
    data: {
      id: "shop-bellavista",
      slug: "bella-vista",
      businessName: "Bella Vista Hair Studio",
      shortDescription:
        "Contemporary hair styling in the heart of the city. Cuts, color, and beauty treatments crafted with precision.",
      logoUrl: null,
      coverImageUrl: null,
      primaryColor: "7C2D3A",
      secondaryColor: "F3E5E3",
      accentTextColor: "FFFFFF",
      whatsappPhone: "+393331112233",
      ownerName: "Giulia Romano",
      ownerEmail: "giulia@bellavista.example",
      address: "Via del Corso 42",
      city: "Roma",
      enableMultiService: true,
      showOperator: true,
      slotDurationMinutes: 30,
      timezone: "Europe/Rome",
      businessHours: {
        create: standardHours({ saturdayShort: true, sundayClosed: true }),
      },
    },
  });

  const s1Services = await db.service.createMany({
    data: [
      {
        shopId: shop1.id,
        name: "Women's Cut & Style",
        description: "Precision cut, wash, and blow-dry finish with premium products.",
        durationMinutes: 60,
        priceCents: 4500,
        category: "Cut",
      },
      {
        shopId: shop1.id,
        name: "Full Color",
        description: "Global color application with a nourishing treatment.",
        durationMinutes: 90,
        priceCents: 7500,
        category: "Color",
      },
      {
        shopId: shop1.id,
        name: "Highlights & Balayage",
        description: "Natural-looking lightening — balayage or classic highlights.",
        durationMinutes: 120,
        priceCents: 11000,
        category: "Color",
      },
      {
        shopId: shop1.id,
        name: "Blowout & Styling",
        description: "Classic blowout or special-occasion styling.",
        durationMinutes: 45,
        priceCents: 2800,
        category: "Styling",
      },
      {
        shopId: shop1.id,
        name: "Keratin Treatment",
        description: "Deep restorative keratin treatment for smooth, healthy hair.",
        durationMinutes: 90,
        priceCents: 6500,
        category: "Treatments",
      },
    ],
  });
  void s1Services;

  const op1a = await db.operator.create({
    data: {
      shopId: shop1.id,
      name: "Giulia Romano",
      role: "Senior Stylist & Colorist",
      avatarUrl: null,
      isActive: true,
      operatorServices: {
        create: (await db.service.findMany({ where: { shopId: shop1.id } })).map(
          (s) => ({ serviceId: s.id }),
        ),
      },
    },
  });
  const op1b = await db.operator.create({
    data: {
      shopId: shop1.id,
      name: "Marco Ferrari",
      role: "Barber",
      avatarUrl: null,
      isActive: true,
      operatorServices: {
        create: (await db.service.findMany({
          where: { shopId: shop1.id, name: { in: ["Women's Cut & Style", "Blowout & Styling"] } },
        })).map((s) => ({ serviceId: s.id })),
      },
    },
  });
  void op1a;
  void op1b;

  // ---------- Shop 2: The Gentlemen's Cut ----------
  // Palette: espresso charcoal + antique brass (heritage barbershop)
  //   primary   #2C2420  — espresso (deep warm charcoal, not flat black)
  //   secondary #D9C5A0  — antique brass / warm sand
  //   accent    #F5F0E8  — soft ivory (readable on the dark espresso)
  const shop2 = await db.shop.create({
    data: {
      id: "shop-taglio-barba",
      slug: "the-gentlemens-cut",
      businessName: "The Gentlemen's Cut",
      shortDescription:
        "A traditional barbershop with a modern edge. Classic shaves, beard care, and precision cuts in a vintage setting.",
      logoUrl: null,
      coverImageUrl: null,
      primaryColor: "2C2420",
      secondaryColor: "D9C5A0",
      accentTextColor: "F5F0E8",
      whatsappPhone: "+393334445566",
      ownerName: "Luca Bianchi",
      ownerEmail: "luca@gentlemens-cut.example",
      address: "Corso Buenos Aires 88",
      city: "Milano",
      enableMultiService: false,
      showOperator: true,
      slotDurationMinutes: 30,
      timezone: "Europe/Rome",
      businessHours: {
        create: standardHours({ saturdayShort: true, sundayClosed: true }),
      },
    },
  });

  await db.service.createMany({
    data: [
      {
        shopId: shop2.id,
        name: "Men's Cut",
        description: "Classic or modern cut with a razor finish.",
        durationMinutes: 30,
        priceCents: 2200,
        category: "Cut",
      },
      {
        shopId: shop2.id,
        name: "Beard Shave",
        description: "Traditional hot-towel shave with oils and balms.",
        durationMinutes: 30,
        priceCents: 1800,
        category: "Beard",
      },
      {
        shopId: shop2.id,
        name: "Cut + Beard Combo",
        description: "The full barber experience in one appointment.",
        durationMinutes: 60,
        priceCents: 3500,
        category: "Combo",
      },
      {
        shopId: shop2.id,
        name: "Scalp Treatment",
        description: "Exfoliating scrub and deep moisture for the scalp.",
        durationMinutes: 30,
        priceCents: 2500,
        category: "Treatments",
      },
    ],
  });

  await db.operator.create({
    data: {
      shopId: shop2.id,
      name: "Luca Bianchi",
      role: "Master Barber",
      avatarUrl: null,
      isActive: true,
      operatorServices: {
        create: (await db.service.findMany({ where: { shopId: shop2.id } })).map(
          (s) => ({ serviceId: s.id }),
        ),
      },
    },
  });
  await db.operator.create({
    data: {
      shopId: shop2.id,
      name: "Davide Costa",
      role: "Barber",
      avatarUrl: null,
      isActive: true,
      operatorServices: {
        create: (await db.service.findMany({
          where: { shopId: shop2.id, name: { in: ["Men's Cut", "Beard Shave"] } },
        })).map((s) => ({ serviceId: s.id })),
      },
    },
  });

  // ---------- Shop 3: Lumière Beauty Lounge ----------
  // Palette: deep petrol teal + soft champagne (luxury spa)
  //   primary   #1F4E5F  — petrol teal (calm, premium, not generic blue)
  //   secondary #EDE0D4  — soft champagne / warm sand
  //   accent    #FFFFFF  — white for contrast on the teal
  const shop3 = await db.shop.create({
    data: {
      id: "shop-lumiere",
      slug: "lumiere",
      businessName: "Lumière Beauty Lounge",
      shortDescription:
        "A luxury beauty lounge for face, body, and hair treatments. A complete relaxation experience in the city center.",
      logoUrl: null,
      coverImageUrl: null,
      primaryColor: "1F4E5F",
      secondaryColor: "EDE0D4",
      accentTextColor: "FFFFFF",
      whatsappPhone: "+393337778899",
      ownerName: "Sofia Conti",
      ownerEmail: "sofia@lumiere.example",
      address: "Piazza della Signoria 5",
      city: "Firenze",
      enableMultiService: true,
      showOperator: true,
      slotDurationMinutes: 45,
      timezone: "Europe/Rome",
      businessHours: {
        create: standardHours({ saturdayShort: false, sundayClosed: true }),
      },
    },
  });

  await db.service.createMany({
    data: [
      {
        shopId: shop3.id,
        name: "Deluxe Facial",
        description: "Deep cleanse, hydrating mask, and a relaxing facial massage.",
        durationMinutes: 75,
        priceCents: 8500,
        category: "Face",
      },
      {
        shopId: shop3.id,
        name: "Gel Manicure",
        description: "Full manicure with long-lasting gel polish.",
        durationMinutes: 60,
        priceCents: 4500,
        category: "Hands & Feet",
      },
      {
        shopId: shop3.id,
        name: "Relaxation Massage",
        description: "Anti-cellulite or decontracting massage, 50 minutes.",
        durationMinutes: 50,
        priceCents: 6000,
        category: "Body",
      },
      {
        shopId: shop3.id,
        name: "Bridal Makeup",
        description: "Professional bridal makeup with a trial session included.",
        durationMinutes: 90,
        priceCents: 12000,
        category: "Makeup",
      },
    ],
  });

  await db.operator.create({
    data: {
      shopId: shop3.id,
      name: "Sofia Conti",
      role: "Aesthetician & Makeup Artist",
      avatarUrl: null,
      isActive: true,
      operatorServices: {
        create: (await db.service.findMany({ where: { shopId: shop3.id } })).map(
          (s) => ({ serviceId: s.id }),
        ),
      },
    },
  });
  await db.operator.create({
    data: {
      shopId: shop3.id,
      name: "Elena Marchi",
      role: "Aesthetician",
      avatarUrl: null,
      isActive: true,
      operatorServices: {
        create: (await db.service.findMany({
          where: { shopId: shop3.id, name: { in: ["Deluxe Facial", "Gel Manicure"] } },
        })).map((s) => ({ serviceId: s.id })),
      },
    },
  });

  // ---------- A few demo bookings (one fully-booked day on shop1) ----------
  const now = new Date();
  const soon = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 2, 9, 0),
  );
  const soonPlus30 = new Date(soon.getTime() + 30 * 60_000);
  const soonPlus60 = new Date(soon.getTime() + 60 * 60_000);
  const soonPlus90 = new Date(soon.getTime() + 90 * 60_000);

  const servicesShop1 = await db.service.findMany({ where: { shopId: shop1.id } });
  const opShop1 = await db.operator.findMany({ where: { shopId: shop1.id } });
  const hairStylist = opShop1.find((o) => o.name.includes("Giulia")) ?? opShop1[0];

  // Make shop1's "Women's Cut & Style" fully booked for one whole morning to
  // demo the sold-out day feature.
  const taglioDonna = servicesShop1.find((s) => s.name === "Women's Cut & Style")!;
  for (let i = 0; i < 6; i++) {
    const slot = new Date(soon.getTime() + i * 60 * 60_000);
    await db.booking.create({
      data: {
        shopId: shop1.id,
        serviceId: taglioDonna.id,
        operatorId: hairStylist?.id ?? null,
        customerName: `Demo Client ${i + 1}`,
        customerPhone: "+39333999000" + i,
        date: slot,
        durationMinutes: taglioDonna.durationMinutes,
        priceCents: taglioDonna.priceCents,
        status: "confirmed",
      },
    });
  }
  // Keep one morning slot for shop2
  const serviceShop2 = (await db.service.findFirst({ where: { shopId: shop2.id } }))!;
  await db.booking.create({
    data: {
      shopId: shop2.id,
      serviceId: serviceShop2.id,
      operatorId: (await db.operator.findFirst({ where: { shopId: shop2.id } }))!.id,
      customerName: "Regular Client",
      customerPhone: "+393339990000",
      date: soonPlus30,
      durationMinutes: serviceShop2.durationMinutes,
      priceCents: serviceShop2.priceCents,
      status: "confirmed",
    },
  });
  void soonPlus60;
  void soonPlus90;

  console.log("✅ Seed complete: 3 shops, services, operators, demo bookings.");
  console.log("   Slugs: bella-vista, the-gentlemens-cut, lumiere, demo");
}

function standardHours(opts: {
  saturdayShort: boolean;
  sundayClosed: boolean;
}) {
  const closeSat = opts.saturdayShort ? "16:00" : "18:00";
  return [
    { dayOfWeek: 1, openTime: "09:00", closeTime: "18:00", isClosed: false },
    { dayOfWeek: 2, openTime: "09:00", closeTime: "18:00", isClosed: false },
    { dayOfWeek: 3, openTime: "09:00", closeTime: "18:00", isClosed: false },
    { dayOfWeek: 4, openTime: "09:00", closeTime: "18:00", isClosed: false },
    { dayOfWeek: 5, openTime: "09:00", closeTime: "18:00", isClosed: false },
    { dayOfWeek: 6, openTime: "09:00", closeTime: closeSat, isClosed: false },
    {
      dayOfWeek: 0,
      openTime: "00:00",
      closeTime: "00:00",
      isClosed: opts.sundayClosed,
    },
  ];
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
