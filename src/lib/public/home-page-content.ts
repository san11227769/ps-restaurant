export const HOME_PAGE_SLUG = "home";

export type HomePageCard = {
  title: string;
  description: string;
  imageUrl: string;
};

export type HomePageContent = {
  siteTitle: string;
  siteDescription: string;
  logoText: string;
  logoAccent: string;
  logoImageUrl: string;
  navStoryLabel: string;
  navKitchenLabel: string;
  navTeamLabel: string;
  navVisitLabel: string;
  headerCtaLabel: string;
  headerCtaHref: string;
  heroEyebrow: string;
  heroLineOne: string;
  heroLineTwo: string;
  heroAccent: string;
  heroDescription: string;
  heroCaption: string;
  heroCtaLabel: string;
  heroCtaHref: string;
  heroImageUrl: string;
  ribbonLineOne: string;
  ribbonLineTwo: string;
  ribbonLineThree: string;
  storyEyebrow: string;
  storyTitle: string;
  storyDescription: string;
  storyImageUrl: string;
  storyStats: { value: string; label: string }[];
  manifestoText: string;
  manifestoEyebrow: string;
  manifestoAttribution: string;
  manifestoImageUrl: string;
  pillarsEyebrow: string;
  pillarsTitle: string;
  pillars: HomePageCard[];
  creationsEyebrow: string;
  creationsTitle: string;
  creationsDescription: string;
  creations: HomePageCard[];
  teamEyebrow: string;
  teamTitle: string;
  teamDescription: string;
  team: HomePageCard[];
  roomEyebrow: string;
  roomTitle: string;
  roomDescription: string;
  roomCtaLabel: string;
  roomImageOneUrl: string;
  roomImageTwoUrl: string;
  roomPoints: string[];
  galleryEyebrow: string;
  galleryTitle: string;
  galleryImages: { imageUrl: string; alt: string }[];
  valuesEyebrow: string;
  valuesTitle: string;
  values: { title: string; description: string }[];
  hoursEyebrow: string;
  hoursTitle: string;
  hoursDescription: string;
  hours: { day: string; time: string }[];
  hoursImageUrl: string;
  visitEyebrow: string;
  visitTitle: string;
  visitAddress: string;
  visitPhone: string;
  visitEmail: string;
  visitImageUrl: string;
  newsletterEyebrow: string;
  newsletterTitle: string;
  newsletterDescription: string;
  newsletterCtaLabel: string;
  newsletterCtaHref: string;
  footerTagline: string;
  footerCopyright: string;
};

const image = (id: string, width = 1200) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;

export const defaultHomePageContent: HomePageContent = {
  siteTitle: "PS Aura | Fire-led dining",
  siteDescription:
    "Discover PS Aura: thoughtful cooking over open fire, warm hospitality, and good company.",
  logoText: "PS",
  logoAccent: "AURA",
  logoImageUrl: "",
  navStoryLabel: "Our story",
  navKitchenLabel: "The kitchen",
  navTeamLabel: "Our people",
  navVisitLabel: "Find us",
  headerCtaLabel: "Reserve a table",
  headerCtaHref: "#visit",
  heroEyebrow: "FIRE-LED DINING · EST. 2024",
  heroLineOne: "WHERE FIRE",
  heroLineTwo: "MEETS",
  heroAccent: "FLAVOUR",
  heroDescription:
    "An intimate sanctuary for craft, flame, and the pleasure of gathering around something good.",
  heroCaption: "COOKED OVER OPEN FIRE",
  heroCtaLabel: "Discover the experience",
  heroCtaHref: "#story",
  heroImageUrl: image("photo-1555396273-367ea4eb4db5", 2000),
  ribbonLineOne: "Fire brings us together",
  ribbonLineTwo: "Good things take time",
  ribbonLineThree: "Stay a little longer",
  storyEyebrow: "THE PS AURA STORY",
  storyTitle: "A Sanctuary Where Craft Meets Heat",
  storyDescription:
    "At PS Aura, fire is more than a way to cook. It is the beginning of a slower kind of evening: thoughtful ingredients, the warmth of an open kitchen, and a table made for good company.",
  storyImageUrl: image("photo-1555939594-58d7cb561ad1"),
  storyStats: [
    { value: "01", label: "Live fire" },
    { value: "02", label: "Slow craft" },
    { value: "03", label: "Good company" },
  ],
  manifestoText:
    "We make every moment around the flame worth remembering. From carefully chosen ingredients to the last sip of something warming, everything has its place.",
  manifestoEyebrow: "A NOTE FROM THE KITCHEN",
  manifestoAttribution: "A note from the PS Aura kitchen",
  manifestoImageUrl: image("photo-1552566626-52f8b828add9", 1800),
  pillarsEyebrow: "THE AURA OF A GOOD EVENING",
  pillarsTitle: "Core Pillars of Preparation",
  pillars: [
    {
      title: "Charcoal & flame",
      description: "Live fire brings a little char, smoke, and character to the table.",
      imageUrl: image("photo-1544025162-d76694265947"),
    },
    {
      title: "Wood-fired oven",
      description: "Patient heat gives every ingredient the time it deserves.",
      imageUrl: image("photo-1547592180-85f173990554"),
    },
    {
      title: "Open flame",
      description: "Thoughtful cooking, generous plates, and room to share.",
      imageUrl: image("photo-1558030006-450675393462"),
    },
  ],
  creationsEyebrow: "FROM THE FIRE",
  creationsTitle: "Signature Creations",
  creationsDescription:
    "A glimpse of the kitchen’s point of view. Ask our team about today’s seasonal menu.",
  creations: [
    {
      title: "Smoked garden greens",
      description: "Charred greens · lemon · toasted seeds",
      imageUrl: image("photo-1547592180-85f173990554"),
    },
    {
      title: "Ember-roasted flatbread",
      description: "Wood-fired dough · seasonal toppings",
      imageUrl: image("photo-1476224203421-9ac39bcb3327"),
    },
    {
      title: "Coal-kissed signature",
      description: "A slow roast · house spice · fresh herbs",
      imageUrl: image("photo-1544025162-d76694265947"),
    },
    {
      title: "Sweet by the fire",
      description: "Warm fruit · cold cream · a little smoke",
      imageUrl: image("photo-1488477181946-6428a0291777"),
    },
  ],
  teamEyebrow: "A LITTLE HEAT, A LOT OF HEART",
  teamTitle: "The Masters of Ember",
  teamDescription:
    "A kitchen is always a team effort. Meet the people and craft behind every evening.",
  team: [
    {
      title: "The fire keeper",
      description: "Finding the perfect moment in the flame.",
      imageUrl: image("photo-1577219491135-ce391730fb2c"),
    },
    {
      title: "The maker",
      description: "Turning thoughtful ingredients into a reason to gather.",
      imageUrl: image("photo-1577219491135-ce391730fb2c"),
    },
    {
      title: "The host",
      description: "Making every seat feel like your own.",
      imageUrl: image("photo-1551836022-d5d88e9218df"),
    },
  ],
  roomEyebrow: "MORE THAN A MEAL",
  roomTitle: "Cooked Over Open Fire",
  roomDescription:
    "Come for the fire. Stay for the feeling. A welcoming room, the glow of the kitchen, and the kind of conversation that makes you forget to check the time.",
  roomCtaLabel: "Find your way to us",
  roomImageOneUrl: image("photo-1517248135467-4c7edcad34c4", 1600),
  roomImageTwoUrl: image("photo-1552566626-52f8b828add9", 1200),
  roomPoints: ["Seasonal ingredients", "Thoughtful preparation", "Made for sharing"],
  galleryEyebrow: "A FEW MOMENTS AT A TIME",
  galleryTitle: "Visual Chronicles",
  galleryImages: [
    { imageUrl: image("photo-1544025162-d76694265947"), alt: "Charcoal-grilled food from the kitchen" },
    { imageUrl: image("photo-1476224203421-9ac39bcb3327"), alt: "A carefully plated seasonal dish" },
    { imageUrl: image("photo-1555939594-58d7cb561ad1"), alt: "A meal cooking over open flame" },
    { imageUrl: image("photo-1414235077428-338989a2e8c0"), alt: "A candlelit dining table" },
    { imageUrl: image("photo-1517248135467-4c7edcad34c4"), alt: "The warm interior of a restaurant" },
  ],
  valuesEyebrow: "GOOD COMPANY, GOOD CONVERSATION",
  valuesTitle: "The Feeling Around the Table",
  values: [
    { title: "Made with care", description: "Good ingredients, patient hands, and an open flame." },
    { title: "Shared with ease", description: "A generous table is always better with good company." },
    { title: "Remembered warmly", description: "Little details that make an evening linger." },
  ],
  hoursEyebrow: "PLAN A SLOWER EVENING",
  hoursTitle: "Opening Hours",
  hoursDescription: "Hours may change on holidays. Please call ahead for the latest service times.",
  hours: [
    { day: "Monday – Thursday", time: "To be confirmed" },
    { day: "Friday", time: "To be confirmed" },
    { day: "Saturday", time: "To be confirmed" },
    { day: "Sunday", time: "To be confirmed" },
  ],
  hoursImageUrl: image("photo-1544148103-0773bf10d330", 1400),
  visitEyebrow: "COME FIND US",
  visitTitle: "Visit the Sanctum",
  visitAddress: "Address and contact details will be added when confirmed.",
  visitPhone: "",
  visitEmail: "",
  visitImageUrl: "",
  newsletterEyebrow: "A NOTE FROM THE KITCHEN",
  newsletterTitle: "Join the Ember Circle",
  newsletterDescription:
    "Seasonal notes and stories from PS Aura, shared when the time is right.",
  newsletterCtaLabel: "Get in touch",
  newsletterCtaHref: "#visit",
  footerTagline: "Good things happen around the table.",
  footerCopyright: "© PS Aura. All rights reserved.",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasStrings(value: unknown, keys: string[]) {
  return isRecord(value) && keys.every((key) => typeof value[key] === "string");
}

function hasSafeImageSource(value: unknown, key: string) {
  return (
    isRecord(value) &&
    typeof value[key] === "string" &&
    isSafeImageSource(value[key])
  );
}

function isSafeImageSource(value: string) {
  if (!value) return true;
  if (
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.split("/").includes("..") &&
    !/[\\\u0000-\u001f"'()]/.test(value)
  ) {
    return true;
  }
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

function hasCards(value: unknown, count: number) {
  return (
    Array.isArray(value) &&
    value.length === count &&
    value.every(
      (card) =>
        hasStrings(card, ["title", "description", "imageUrl"]) &&
        hasSafeImageSource(card, "imageUrl"),
    )
  );
}

function isHomePageContent(value: unknown): value is HomePageContent {
  if (!isRecord(value)) return false;

  const textFields = Object.keys(defaultHomePageContent).filter(
    (key) => !["storyStats", "pillars", "creations", "team", "roomPoints", "galleryImages", "values", "hours"].includes(key),
  );
  if (!hasStrings(value, textFields)) return false;
  const imageFields = [
    "logoImageUrl",
    "heroImageUrl",
    "storyImageUrl",
    "manifestoImageUrl",
    "roomImageOneUrl",
    "roomImageTwoUrl",
    "hoursImageUrl",
    "visitImageUrl",
  ];
  if (!imageFields.every((key) => hasSafeImageSource(value, key))) return false;

  return (
    Array.isArray(value.storyStats) &&
    value.storyStats.length === 3 &&
    value.storyStats.every((stat) => hasStrings(stat, ["value", "label"])) &&
    hasCards(value.pillars, 3) &&
    hasCards(value.creations, 4) &&
    hasCards(value.team, 3) &&
    Array.isArray(value.roomPoints) &&
    value.roomPoints.length === 3 &&
    value.roomPoints.every((point) => typeof point === "string") &&
    Array.isArray(value.galleryImages) &&
    value.galleryImages.length === 5 &&
    value.galleryImages.every(
      (item) =>
        hasStrings(item, ["imageUrl", "alt"]) &&
        hasSafeImageSource(item, "imageUrl"),
    ) &&
    Array.isArray(value.values) &&
    value.values.length === 3 &&
    value.values.every((item) => hasStrings(item, ["title", "description"])) &&
    Array.isArray(value.hours) &&
    value.hours.length === 4 &&
    value.hours.every((item) => hasStrings(item, ["day", "time"]))
  );
}

export function parseHomePageContent(content: string): HomePageContent {
  let value: unknown;
  try {
    value = JSON.parse(content);
  } catch {
    throw new Error("The published homepage content is not valid JSON.");
  }
  if (!isHomePageContent(value)) {
    throw new Error("The published homepage content has an invalid structure.");
  }
  return value;
}
