export const SERVINGS_BY_WEIGHT = {
  "250g": "1–2",
  "500g": "4–6",
  "1kg": "8–10",
  "2kg": "16–20",
};

export const DEFAULT_ART = {
  Chocolate:
    "https://commons.wikimedia.org/wiki/Special:FilePath/Black%20Forest%20gateau.jpg?width=700",
  "Red velvet":
    "https://commons.wikimedia.org/wiki/Special:FilePath/Red%20Velvet%20Cake%20Waldorf%20Astoria.jpg?width=700",
  Mango:
    "https://commons.wikimedia.org/wiki/Special:FilePath/Mango%20Sponge%20Cake%20-%20Bread%20Top%20%281159076220%29.jpg?width=700",
  Walnut:
    "https://commons.wikimedia.org/wiki/Special:FilePath/Amandine%20cake.jpg?width=700",
};

export const SLIDES = [
  {
    to: "/menu",
    title: "Chocolate, baked today",
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Black%20Forest%20gateau.jpg?width=900",
  },
  {
    to: "/menu",
    title: "Red velvet for big moments",
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Red%20Velvet%20Cake%20Waldorf%20Astoria.jpg?width=900",
  },
  {
    to: "/menu",
    title: "Mango, soft and fruity",
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Mango%20Sponge%20Cake%20-%20Bread%20Top%20%281159076220%29.jpg?width=900",
  },
  {
    to: "/menu",
    title: "Cupcakes to share",
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Cupcakes%2C%20chocolate%20and%20strawberry%20flavour.jpg?width=900",
  },
  {
    to: "/menu",
    title: "Little cakes, happy days",
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/PrincessCake.jpg?width=900",
  },
  {
    to: "/custom",
    title: "A cake made your way",
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Cake%20with%20rose.jpg?width=900",
  },
];

export const CATEGORY_CARDS = [
  {
    category: "Signature Cakes",
    shortLabel: "Signature",
    popupLabel: "Signature Cakes",
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Cream%20and%20fruits%20Christmas%20cake%2C%20Italy.jpg?width=900",
    alt: "Fruit and cream cake",
  },
  {
    category: "Bento Cakes",
    shortLabel: "Bento",
    popupLabel: "Bento Cakes",
    image: DEFAULT_ART.Mango,
    alt: "Mango bento cake",
  },
  {
    category: "Brownies & Cupcakes",
    shortLabel: "Brownies",
    popupLabel: "Brownies & Cupcakes",
    image: DEFAULT_ART.Walnut,
    alt: "Walnut brownie box",
  },
  {
    category: "",
    shortLabel: "Custom",
    popupLabel: "Custom Cakes",
    image: DEFAULT_ART["Red velvet"],
    alt: "Red velvet custom cake",
    isCustom: true,
  },
];

export const CUSTOM_GALLERY = [
  {
    title: "Fruit and cream",
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Cream%20and%20fruits%20Christmas%20cake%2C%20Italy.jpg?width=900",
  },
  {
    title: "Princess cake",
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Princess%20cake%20in%20Gothenburg%20%286495006173%29%20%28cropped%29.jpg?width=900",
  },
  {
    title: "Red velvet",
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Red%20Velvet%20Cake.jpg?width=900",
  },
  {
    title: "White ball cake",
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/White%20ball%20cake.jpg?width=900",
  },
];

export const TESTIMONIALS = [
  {
    initials: "AS",
    name: "Ananya Sharma",
    date: "12 Dec 2026",
    isoDate: "2026-12-12",
    quote:
      "Soft, fresh, and delivered right on time for my sister’s birthday. Everyone asked where the cake was from.",
  },
  {
    initials: "RM",
    name: "Rohan Mehta",
    date: "28 Nov 2026",
    isoDate: "2026-11-28",
    quote:
      "The eggless chocolate truffle was an instant hit at our anniversary dinner — rich without being overly sweet.",
  },
  {
    initials: "NP",
    name: "Neha Patel",
    date: "9 Nov 2026",
    isoDate: "2026-11-09",
    quote:
      "Ordered a custom mango bento cake last minute and the finish was adorable. Easily our go-to bakery in Mumbai.",
  },
];

export const PHOTO_CREDITS = [
  ["1", "https://commons.wikimedia.org/wiki/File:Black_Forest_gateau.jpg"],
  [
    "2",
    "https://commons.wikimedia.org/wiki/File:Red_Velvet_Cake_Waldorf_Astoria.jpg",
  ],
  [
    "3",
    "https://commons.wikimedia.org/wiki/File:Mango_Sponge_Cake_-_Bread_Top_%281159076220%29.jpg",
  ],
  ["4", "https://commons.wikimedia.org/wiki/File:Amandine_cake.jpg"],
  [
    "Cupcakes, chocolate and strawberry flavour",
    "https://commons.wikimedia.org/wiki/File:Cupcakes%2C_chocolate_and_strawberry_flavour.jpg",
  ],
  ["PrincessCake", "https://commons.wikimedia.org/wiki/File:PrincessCake.jpg"],
  ["Cake with rose", "https://commons.wikimedia.org/wiki/File:Cake_with_rose.jpg"],
  [
    "Fruit and cream",
    "https://commons.wikimedia.org/wiki/File:Cream_and_fruits_Christmas_cake%2C_Italy.jpg",
  ],
  [
    "Princess cake",
    "https://commons.wikimedia.org/wiki/File:Princess_cake_in_Gothenburg_%286495006173%29_%28cropped%29.jpg",
  ],
  ["Red velvet", "https://commons.wikimedia.org/wiki/File:Red_Velvet_Cake.jpg"],
  ["White ball cake", "https://commons.wikimedia.org/wiki/File:White_ball_cake.jpg"],
];

export function getFallbackArt(flavor) {
  return DEFAULT_ART[flavor] || DEFAULT_ART.Chocolate;
}
