// Learning Center lessons. Add a new lesson by adding an entry here.
// Keep facts general and safe; anything that changes (prices, fees) should link to a source.

export interface Lesson {
  slug: string;
  title: string;
  level: "Beginner" | "Intermediate";
  minutes: number;
  summary: string;
  sections: { heading: string; body: string[] }[];
}

export const LESSONS: Lesson[] = [
  {
    slug: "how-cards-work",
    title: "How Pokémon cards work",
    level: "Beginner",
    minutes: 4,
    summary: "Sets, packs and what makes one card worth more than another.",
    sections: [
      { heading: "Sets", body: [
        "Pokémon cards are released in sets. A new main set usually comes out every few months, plus occasional special sets.",
        "Every card shows a set symbol and a number like 123/191. That tells you exactly which card it is, which matters because the same Pokémon can appear on many different cards worth very different amounts.",
      ] },
      { heading: "Packs", body: [
        "A booster pack holds about 10 random cards from one set. Most are common and worth very little. A pack usually has one or more rare slots where the valuable cards can appear.",
        "Because packs are random, buyers pay for the chance at a valuable card. That's why sealed products from popular sets can rise in price once they stop being printed.",
      ] },
      { heading: "What makes a card valuable", body: [
        "Rarity (how hard it is to pull), popularity of the Pokémon (Charizard, Pikachu and Eeveelutions are famous examples), the artwork, the card's condition, and whether it has been graded.",
        "Demand changes fast. Always check recent sold prices before you buy or sell.",
      ] },
    ],
  },
  {
    slug: "rarity",
    title: "Rare versus common cards",
    level: "Beginner",
    minutes: 3,
    summary: "How to read a card's rarity symbol and spot the special versions.",
    sections: [
      { heading: "The rarity symbol", body: [
        "Look at the bottom of the card near the card number. A circle means common, a diamond means uncommon, and a star means rare.",
        "Modern sets add higher rarities above a basic rare, such as ultra rares, full-art cards and special illustration rares. These are the cards collectors chase.",
      ] },
      { heading: "Special versions", body: [
        "Many cards also come in reverse holo (the shiny pattern is on the card body, not the picture) and promo versions that come in specific products.",
        "Two cards with the same Pokémon and name can differ in value by hundreds of dollars, so always match the set symbol and card number when you research.",
      ] },
    ],
  },
  {
    slug: "sealed-products",
    title: "Sealed products: packs, boxes and ETBs",
    level: "Beginner",
    minutes: 4,
    summary: "The main sealed products you'll buy and sell, and why sealed is a good place to start.",
    sections: [
      { heading: "The common products", body: [
        "Booster pack: one pack of random cards.",
        "Booster bundle: a small box of several packs.",
        "Booster box: usually 36 packs (English). Often sold to stores and collectors as a display box.",
        "Elite Trainer Box (ETB): a box with several packs plus sleeves, dice, markers and a storage box. Versions sold only by the Pokémon Center often contain extra packs and a special promo.",
        "Tins, collection boxes and premium collections: packs plus one or more promo cards.",
      ] },
      { heading: "Why sealed is beginner-friendly", body: [
        "Condition is easy to judge (sealed or not), there's no grading to learn, and the products are easy to identify and ship.",
        "The risks: lots of other resellers buy the same products, and a reprint can push prices down. Watch how fast a product sells before buying many.",
      ] },
      { heading: "Check the shrink wrap", body: [
        "Sealed means factory sealed. Many official products use wrap printed with logos. Loose, bubbly or plain wrap can mean the product was opened and resealed. Learn what the real wrap looks like for the products you buy.",
      ] },
    ],
  },
  {
    slug: "condition-grading",
    title: "Card condition and grading (PSA)",
    level: "Intermediate",
    minutes: 5,
    summary: "How sellers describe condition, and what grading companies do.",
    sections: [
      { heading: "Condition for ungraded (raw) cards", body: [
        "Sellers use simple labels: Near Mint (looks fresh from the pack), Lightly Played, Moderately Played, Heavily Played and Damaged.",
        "Check the corners, edges, surface (scratches, dents) and centering (how even the borders are). Be honest and photograph both sides: most returns on singles come from condition disputes.",
      ] },
      { heading: "Grading", body: [
        "Grading companies such as PSA, CGC, BGS and SGC inspect a card, give it a score (PSA uses 1 to 10, with 10 being Gem Mint) and seal it in a plastic case called a slab.",
        "A high grade can multiply a card's value, but grading costs money per card and can take weeks or months. Only cards whose graded value is well above raw value plus grading costs are worth sending.",
        "We'll add a grading calculator in a later phase. For now, focus on sealed and raw singles.",
      ] },
    ],
  },
  {
    slug: "spotting-fakes",
    title: "How to recognize counterfeit cards",
    level: "Intermediate",
    minutes: 4,
    summary: "Warning signs that a card or product isn't real.",
    sections: [
      { heading: "Check the card itself", body: [
        "Compare it side by side with a card you know is real from the same set. Look for wrong fonts, spelling mistakes, off colors, blurry printing, or energy symbols that look different.",
        "Fakes are often glossier, thinner or flimsier than real cards. Holo patterns on fakes can look flat or wrong.",
      ] },
      { heading: "Check the deal", body: [
        "A price far below what similar items sold for is the biggest warning sign.",
        "Be careful with sellers who have little feedback, use stock photos, or ask you to pay outside the platform or by a method without buyer protection.",
        "Graded slabs can be faked too. Look up the certification number on the grading company's website and check the photo and details match.",
      ] },
    ],
  },
  {
    slug: "buying-safely",
    title: "How to buy inventory safely",
    level: "Beginner",
    minutes: 4,
    summary: "Protect your money when buying online and wholesale.",
    sections: [
      { heading: "Online", body: [
        "Buy from official stores and well-known retailers first. On marketplaces, check seller feedback and pay with a method that has buyer protection.",
        "Record every purchase in Inventory right away, including shipping and tax, so your profit numbers are true.",
      ] },
      { heading: "Wholesale", body: [
        "Distributors often ask for a business license or a resale certificate before selling to you. Ask what they need before you plan a purchase.",
        "Check minimum order sizes and whether the product is allocated (limited per store). Start small until you trust a supplier.",
      ] },
      { heading: "Before every purchase", body: [
        "Use the Profit calculator with a realistic sale price taken from recent sold listings, not asking prices.",
        "Don't put your whole budget into one product. Spreading $1,000 over several products lowers the risk of one price drop hurting you.",
      ] },
    ],
  },
  {
    slug: "selling-on-ebay",
    title: "How to sell successfully on eBay",
    level: "Beginner",
    minutes: 5,
    summary: "Pricing, listing, packing and shipping.",
    sections: [
      { heading: "Price from sold listings", body: [
        "On eBay, search for the product and turn on the Sold items filter. Those are real prices people paid. Asking prices on active listings are only hopes.",
        "eBay's Product Research tool in Seller Hub shows more sold history for free.",
      ] },
      { heading: "Make a great listing", body: [
        "Title: product name, set, and key details buyers search for (for a single: Pokémon name, set, card number, rarity, condition).",
        "Photos: your own clear photos of the actual item, front and back, on a plain background.",
        "Be exact about condition. Honest listings get fewer returns and better feedback.",
      ] },
      { heading: "Pack and ship", body: [
        "Singles: penny sleeve, then a top loader, then a team bag or tape, in a bubble mailer. eBay offers a low-cost tracked envelope service for lower-value cards.",
        "Sealed products: a box with padding so corners don't get crushed. Buyers of sealed products care about the box condition.",
        "Ship quickly and upload tracking. Fast shipping and good feedback help your listings rank higher.",
      ] },
      { heading: "Know your fees", body: [
        "For trading cards in the US, eBay takes about 13.25% of the total the buyer pays plus a small per-order fee. The Profit calculator works this out for you.",
      ] },
    ],
  },
  {
    slug: "resale-market",
    title: "How the Pokémon resale market works",
    level: "Intermediate",
    minutes: 4,
    summary: "Why prices go up and down, and how resellers make money.",
    sections: [
      { heading: "What moves prices", body: [
        "New releases often sell above retail at first, then drop as more stock arrives. Products that stop being printed can rise over time if demand stays strong.",
        "Reprints, popular YouTube or social media openings, tournament results and nostalgia all move demand.",
      ] },
      { heading: "How resellers make money", body: [
        "Buy at or below retail and sell when supply is short (sealed), open or buy collections and sell the best cards individually (singles), or improve value through grading (graded).",
        "Profit comes from the gap between what you pay and what you keep after fees and shipping, so a product that sells for more isn't always more profitable.",
      ] },
      { heading: "Your edge", body: [
        "Good records. This dashboard shows which products actually make you money, how fast they sell, and where you're losing money, so you can buy more of what works and stop buying what doesn't.",
      ] },
    ],
  },
];
