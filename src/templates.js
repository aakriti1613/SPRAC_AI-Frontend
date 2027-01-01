export const templateCategories = [
  {
    id: "landing",
    title: "Landing Pages",
    description: "Static sites. Describe -> AI generates -> Deploy.",
    templates: [
      {
        id: "landing-modern",
        name: "Modern Portfolio",
        type: "landing",
        description: "Dark theme portfolio with animations, 7 sections.",
        accent: "#f97316",
        tags: ["Portfolio", "Framer Motion", "GSAP"],
        configFile: "content.json",
        inputMode: "ai",
      },
      {
        id: "landing-temp-2",
        name: "Editorial Portfolio",
        type: "landing",
        description: "Magazine-style editorial portfolio with serif typography, dark/light modes, and rich typographic animations.",
        accent: "#7a3b2a",
        tags: ["Portfolio", "Editorial", "Magazine", "GSAP"],
        configFile: "content.json",
        inputMode: "ai",
      },
    ],
  },
  {
    id: "portals",
    title: "Admin Portals",
    description: "CRUD portals with real database. Define modules -> Deploy with Supabase.",
    templates: [
      {
        id: "portal-admin",
        name: "Admin Portal (temp1)",
        type: "portal",
        description: "Dashboard + CRUD modules + Auth. Config-driven.",
        accent: "#1e40af",
        tags: ["temp1", "CRUD", "Dashboard", "Supabase", "Auth"],
        aliases: ["temp1"],
        configFile: "portal-config.json",
        inputMode: "wizard",
        needsSupabase: true,
      },
      // "portal-admin-v2" is hidden: it cannot display generated modules yet
      // (the backend also refuses it). Re-add it here once it supports them.
      {
        id: "crud-modern-new-temp",
        name: "Topbar CRUD Portal",
        type: "portal",
        description: "Topbar-first CRUD portal using the same template flow.",
        accent: "#2563eb",
        tags: ["topbar temp", "CRUD", "Dashboard", "Supabase", "Auth"],
        aliases: ["topbar temp"],
        configFile: "portal-config.json",
        inputMode: "wizard",
        needsSupabase: true,
      },
    ],
  },
  {
    id: "sites",
    title: "Landing pages, stores and booking sites",
    description: "Ready designs to fill in. Build, then deploy.",
    templates: [
      { id: "site-software", name: "Software Product", type: "site", description: "Dark landing page for an app or service, with pricing and questions.", accent: "#6366f1", tags: ["Dark", "Pricing", "FAQ"], inputMode: "builder" },
      { id: "site-local", name: "Local Business", type: "site", description: "Warm page for a café, salon or shop, with prices, photos and opening hours.", accent: "#b45309", tags: ["Prices", "Photos", "Map"], inputMode: "builder" },
      { id: "store-coffee", name: "Coffee Store", type: "site", description: "Store with six products, cart, checkout and order confirmation.", accent: "#b45309", tags: ["Cart", "Checkout", "Newsletter"], inputMode: "builder" },
      { id: "store-handmade", name: "Handmade Goods", type: "site", description: "Calm store for handmade products and gifts.", accent: "#0f766e", tags: ["Cart", "Checkout", "Gifts"], inputMode: "builder" },
      { id: "booking-studio", name: "Class Studio", type: "site", description: "Bookings for classes and private sessions, with teachers.", accent: "#0d9488", tags: ["Services", "Time picker", "Team"], inputMode: "builder" },
      { id: "booking-clinic", name: "Clinic Visits", type: "site", description: "Appointments for a clinic: treatment, day and time.", accent: "#2563eb", tags: ["Services", "Time picker", "Hours"], inputMode: "builder" },
    ],
  },
];

export const templates = templateCategories.flatMap((category) =>
  category.templates.map((template) => ({
    ...template,
    categoryId: category.id,
  }))
);
