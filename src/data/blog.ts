/**
 * The Tiny Homes SA journal.
 *
 * Content as data, the way products.ts holds the catalogue: posts are typed
 * blocks rendered by src/components/blog/, never hand-written JSX. That keeps
 * every post structurally identical, lets one renderer decide the typography
 * for the whole blog, and means a post can never quietly ship a heading level
 * that breaks the document outline.
 *
 * WHY A BLOG AT ALL. The product pages answer "which model", and they answer
 * it well. They cannot answer "how much does a pod cost", "is a pod better
 * than a container home" or "do I need plans" — those are questions asked
 * before a buyer knows our names for anything, and they are where most of the
 * search volume in this market sits. Each post below targets one of those
 * questions and links into the range from inside the answer.
 *
 * PRICES ARE NEVER TYPED. Every figure in the body copy is interpolated from
 * products.ts. A blog is exactly the kind of content that rots: it is written
 * once, never revisited, and quietly advertises last year's price until a
 * customer arrives holding it. Deriving the numbers means the posts reprice
 * themselves on the next deploy.
 */

import { getProduct } from "@/data/products";
import { podPriceFrom, podPriceTo } from "@/data/housing-pods";
import { formatZAR } from "@/lib/format";
import { site } from "@/lib/site";

/* ------------------------------------------------------------ block types */

/**
 * Inline markup understood inside every `text` field: `[label](/path)` for a
 * link and `**bold**` for emphasis. Deliberately tiny — the renderer builds
 * React elements from it, so there is no HTML string anywhere and nothing to
 * sanitise. See src/components/blog/rich-text.tsx.
 */
export type RichText = string;

export type BlogBlock =
  | { type: "p"; text: RichText }
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "ul"; items: RichText[] }
  | { type: "ol"; items: RichText[] }
  | { type: "callout"; title: string; text: RichText }
  | {
      type: "table";
      caption: string;
      head: string[];
      rows: string[][];
    }
  | { type: "cta"; text: RichText; href: string; label: string }
  | { type: "img"; image: BlogImage; caption?: string };

/**
 * A picture in a post (owner, 13 Nov 2026: every post gets a relevant lead
 * image and one to three inline ones where they help the reader).
 *
 * Width and height are the source file's real pixel size, so the browser
 * reserves the space and nothing shifts as the page loads. `alt` says what is
 * in the picture, plainly. Our own product images come first; free-licence
 * stock (each file logged in seo-program plans/tiny-homes/images/SOURCES.md)
 * only shows a general scene and is never presented as our work or our units.
 */
export interface BlogImage {
  src: string;
  width: number;
  height: number;
  alt: string;
}

/**
 * An outside source a post leans on.
 *
 * Blog copy that asserts market figures without saying where they came from is
 * the weakest kind of content there is — a reader cannot check it and a search
 * engine has no reason to trust it. Every reference here was opened and read
 * before it was cited; if a claim cannot be traced to one of these or to
 * products.ts, it does not belong in the copy as a number.
 *
 * `note` says which claim the source actually supports, so a future editor can
 * re-check a specific figure rather than re-reading the whole page.
 */
export interface BlogReference {
  /** Title as it reads on the source page. */
  title: string;
  /** Who published it — this is the part carrying the authority. */
  publisher: string;
  url: string;
  /** What we used it for. */
  note?: string;
  /**
   * ISO date (YYYY-MM-DD) someone last opened this source and confirmed it
   * still says what `note` uses it for. Shown on the post as "Checked on".
   * Set it only after that check, never as a guess or a build stamp: a source
   * that has moved, gone, or no longer backs its note keeps no date until the
   * copy or the source is fixed (T-17, first pass 16 October 2026).
   */
  checked?: string;
}

export interface BlogPost {
  slug: string;
  /** <title>. The root layout appends " | Tiny Homes SA", so keep it short. */
  seoTitle: string;
  /** The H1 and the card heading. May differ from seoTitle. */
  title: string;
  /** Meta description and the card's summary. Aim for 120–158 characters. */
  description: string;
  /** ISO date. Hand-set, never build-stamped: see blogPostingSchema. */
  datePublished: string;
  /** ISO date. Bump only on a real content change. */
  dateModified?: string;
  keywords: string[];
  /** Product slug whose hero image illustrates the post. */
  imageProduct: string;
  /**
   * The post's own lead picture, when the product hero is not the best fit.
   * It is also the share image and the BlogPosting `image`. Falls back to the
   * hero of `imageProduct`.
   */
  leadImage?: BlogImage;
  /** Rough read time, shown on the card. */
  readingMinutes: number;
  body: BlogBlock[];
  /** Optional Q&A appended to the post and emitted as FAQPage JSON-LD. */
  faqs?: { q: string; a: string }[];
  /** Outside sources, listed at the foot of the post and emitted as `citation`. */
  references?: BlogReference[];
}

/* --------------------------------------------- prices, read not typed */

function priceOf(slug: string): number {
  const product = getProduct(slug);
  if (!product) throw new Error(`blog.ts: unknown product slug "${slug}"`);
  return product.startingPrice;
}

function variantPrice(slug: string, variantId: string): number {
  const product = getProduct(slug);
  const variant = product?.variants?.find((v) => v.id === variantId);
  if (!variant) {
    throw new Error(`blog.ts: no variant "${variantId}" on product "${slug}"`);
  }
  // A price-on-request size carries a 0 sentinel: fail the build rather than
  // print "R 0" into a post. Use variantPriceLabel() where a size may be one.
  if (variant.priceOnRequest) {
    throw new Error(`blog.ts: variant "${variantId}" on "${slug}" is price on request`);
  }
  return variant.price;
}

/** A size's price for a table cell: the figure, or "Price on request". */
function variantPriceLabel(slug: string, variantId: string): string {
  const product = getProduct(slug);
  const variant = product?.variants?.find((v) => v.id === variantId);
  if (!variant) {
    throw new Error(`blog.ts: no variant "${variantId}" on product "${slug}"`);
  }
  return variant.priceOnRequest ? "Price on request" : formatZAR(variant.price);
}

const folding = priceOf("folding-homes");
const expandable = priceOf("expandable-homes");
const apple = priceOf("apple-cabins");
const capsule = priceOf("glamping-capsules");
const nature = priceOf("nature-cabins");
const expandable6m = variantPrice("expandable-homes", "b20");
const expandable12m = variantPrice("expandable-homes", "b40");

const R = formatZAR;

/**
 * Floor area in m² for a product or one of its variants.
 *
 * Reads `areaM2` where the catalogue carries it (the expandable range does),
 * and otherwise parses the leading number off the `size` / `sizeLabel` string
 * ("26.5 m²" → 26.5). Throws rather than guessing: a rand-per-m² table is only
 * worth publishing if every figure in it is real, and a silent 0 would render
 * an infinity into the page.
 */
function areaOf(slug: string, variantId?: string): number {
  const product = getProduct(slug);
  if (!product) throw new Error(`blog.ts: unknown product slug "${slug}"`);
  const variant = variantId ? product.variants?.find((v) => v.id === variantId) : undefined;
  if (variantId && !variant) {
    throw new Error(`blog.ts: no variant "${variantId}" on product "${slug}"`);
  }
  if (variant?.areaM2) return variant.areaM2;
  const label = variant?.size ?? product.sizeLabel;
  const parsed = Number.parseFloat(label.replace(",", "."));
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`blog.ts: cannot read a floor area from "${label}" (${slug})`);
  }
  return parsed;
}

/** Price of a named option on a product, read from the catalogue. */
function optionOf(slug: string, optionId: string): number {
  const product = getProduct(slug);
  const opt = product?.options.find((o) => o.id === optionId);
  if (!opt) throw new Error(`blog.ts: no option "${optionId}" on product "${slug}"`);
  return opt.price;
}

/**
 * Capital repaid per month over a term, rounded to the nearest R10.
 *
 * Deliberately interest-free. The rate on a finance agreement is the
 * provider's, it moves with the applicant's credit record and the deposit,
 * and we are not a credit provider — so publishing an instalment would mean
 * inventing a number and quoting credit we are not licensed to quote.
 * Dividing the price by the term is arithmetic no one can dispute. It is
 * honestly a floor rather than a quote, and it still shows the one thing
 * buyers get wrong: what a five-year term does to a figure they had been
 * imagining over twenty.
 */
function capitalPerMonth(price: number, months: number): string {
  return R(Math.round(price / months / 10) * 10);
}

/** Rand per m² for a unit, rounded to the nearest 10 — the comparison a
 *  conventional build is quoted on. Derived, never typed. */
function perM2(slug: string, variantId?: string): string {
  const product = getProduct(slug);
  if (!product) throw new Error(`blog.ts: unknown product slug "${slug}"`);
  // variantPrice() throws on a price-on-request size rather than dividing a 0.
  const price = variantId ? variantPrice(slug, variantId) : product.startingPrice;
  return R(Math.round(price / areaOf(slug, variantId) / 10) * 10);
}

/* ------------------------------------------------------------- the posts */

export const blogPosts: BlogPost[] = [
  /* ================================================================ 1 ==== */
  {
    slug: "housing-pod-cost-south-africa",
    seoTitle: "How Much Does a Housing Pod Cost in SA?",
    title: "How much does a housing pod cost in South Africa?",
    description: `A straight price guide to housing pods in South Africa, from ${R(podPriceFrom)} to ${R(podPriceTo)} ex VAT: what each tier includes, and what it quietly leaves out.`,
    datePublished: "2026-09-02",
    dateModified: "2026-11-19",
    keywords: [
      "how much does a housing pod cost",
      "housing pod price South Africa",
      "pod house price South Africa",
      "pod home cost",
      "how much does a pod house cost",
      "prefab pod home price",
    ],
    imageProduct: "apple-cabins",
    readingMinutes: 8,
    body: [
      {
        type: "p",
        text: `There is no single price for a housing pod in South Africa: the cheapest thing sold as a pod and the most expensive one are barely the same product, though they frequently look near-identical in the photographs. The spread is that wide because the market sells three different things under one word.`,
      },
      {
        type: "p",
        text: `This is a guide to telling them apart. Our own range runs from ${R(podPriceFrom)} to ${R(podPriceTo)} ex VAT, so we have skin in the game, and we have used our prices throughout rather than vague ranges. You can check every one of them against the product pages. The structure of the market, though, is the same whoever you buy from.`,
      },

      { type: "h2", text: "The three tiers, and why the price gap is so wide" },
      {
        type: "p",
        text: `Almost every pod on sale in South Africa sits in one of three tiers. The differences between them are not really about quality. They are about **how much of the work is already done** when the truck leaves.`,
      },
      /** The three tier headings used to carry market-wide price bands
       *  (roughly R50 000–R150 000, R200 000–R600 000, R450 000 and up), and
       *  the FAQ below carried a fourth. They were competitors' prices with
       *  nothing behind them — this post's own source list only backs the
       *  conventional building cost — and they contradicted the paragraph
       *  above, which promises the reader our own prices "rather than vague
       *  ranges". Removed 2026-09-17 (T-16). If a band goes back in, it needs
       *  a visible link to where it came from and the date somebody opened
       *  it. Our own catalogue prices, rendered through R(), are not affected:
       *  they come off products.ts. */

      { type: "h3", text: "Tier 1: the insulated shell (a room, and nothing else)" },
      {
        type: "p",
        text: `A weatherproof, insulated room with electrics and nothing else. No bathroom, no kitchen, usually no plumbing at all. You are buying enclosed, comfortable floor area and doing the rest yourself.`,
      },
      {
        type: "img",
        image: { src: "/images/products/folding-homes/interior-shell-empty-v2.jpg", width: 2000, height: 1333, alt: "Empty X-Fold interior with white wall boards, a grey vinyl floor, a steel door, a window and a small DB board on the wall." },
        caption: "Tier 1, as it arrives: an X-Fold with wall boards, floor, door, window and a small DB board, and nothing else.",
      },
      {
        type: "p",
        text: `Our entry here is the [X-Fold](/folding-homes) at ${R(folding)} ex VAT for 15 m². It ships flat, and two people unfold it into a finished room in minutes: four steps, no specialist crew. It comes with upgraded floor beams, EPS insulation and a basic electrical setup: two plug points, a light fitting and a small DB board. It stacks two units high, and it folds back down if you move.`,
      },
      {
        type: "p",
        text: `What it does not have is plumbing. If you want a shower and a toilet, a local installer fits them on site, and that cost is yours. This tier is fair value for a home office, a site office, staff accommodation or a storeroom. It is a poor choice for a granny flat, because the plumbing you add afterwards is the expensive half.`,
      },

      { type: "h3", text: "Tier 2: the self-contained dwelling (bathroom and kitchen already in it)" },
      {
        type: "p",
        text: `A pod somebody can actually live in without using the main house: its own bathroom, its own kitchen, plumbing and electrics installed at the factory. This is what most people picture when they search for a granny pod or a second dwelling for the garden.`,
      },
      {
        type: "img",
        image: { src: "/images/products/expandable-homes/brochure-interior-1.jpg", width: 970, height: 868, alt: "Open-plan living room and kitchen inside an Expandable Home, with a sofa, dining table and wall-mounted air conditioner." },
        caption: "Tier 2: an Expandable Home with its own kitchen and living space.",
      },
      {
        type: "p",
        text: `Our [expandable homes](/expandable-homes) cover this tier, from ${R(expandable6m)} ex VAT for the 37 m² up to ${R(expandable12m)} for 74 m² with up to four bedrooms. Both come with two bedrooms as standard, a bathroom and a kitchen of basic stainless-steel cabinetry and a sink, with no appliances. Every size includes 75 mm EPS insulated walls, vinyl flooring, double-glazed windows and a door.`,
      },
      {
        type: "p",
        text: `The party trick is the deployment: the unit [arrives as one module](/blog/modular-homes-south-africa-explained) on a truck and expands on site within hours, not weeks. For a family adding accommodation to an existing property, this tier is usually the right answer.`,
      },

      { type: "h3", text: "Tier 3: the finished guest unit (built to be let)" },
      {
        type: "p",
        text: `Built to be looked at, and built to be let. Panoramic glazing, premium bathroom fittings, smart-lock entry, finishes chosen so the unit itself is the reason somebody books it. At this tier the pod is a revenue asset rather than a shelter, and it is priced accordingly.`,
      },
      {
        type: "img",
        image: { src: "/images/products/apple-cabins/interior-pod-length.jpg", width: 1200, height: 896, alt: "Inside an Apple Cabin: a bed, walnut kitchenette and armchair along a wall of full-height glass." },
        caption: "Tier 3: an Apple Cabin, finished to be let.",
      },
      {
        type: "p",
        text: `[Apple Cabins](/apple-cabins) start at ${R(apple)} ex VAT for 13 m², wrapped in floor-to-ceiling panoramic glass with luxurious bathroom fittings included in all three sizes and a kitchenette in the two larger ones. They arrive fully assembled and are ready for occupation within hours. [Glamping capsules](/glamping-capsules) start at ${R(capsule)} and run to ${R(podPriceTo)}, with 270° oversized double glazing and the bathroom, its premium fittings, a geyser, multi-layer insulation and intelligent front-door access standard on every model.`,
      },
      {
        type: "p",
        text: `[Nature cabins](/nature-cabins) sit slightly apart at ${R(nature)} ex VAT, not a pod shape at all: 21 m² plus a viewing terrace, 26 m² in total, delivered fully built with a fully fitted bathroom. A kitchen, air conditioning and a water heater are not included in the price.`,
      },

      { type: "h2", text: "The prices, side by side" },
      {
        type: "table",
        caption: "Tiny Homes SA housing pod ranges by price, size and what is fitted",
        head: ["Range", "Size", "From (ex VAT)", "Bathroom", "Kitchen"],
        rows: [
          ["X-Fold", "15 m²", R(folding), "No, add locally", "No"],
          ["Expandable home", "37 – 74 m²", R(expandable), "Yes, every size", "Yes, basic, every size"],
          ["Apple Cabin", "13 – 26.5 m²", R(apple), "Yes, all three sizes", "Kitchenette on the two larger sizes (9 m and 11.8 m)"],
          ["Glamping capsule", "18.6 – 38 m²", R(capsule), "Yes, every model", "Optional extra"],
          ["Nature cabin", "21 m² + terrace", R(nature), "Yes, fully fitted", "Not included"],
        ],
      },
      {
        type: "p",
        text: `All prices exclude VAT. They are for the product only: earthworks, the provision of services and transport to your site are quoted separately.`,
      },
      {
        type: "p",
        text: `You will not find other suppliers' prices in this guide. We cannot check them, they move, and a competitor's figure we have not verified is worth nothing to you. What we can give you is our own price in each tier and the thing that actually separates the tiers, which is the part that decides what you should be paying.`,
      },

      { type: "h2", text: "The costs that are not on the price tag" },
      {
        type: "p",
        text: `A pod price is a factory-gate price almost everywhere in this market. Four things sit outside it, and they are the ones that surprise people:`,
      },
      {
        type: "ul",
        items: [
          `**Transport.** Quoted on distance and site access, not included in any advertised figure. It is not a small line on a long run. Ask for it in writing before you commit.`,
          `**Groundwork.** A level concrete slab or properly levelled precast plinths. Level is the operative word: a pod is a rigid finished box, and a base that is out shows up in the doors and windows. Our guide to [where you can put a housing pod](/blog/where-can-you-put-a-housing-pod) covers the plans, the base, the services and the delivery access.`,
          `**Connections.** Water, sewerage and the tie-in to your DB board. The unit may arrive with plumbing installed, but something still has to connect it to the property.`,
          `**Approval.** Where your municipality requires plans for a second structure, that is a cost and a timeline of its own.`,
        ],
      },
      {
        type: "callout",
        title: "Ask every supplier this one question",
        text: `"What is the total, delivered and standing on my site, ready to connect?" A supplier who will not put that in writing is quoting you a number you cannot compare to anybody else's. We will quote it. Ask on the [quote form](/quote) and we will price the groundwork and delivery alongside the unit.`,
      },

      { type: "h2", text: "How to pick the tier without overbuying" },
      {
        type: "p",
        text: `The mistake that costs the most is buying tier 1 for a tier 2 job. A ${R(folding)} shell looks like an outstanding deal next to a ${R(expandable)} self-contained home, right up until you price a bathroom, a kitchen and the plumbing run to reach them. Retro-fitting those into a finished shell reliably costs more than buying them factory-installed, and the result is never as neat.`,
      },
      {
        type: "p",
        text: `So work backwards from the job, not the budget. **Nobody sleeping in it long-term?** Tier 1 is genuinely enough: a home office, a studio, a site office, a store. **Somebody living in it?** Tier 2, and do not compromise on the bathroom. **Letting it to guests at a nightly rate?** Tier 3, where the finish is the product and the unit pays for itself.`,
      },
      {
        type: "p",
        text: `Whatever tier you land on, go and stand inside one [before you pay a deposit](/blog/before-you-pay-a-deposit-on-a-tiny-home). Small buildings photograph much larger than they measure, and fifteen minutes inside a 15 m² unit tells you something no floor plan will. Ours are on site at our showroom in ${site.showroom.city}, and you can walk in on any weekday between 09:00 and 16:00: [here is how to find it](/contact#viewing).`,
      },
      {
        type: "cta",
        text: `See every range, its price and what is fitted, on one page.`,
        href: "/housing-pods",
        label: "Compare all five pod ranges",
      },
    ],
    faqs: [
      {
        q: "What is the cheapest housing pod in South Africa?",
        a: `The cheapest tier everywhere is the insulated shell: a room with electrics and no plumbing. Ours is the X-Fold at ${R(folding)} ex VAT for a 15 m² insulated, wired room. We do not publish other suppliers' prices because we cannot verify them, but the thing to check is what you are comparing: below the shell tier you are generally looking at an uninsulated timber or nutec structure, which is a different product sold at a different price for a reason.`,
      },
      {
        q: "Do housing pod prices include VAT and delivery?",
        a: "Rarely, and ours do not. Every price on this site excludes VAT, and transport to your site is quoted separately based on distance and access. Always ask a supplier for the delivered, standing-on-site total rather than comparing factory-gate figures.",
      },
      {
        q: "Is a housing pod cheaper than building a room?",
        a: "Usually on time, and often on total cost, but a fair comparison includes the groundwork, connections and transport that conventional building also carries. What a pod reliably beats is the timeline and the disruption: the building work happens in a factory, and the unit is on your property and enclosed in days rather than months.",
      },
    ],
    references: [
      {
        title: "What it costs to build a house in South Africa",
        publisher: "ooba Home Loans",
        url: "https://www.ooba.co.za/resources/cost-to-build-a-house/",
        note: "Background on conventional building costs, which are charged per square metre and vary by province, if you want to set a pod's price against building a room.",
        checked: "2026-10-16",
      },
      {
        title: "Building statistics (Statistical release P5041.1)",
        publisher: "Statistics South Africa",
        url: "https://www.statssa.gov.za/publications/P50411/",
        note: "The official monthly series on building plans passed and completed, if you want the underlying national picture rather than a contractor's estimate.",
      },
    ],
  },

  /* ================================================================ 2 ==== */
  {
    slug: "housing-pod-vs-container-home-vs-wendy-house",
    seoTitle: "Housing Pod vs Container Home vs Wendy House",
    title: "Housing pod vs container home vs wendy house: what is actually different",
    description:
      "Need a wendy house alternative in South Africa? How a housing pod and a container home compare on insulation, size, lifespan, resale and cost.",
    datePublished: "2026-09-02",
    dateModified: "2026-11-19",
    keywords: [
      "housing pod vs container home",
      "container home vs wendy house",
      "pod house vs container",
      "prefab room South Africa",
      "wendy house alternative",
      "backyard room South Africa",
    ],
    imageProduct: "folding-homes",
    readingMinutes: 9,
    body: [
      {
        type: "p",
        text: `If you want another room on your property in South Africa and you do not want to build it brick by brick, you have three realistic options: a factory-built pod, a converted shipping container, or a wendy house. If you have ruled out a wendy house, the first two are the usual candidates. They are often compared on sticker price alone, which leaves out transport, groundwork and connections.`,
      },
      {
        type: "p",
        text: `We sell pods, so read this knowing that. We have tried to be useful rather than flattering, and there is a section below on where a pod is the wrong choice.`,
      },

      { type: "h2", text: "The short version" },
      {
        type: "table",
        caption: "Housing pods, container conversions and wendy houses compared",
        head: ["", "Housing pod", "Container conversion", "Wendy house"],
        rows: [
          ["Typical entry cost", `From ${R(folding)} ex VAT`, "Varies widely with the conversion", "The cheapest of the three"],
          ["Built where", "In a factory, delivered finished", "Converted in a yard, or on site", "Assembled on your site"],
          ["Insulation", "Built in", "Added during conversion", "Often none as standard"],
          ["Shape of the space", "Designed as a room", "Fixed by the container", "Designed as a room"],
          ["Time on your property", "Hours to a few days", "Days", "Days"],
          ["Can it be moved later", "The X-Fold folds down; ask us about the others", "Yes", "Sometimes, with damage"],
        ],
      },

      { type: "h2", text: "Insulation is the whole argument" },
      {
        type: "p",
        text: `Almost every real difference between these three traces back to one thing: whether the walls stop heat, and whether that was designed in or added afterwards.`,
      },
      {
        type: "p",
        text: `A shipping container is a steel box. Steel conducts heat superbly, which is exactly what you do not want in a Gauteng summer or a Free State winter, and an unlined container swings between uninhabitable extremes. Container conversions therefore have to add insulation internally, and doing it properly (with a vapour barrier and a ventilation strategy) is the difference between a comfortable room and a condensation problem. It can absolutely be done well. It also eats the internal dimensions, which were tight to begin with.`,
      },
      {
        type: "p",
        text: `A wendy house, in its common form, has no insulation at all. Timber or nutec panels, a roof, and that is the specification. That is fine for storage and it is why the price is what it is. As a room someone sits in through a February afternoon, it is a compromise most people notice quickly.`,
      },
      {
        type: "p",
        text: `A pod has insulation as part of the panel. Our [X-Fold](/folding-homes) uses EPS-insulated panels; the [expandable homes](/expandable-homes) use 75 mm EPS walls with a polyurethane upgrade available; the [nature cabins](/nature-cabins) and [glamping capsules](/glamping-capsules) use polyurethane and multi-layer insulation respectively. Nothing is added on site, so nothing depends on how carefully somebody lined it afterwards.`,
      },

      { type: "h2", text: "The shape of the space" },
      {
        type: "p",
        text: `A shipping container's width is fixed by the shipping standard, and the internal width after lining is meaningfully less. That constraint is unforgiving in a bathroom or a bedroom where a door has to swing. It also means the layout of a container home is largely decided by the container rather than by you.`,
      },
      {
        type: "img",
        image: { src: "/images/products/expandable-homes/interior-lounge.jpg", width: 1195, height: 896, alt: "Lounge inside an Expandable Home with a grey sofa, white coffee table, dining nook and kitchenette on a wood-look floor." },
        caption: "Inside an Expandable Home, the range that reaches 74 m².",
      },
      {
        type: "p",
        text: `Pods and wendy houses are drawn as rooms first. Our expandable homes reach 74 m² and up to four bedrooms precisely because nothing about the format forces a container's width; the [glamping capsules](/glamping-capsules) put rooms either side of a central bathroom in a way a container cannot.`,
      },
      {
        type: "callout",
        title: "Where a container genuinely wins",
        text: `Containers are engineered to be stacked, craned and shipped, over and over. If the unit will be moved repeatedly, dropped onto rough industrial sites, or must survive handling that would damage anything else, that is what a container is built for and a pod is not.`,
      },

      { type: "h2", text: "How long each one lasts, and what it is worth afterwards" },
      {
        type: "p",
        text: `Be sceptical of lifespan numbers in this market, including anyone's. Too much depends on the site, [the coastal exposure](/blog/prefab-homes-coast-salt-air), the maintenance and the quality of the original build for a single figure to mean much, which is why we do not publish one. What is worth comparing instead is **what fails first**.`,
      },
      {
        type: "ul",
        items: [
          `**Wendy house:** the timber and the fixings, particularly where water gets in at the base. Maintenance is ongoing and non-optional.`,
          `**Container conversion:** rust at the cut edges (every opening cut for a window or door breaks the factory coating) and condensation behind poorly executed lining.`,
          `**Pod:** the finishes and the seals, as with any building. The steel frame is the part least likely to be the problem.`,
        ],
      },
      {
        type: "p",
        text: `On resale, all three can do better than a built room in one specific way: they can leave with you. Our X-Fold folds back down and travels flat, a container lifts out, and a wendy house can sometimes be dismantled. A brick room cannot. If there is any chance you will move, being able to take it with you is worth real money. If you may want to move one of our other units later, ask us before you order.`,
      },

      { type: "h2", text: "Where a pod is the wrong answer" },
      {
        type: "p",
        text: `Three situations where we would tell you to buy something else:`,
      },
      {
        type: "ol",
        items: [
          `**You need storage, not a room.** If nobody will sit in it, insulation and finishes are money spent on nothing. Buy a wendy house.`,
          `**Nothing can reach the site.** Pods arrive whole and have to be lifted or rolled into place. A steep, narrow or overgrown approach can make delivery impossible, and something assembled on site is then the only option. The X-Fold helps a little (it arrives folded flat and unfolds on site), but it still comes off the truck by crane or forklift, so every range needs a way in.`,
          `**Your budget is genuinely fixed below the entry price.** Do not stretch to the cheapest pod by cutting the groundwork or the connections. A well-built wendy house on a proper base beats a pod standing on an inadequate one.`,
        ],
      },

      { type: "h2", text: "The comparison that actually decides it" },
      {
        type: "p",
        text: `Set the sticker prices aside and compare **delivered, standing, connected and usable**. Add transport, groundwork, connections and, for a container, the conversion and lining. That total is the figure furthest from the advertised price, and it is the only one that lets you compare a cheap quote with an expensive one honestly.`,
      },
      {
        type: "p",
        text: `Then go and stand inside all three. Fifteen minutes does more than a week of reading, and it is the step people skip.`,
      },
      {
        type: "p",
        text: `One more check before you buy any of the three: if someone will live or sleep in it, read [whether a wendy house or tiny home needs building plans](/blog/building-approval-south-africa-what-you-need). The answer changes with the use, not the material.`,
      },
      {
        type: "cta",
        text: `Our units are on site at our showroom in ${site.showroom.city}. Walk in any weekday between 09:00 and 16:00, no appointment needed.`,
        href: "/contact#viewing",
        label: "Viewing times and directions",
      },
    ],
    faqs: [
      {
        q: "Is a container home cheaper than a housing pod?",
        a: "A bare, unconverted container can cost less than a pod. A properly converted, insulated and lined container home often does not, because the conversion is where the cost sits. Compare finished, insulated, connected units rather than a bare container against a finished pod.",
      },
      {
        q: "Is a housing pod better than a wendy house?",
        a: `For a room someone occupies, yes: insulation, factory finishing and weatherproofing are built in rather than added. For storage, a wendy house is the sensible buy and a pod is money spent on comfort nobody is there to use. Our X-Fold at ${R(folding)} ex VAT overlaps the premium nutec end of the wendy house market, which is where the two genuinely compete.`,
      },
      {
        q: "I want a wendy house with a bathroom and kitchen. What should I look at?",
        a: `A self-contained unit rather than a standard wendy house, which in its common form is panels and a roof. Our expandable homes arrive with a bathroom and a basic kitchen from ${R(expandable)} ex VAT. The X-Fold, the unit closest to a wendy house in price, carries electrics only, so a local installer fits the shower and toilet. Either way, budget for connecting water and sewerage to the property, and check with your municipality whether you need plans before anyone moves in.`,
      },
      {
        q: "Can you insulate a shipping container properly?",
        a: "Yes, and good converters do. It requires insulation, a vapour barrier and a ventilation strategy, executed carefully. The failure mode is condensation trapped behind the lining. It also costs internal space in a format that has little to spare.",
      },
    ],
    references: [
      {
        title: "SANS 10400: the application of the National Building Regulations",
        publisher: "sans10400.co.za",
        url: "https://www.sans10400.co.za/",
        note: "Plain-language reference on the deemed-to-satisfy standards any of these three structures is measured against once it is a habitable room.",
        checked: "2026-10-16",
      },
      {
        title: "What it costs to build a house in South Africa",
        publisher: "ooba Home Loans",
        url: "https://www.ooba.co.za/resources/cost-to-build-a-house/",
        note: "Context for the conventional-build end of the comparison.",
        checked: "2026-10-16",
      },
    ],
  },

  /* ================================================================ 3 ==== */
  {
    slug: "where-can-you-put-a-housing-pod",
    seoTitle: "Where Can You Put a Housing Pod in SA?",
    title: "Where can you put a housing pod? Plans, foundations and services in South Africa",
    description:
      "Before you put a housing pod on your land: what to ask the municipality, the base it needs, how services reach it, and what can stop a delivery.",
    datePublished: "2026-09-02",
    dateModified: "2026-11-19",
    keywords: [
      "do you need plans for a housing pod",
      "building plans prefab home South Africa",
      "housing pod foundation",
      "tiny home foundations South Africa",
      "second dwelling municipality approval",
      "prefab home site preparation",
    ],
    imageProduct: "expandable-homes",
    leadImage: { src: "/images/products/expandable-homes/scenic-bushveld.jpg", width: 2000, height: 1500, alt: "White Expandable Home on a timber deck in golden bushveld with acacia trees at sunset." },
    readingMinutes: 9,
    body: [
      {
        type: "p",
        text: `The pod is the easy part. Choosing it takes an afternoon. What decides whether the project goes smoothly is the property it lands on, and almost every expensive surprise in this market comes from leaving those questions until after the deposit.`,
      },
      {
        type: "p",
        text: `Four things to settle first, in the order that matters.`,
      },
      {
        type: "callout",
        title: "This is not legal advice",
        text: `Building approval in South Africa is administered locally, and requirements genuinely differ between municipalities. Nothing below replaces a call to your own building control department, and where this article and your municipality disagree, your municipality is right.`,
      },

      { type: "h2", text: "1. Do you need plans for a housing pod?" },
      {
        type: "p",
        text: `Frequently, and your municipality decides, so ask them before you commit to anything.`,
      },
      {
        type: "p",
        text: `Building work in South Africa sits under the National Building Regulations and Building Standards Act, with SANS 10400 setting the deemed-to-satisfy standards, and approval is granted by your local authority. There is a category of minor building work that is treated more lightly, and municipalities also take different views on structures that are relocatable rather than permanent, but how those apply to a second dwelling on your specific stand is a local determination, not something to infer from a forum post.`,
      },
      {
        type: "p",
        text: `Things that commonly matter to a building control department, and are worth having ready when you phone:`,
      },
      {
        type: "ul",
        items: [
          `The **footprint and height** of the unit, and its total floor area.`,
          `**How close to the boundary** you intend to stand it.`,
          `Whether it is a **second dwelling** on a stand that already has a house, and what your zoning permits.`,
          `Whether it will be **connected to municipal services** or run independently.`,
          `Whether it is **fixed or relocatable**, and how it is founded.`,
        ],
      },
      {
        type: "p",
        text: `Two more parties may have a say and are easy to forget: your **body corporate or homeowners' association**, whose rules can be stricter than the municipality's, and your **insurer**, who will want the structure declared. Both are far cheaper to consult before the unit arrives.`,
      },
      {
        type: "p",
        text: `We supply the dimensions and specifications for your submission. What we cannot do is tell you what your municipality will decide. Anybody who promises you that outcome is guessing with your money.`,
      },

      { type: "h2", text: "2. What is it standing on?" },
      {
        type: "p",
        text: `Most units sit on a **level concrete slab** or on **properly levelled precast plinths**. The larger cabins and capsules arrive fully built and are placed onto a prepared foundation. We confirm the exact requirement for your model and site when you order.`,
      },
      {
        type: "img",
        image: { src: "/images/products/folding-homes/exterior-forest-render.jpg", width: 1600, height: 1600, alt: "Render of a grey-panel X-Fold with a white door and window, standing on a level paved base on a lawn." },
        caption: "A render of an X-Fold on a level paved base.",
      },
      {
        type: "p",
        text: `The word doing the work in both of those is level. A pod is a rigid, finished box that arrives square. Stand it on a base that is out and the box does not adjust: the doors bind, the windows stop closing cleanly, and in a unit with panoramic glazing the consequences get expensive. This is the one site error that is genuinely difficult and costly to correct afterwards, because fixing it means lifting the unit off again.`,
      },
      {
        type: "p",
        text: `Two other base questions worth asking early: **what the ground is** (soft, filled or waterlogged ground needs designing for, not hoping about) and **where the water goes**, because a pod placed at the bottom of a slope with nowhere for runoff to drain will find that out in the first serious storm.`,
      },
      {
        type: "p",
        text: `You can prepare the base yourself, use your own contractors, or ask us to quote the turnkey installation: groundwork, plinths, connections, erection and handover.`,
      },

      { type: "h2", text: "3. How do water, sewerage and power reach it?" },
      {
        type: "p",
        text: `A pod is only self-contained once services get to it. What arrives already installed varies by range, and it is worth being precise about, because it changes what your plumber and electrician have to do:`,
      },
      {
        type: "ul",
        items: [
          `[X-Fold](/folding-homes): **electrics only** (two plug points, a light fitting and a small DB board). No plumbing. A bathroom or wet room is fitted by a local installer.`,
          `[Expandable homes](/expandable-homes): **bathroom and factory-installed plumbing and electrical** in every size.`,
          `[Nature cabins](/nature-cabins): a **fully fitted bathroom** as standard. A kitchen, air conditioning and a water heater are not included in the price.`,
          `[Apple Cabins](/apple-cabins): **integrated lighting and plumbing**, with bathroom fittings included in all three sizes.`,
          `[Glamping capsules](/glamping-capsules): **complete plumbing and electrical** with the bathroom, its fittings and a geyser standard on every model.`,
        ],
      },
      {
        type: "p",
        text: `In every case, something still has to connect the unit to the property: a water feed, a sewer or conservancy connection, and a tie-in to your DB board. That work is quoted separately and it is not trivial if the pod is a long way from the house. Our guide to [what a housing pod costs](/blog/housing-pod-cost-south-africa) sets out the costs that are not on the price tag.`,
      },
      {
        type: "p",
        text: `**Off-grid is a real option** across the range: solar, gas geysers and rainwater tanks, sized and quoted for your site. Decide it early rather than retro-fitting: on the units that arrive fitted, the electrical layout is installed at the factory, as is the geyser on the glamping capsules, and specification is much easier to change before the unit is built. Our guide to [taking a tiny home off-grid](/blog/off-grid-tiny-home-south-africa) goes through power, water and sewerage in turn.`,
      },

      { type: "h2", text: "4. Can the delivery actually reach the spot?" },
      {
        type: "p",
        text: `This is the one that stops projects at the gate, and it is checked last far more often than it should be.`,
      },
      {
        type: "p",
        text: `Every range here except the X-Fold arrives as a finished unit that has to be lifted or rolled into its final position. The X-Fold arrives folded flat, but it still comes off the truck by crane or forklift. The truck has to get close enough, and the unit has to travel the last stretch. Things that end deliveries:`,
      },
      {
        type: "ul",
        items: [
          `A **gate or driveway** narrower than the unit: a glamping capsule is up to 3.3 m wide, an expandable home wider still once open.`,
          `**Overhead power or telephone cables** on the approach, or low branches.`,
          `A **slope** the truck cannot hold, or a turning circle it cannot make.`,
          `**Soft ground** after rain, which is how a delivery vehicle ends up needing recovery.`,
          `A **wall, pool or established tree** between the drop point and the final position, with no crane access over it.`,
        ],
      },
      {
        type: "p",
        text: `The fix is free and takes ten minutes: photograph the route in (the street approach, the gate with something in frame for scale, the driveway, and the final position) and send them to us before you order. We would far rather tell you a unit will not fit than deliver one that does not.`,
      },
      {
        type: "p",
        text: `The X-Fold is the exception worth knowing about. It ships flat and unfolds in place, so it can go where nothing else can. On genuinely awkward sites, that alone sometimes decides the range.`,
      },

      { type: "h2", text: "A sensible order of operations" },
      {
        type: "ol",
        items: [
          `Phone your municipality's building control department. Free, and everything else depends on it.`,
          `Check your HOA or body corporate rules, if you have either.`,
          `Photograph the access route and the intended position, and send them to us.`,
          `Settle the base specification for the model you want.`,
          `Confirm where water, sewerage and power will come from, or specify off-grid.`,
          `Get the delivered, standing, connected total in writing.`,
          `Then pay a deposit.`,
        ],
      },
      {
        type: "p",
        text: `Move-in is typically around 90 days from deposit for most units, and on-site setup itself is quick: an X-Fold unfolds in minutes, an expandable home is set up the day it arrives, and cabins and capsules arrive fully built and are placed onto a prepared site. Nearly all of that 90 days is manufacturing, which is exactly why the site questions should be answered while it is happening, not afterwards.`,
      },
      {
        type: "cta",
        text: `Send us your site photographs and we will tell you what will fit before you order anything.`,
        href: "/contact",
        label: "Ask about your site",
      },
    ],
    faqs: [
      {
        q: "Do you need council approval for a prefab home in South Africa?",
        a: "Frequently, and it is decided by your local municipality rather than by a single national rule. Building work falls under the National Building Regulations and Building Standards Act with SANS 10400 setting the standards, but how those apply to a relocatable second dwelling on your particular stand is a local determination. Phone your building control department before you commit. It costs nothing.",
      },
      {
        q: "What foundation does a prefab pod need?",
        a: "Most units sit on a level concrete slab or properly levelled precast plinths, with larger cabins and capsules arriving fully built and placed onto a prepared foundation. Level matters more than mass: the unit arrives square and rigid, and a base that is out shows up immediately in the doors and windows.",
      },
      {
        q: "How long does it take from deposit to move-in?",
        a: "Around 90 days for most units. On-site setup is the quick part: an X-Fold unfolds in minutes, an expandable home is set up the day it arrives, and cabins and capsules arrive fully built and are placed onto a prepared site. The bulk of the time is manufacturing, which is the window in which to sort out plans, groundwork and connections.",
      },
    ],
    references: [
      {
        title: "Plans and minor building work",
        publisher: "sans10400.co.za",
        url: "https://www.sans10400.co.za/minor-building-work/",
        note: "What the regulations treat as minor building work, and where that stops. Your municipality still makes the call on your stand.",
        checked: "2026-10-16",
      },
      {
        title: "National Home Builders Registration Council",
        publisher: "NHBRC",
        url: "https://nhbrc.org.za/",
        note: "The home-warranty regulator. Relevant if a unit is being built for sale as a dwelling, and the place to check owner-builder exemption rules.",
        checked: "2026-10-16",
      },
      {
        title: "Building statistics (Statistical release P5041.1)",
        publisher: "Statistics South Africa",
        url: "https://www.statssa.gov.za/publications/P50411/",
        note: "National data on plans passed, for a sense of how municipal approval volumes actually move.",
      },
    ],
  },
  /* ================================================================ 4 ==== */
  {
    slug: "is-a-prefab-home-cheaper-than-building",
    seoTitle: "Is a Prefab Home Cheaper Than Building?",
    title: "Is a prefab home cheaper than building in South Africa?",
    description:
      "Our own rand-per-square-metre prices against a conventional build in South Africa: when prefab is cheaper than building, and when it costs more.",
    datePublished: "2026-09-02",
    dateModified: "2026-11-21",
    keywords: [
      "is prefab cheaper than building",
      "prefab vs brick house cost South Africa",
      "modular home cost comparison",
      "cost per square metre South Africa",
      "cheaper way to build a house South Africa",
      "prefab home price per square metre",
    ],
    imageProduct: "expandable-homes",
    leadImage: { src: "/images/products/expandable-homes/exterior-deployed-lawn.jpg", width: 2400, height: 1018, alt: "Expandable Home opened out on a lawn, with glass doors and windows along its length." },
    readingMinutes: 9,
    body: [
      {
        type: "p",
        text: `We sell [prefab homes](/), and "prefab is cheaper" is too simple an answer to be useful: it depends entirely on what you put on the other side of the comparison, and there are cases where conventional building genuinely wins.`,
      },
      {
        type: "p",
        text: `The short answer: per square metre ex VAT, our expandable homes land at or below a mid-range conventional build, our premium cabins and capsules sit well above it, and only the bare X-Fold shell is dramatically below. Here are our own numbers, per square metre, against what a conventional build costs. Every price in our table comes off the same price list the product pages use.`,
      },

      { type: "h2", text: "What a conventional build costs per square metre" },
      {
        type: "p",
        text: `There is no single national number, and anyone who gives you one is rounding hard. The 2025 building-cost estimates ooba publishes for each province put most of them in the region of **R10\u00a0000 to R15\u00a0000 per square metre**, so that is the band we use for a mid-range conventional home, with budget builds below that and luxury finishes well above. It varies by province, by finish level, and by how much of the site work is already done.`,
      },
      {
        type: "p",
        text: `Two things to hold on to about that number. It is a **construction** rate: it does not include the land, and it frequently excludes professional fees, municipal connections and site works. And it is an average of an enormous range: the same 40\u00a0m² in the same suburb can differ by a factor of two depending on the specification.`,
      },

      { type: "h2", text: "What our units cost per square metre" },
      {
        type: "table",
        caption: "Tiny Homes SA units by rand per square metre, ex VAT",
        head: ["Unit", "Floor area", "Price ex VAT", "Per m²", "What that buys"],
        rows: [
          ["X-Fold", "15\u00a0m²", R(folding), perM2("folding-homes"), "Insulated shell, electrics only, no plumbing"],
          ["Expandable 37\u00a0m²", "37\u00a0m²", R(expandable6m), perM2("expandable-homes", "b20"), "2 or 3 bedrooms, fitted bathroom, stainless-steel kitchen, no appliances"],
          ["Expandable 74\u00a0m²", "74\u00a0m²", R(expandable12m), perM2("expandable-homes", "b40"), "2 to 4 bedrooms, fitted bathroom, stainless-steel kitchen, no appliances"],
          ["Apple Cabin", "13\u00a0m²", R(apple), perM2("apple-cabins", "apple-5-8"), "Panoramic glass, luxury bathroom fittings"],
          ["Nature Cabin", "21\u00a0m² + terrace", R(nature), perM2("nature-cabins"), "Fitted bathroom, polyurethane insulation, double glazing; kitchen, aircon and water heater not included"],
          ["Glamping Capsule", "18.6\u00a0m²", R(capsule), perM2("glamping-capsules", "capsule-5-85"), "270° glazing, premium bathroom, geyser"],
        ],
      },
      {
        type: "p",
        text: `Read that table carefully and it does not say "prefab is cheaper". It says three different things.`,
      },

      { type: "h3", text: "The shell is dramatically cheaper, because it is a shell" },
      {
        type: "p",
        text: `At ${perM2("folding-homes")} per square metre the [X-Fold](/folding-homes) is a fraction of any conventional rate. It is also a room with two plug points, a light and no plumbing. Compare it to building a bare insulated room, not to building a house, and the comparison is fair. Compare it to [a granny flat](/blog/granny-flat-cost-south-africa) and it is not.`,
      },
      {
        type: "img",
        image: { src: "/images/products/folding-homes/interior-shell-empty.jpg", width: 2000, height: 1333, alt: "Empty X-Fold interior: white wall boards, a vinyl floor, two windows, a steel door, a ceiling light and a small DB board." },
        caption: "The X-Fold shell: two plug points, a light and no plumbing.",
      },

      { type: "h3", text: "The mid-range lands at or below the conventional band" },
      {
        type: "p",
        text: `The [expandable homes](/expandable-homes) run from ${perM2("expandable-homes", "b20")} down to ${perM2("expandable-homes", "b40")} per square metre ex VAT as the size goes up. Ex VAT, both sizes come in under the R10\u00a0000–R15\u00a0000 band a conventional mid-range build is quoted at. ooba does not say whether its figures include VAT; if they do, the 37\u00a0m² sits at the bottom of the band once VAT is added to ours, and the 74\u00a0m² still comes in under it. Either way, they arrive with the bathroom, kitchen and services already installed.`,
      },
      {
        type: "img",
        image: { src: "/images/products/expandable-homes/interior-lounge.jpg", width: 1195, height: 896, alt: "Lounge inside an Expandable Home with a grey sofa, white coffee table, dining nook and kitchenette on a wood-look floor." },
        caption: "An Expandable Home lounge, with the kitchenette at the back.",
      },
      {
        type: "p",
        text: `What tips the balance is [what is inside the number](/blog/what-is-included-in-a-prefab-house-price). That rate already includes 75\u00a0mm EPS insulated walls, vinyl flooring, double glazing, a fitted bathroom and factory-installed plumbing and electrics. A conventional R/m² construction rate is frequently quoted before some of those. Compare like with like and the expandable is usually ahead, by a margin rather than a multiple.`,
      },

      { type: "h3", text: "The premium units cost more per square metre, and should" },
      {
        type: "p",
        text: `An [Apple Cabin](/apple-cabins) at ${perM2("apple-cabins", "apple-5-8")} per square metre or a [glamping capsule](/glamping-capsules) at ${perM2("glamping-capsules", "capsule-5-85")} is well above a mid-range conventional rate. That is not a prefab premium; it is a finish premium. You are buying floor-to-ceiling panoramic glazing, premium bathroom fittings and a unit built to be photographed and let out at a nightly rate.`,
      },
      {
        type: "callout",
        title: "The small-building penalty",
        text: `Rand per square metre rises sharply as buildings get smaller, whichever way you build. A bathroom costs roughly the same whether it sits in 18\u00a0m² or 180\u00a0m², but in the small unit it is a much larger share of the total. This is why a 74\u00a0m² expandable is cheaper per square metre than a 37\u00a0m² one, and why comparing a tiny home's rate to a full house's rate flatters the house.`,
      },

      { type: "h2", text: "Where prefab wins, and it is not mainly price" },
      {
        type: "ul",
        items: [
          `**Time.** Around 90 days from deposit to move-in. On-site setup is quick: an X-Fold unfolds in minutes, an expandable home is set up the day it arrives, and cabins and capsules arrive fully built and are placed onto a prepared site. A conventional build of the same size is a multi-month programme on your property.`,
          `**Price certainty.** You are quoted a figure for a finished unit. Conventional building is quoted on a rate and a scope, and the final number is the one nobody can tell you at the start.`,
          `**Disruption.** The unit is built somewhere else. On your property you need a slab or plinths and the connections, not months of trades and rubble.`,
          `**Relocatability.** Our X-Fold folds back down and travels flat; if you may want to move one of our other units later, ask us before you order. A brick room stays with the property whatever happens next.`,
        ],
      },

      { type: "h2", text: "Where conventional building wins" },
      {
        type: "ol",
        items: [
          `**You want a specific layout.** Prefab is catalogue-shaped. If the space has to fit an awkward site or an exact brief, conventional building does that and a factory unit does not.`,
          `**You are already building.** If contractors are on site for a larger project, adding a room to that scope is often cheaper than a separate delivered unit with its own transport and groundwork.`,
          `**You need bond finance.** More banks will lend against conventional construction than against a prefab structure. We have written it up separately in [can you get a home loan for a prefab home](/blog/prefab-home-finance-south-africa).`,
          `**Access is impossible.** If a truck and crane cannot reach the spot, the delivered-unit model does not work at any price.`,
        ],
      },

      { type: "h2", text: "The comparison that actually decides it" },
      {
        type: "p",
        text: `Compare **delivered, standing, connected and usable**, not sticker against rate. For a prefab that means the unit plus transport, groundwork and service connections. For a conventional build it means construction plus fees, connections and the contingency you will use. Both numbers are larger than the one first quoted, and they are the only two that can honestly sit next to each other.`,
      },
      {
        type: "p",
        text: `Then weigh the things that are not money: how long you are prepared to live with a building site, and how much you value knowing the final figure up front.`,
      },
      {
        type: "cta",
        text: `The quote builder prices a specific unit with your extras in a couple of minutes, so you have a real number to compare a builder's quote against.`,
        href: "/quote",
        label: "Price a unit",
      },
    ],
    faqs: [
      {
        q: "Is prefab always cheaper than brick in South Africa?",
        a: `No. Per square metre ex VAT, our expandable homes land at or below the R10\u00a0000 to R15\u00a0000 per square metre of a mid-range conventional build, our premium cabins and capsules sit well above it, and only the bare X-Fold shell is dramatically below. What prefab reliably beats is the timeline and the price certainty, not always the total.`,
      },
      {
        q: "What is the cheapest way to build a house in South Africa?",
        a: `Compare complete prices rather than rates. The cheapest home we sell is the X-Fold, at ${perM2("folding-homes")} per square metre ex VAT, but it is an insulated room with no plumbing, so it replaces a bare room rather than a house. For a home with its own bathroom and kitchen, our expandable homes run from ${perM2("expandable-homes", "b20")} down to ${perM2("expandable-homes", "b40")} per square metre ex VAT as the size goes up: a bigger building costs less per square metre, whichever way you build, but more in total. Then add what sits outside each price (transport, groundwork and connections for a prefab; fees, connections and contingency for a conventional build), because delivered, standing, connected and usable is the only fair comparison.`,
      },
      {
        q: "What is the cheapest prefab option per square metre?",
        a: `The X-Fold, at ${perM2("folding-homes")} per square metre ex VAT. That figure is low because it is an insulated, wired shell with no plumbing. The fair comparison is a bare room, not a finished home.`,
      },
      {
        q: "Does a prefab home add value to a property?",
        a: "It depends whether it is fixed and approved. A permanently founded, municipally approved second dwelling is treated very differently from a relocatable unit standing on plinths: by valuers, by insurers and by banks. Decide which you are buying before you order, because it affects approval, finance and resale.",
      },
    ],
    references: [
      {
        title: "What it costs to build a house in South Africa",
        publisher: "ooba Home Loans",
        url: "https://www.ooba.co.za/resources/cost-to-build-a-house/",
        note: "Source for the 2025 per-square-metre estimates by province. The R10\u00a0000 to R15\u00a0000 band used throughout this article is our rounding of where most provinces sit, not a figure ooba prints. ooba does not say whether these figures include VAT; our prices are ex VAT.",
        checked: "2026-11-19",
      },
      {
        title: "Building statistics (Statistical release P5041.1)",
        publisher: "Statistics South Africa",
        url: "https://www.statssa.gov.za/publications/P50411/",
        note: "Official monthly building statistics: plans passed and buildings completed, by province and building type.",
      },
      {
        title: "SANS 10400: the application of the National Building Regulations",
        publisher: "sans10400.co.za",
        url: "https://www.sans10400.co.za/",
        note: "The standards a habitable structure is measured against, whichever way it is built.",
        checked: "2026-10-16",
      },
    ],
  },
  /* ================================================================ 5 ==== */
  {
    slug: "granny-flat-cost-south-africa",
    seoTitle: "Granny Flat Cost in SA: Building vs Prefab",
    title: "How much does a granny flat cost in South Africa?",
    // W45 (15 Nov 2026): the answer first in the snippet ("granny flat" 273 impr. at 5.1, 1% CTR).
    description:
      "A cost guide put a mid-range one-bedroom granny flat at R150 000 to R300 000 to build (checked Oct 2026); our 2-bedroom 37 m² prefab is R329 900 ex VAT.",
    datePublished: "2026-09-02",
    dateModified: "2026-11-19",
    keywords: [
      "granny flat cost South Africa",
      "how much does a granny flat cost",
      "second dwelling cost South Africa",
      "backyard cottage cost",
      "granny flat plans South Africa",
      "prefab granny flat price",
    ],
    imageProduct: "expandable-homes",
    leadImage: { src: "/images/products/expandable-homes/exterior-family-evening.jpg", width: 1264, height: 848, alt: "Expandable Home lit up at dusk in a garden clearing, with a lantern-lit dinner table outside." },
    readingMinutes: 9,
    body: [
      {
        type: "p",
        text: `Those numbers are a starting point, not a quote: nobody can price a granny flat for you over the phone. "Granny flat" covers everything from a converted garage to a two-bedroom cottage with its own kitchen, and even a one-bedroom unit built conventionally has a wide spread: the same guide put the full range at R50 000 to over R500 000.`,
      },
      {
        type: "p",
        text: `Here is how to narrow that down to a number you can actually plan around.`,
      },

      { type: "h2", text: "What you are actually buying" },
      {
        type: "p",
        text: `A granny flat (a **second dwelling** or **secondary dwelling** in municipal by-law language) is a self-contained home on a stand that already has one. Self-contained is the operative word: its own bathroom, its own kitchen, its own entrance. Strip any of those out and it is a room, not a dwelling, and both the municipality and your future tenant will treat it differently.`,
      },
      {
        type: "p",
        text: `That definition is what drives the cost. The bathroom and kitchen are the expensive parts, and they cost roughly the same whether the unit is 18 m² or 60 m².`,
      },

      { type: "h2", text: "Conventional build versus a delivered unit" },
      {
        type: "table",
        caption: "Granny flat routes compared on cost, timeline and certainty",
        head: ["", "Conventional build", "Delivered unit"],
        rows: [
          ["Typical outlay", "R150 000 – R300 000 for a mid-range one-bedroom (guide checked Oct 2026)", `From ${R(expandable)} ex VAT`],
          ["Quoted as", "A rate plus a scope", "A price for a finished unit"],
          ["Time on your property", "Months", "Hours to a few days"],
          ["Layout freedom", "Whatever you can draw", "Catalogue sizes"],
          ["Final cost known", "At the end", "Before you order"],
          ["Can it leave with you", "No", "Yes"],
        ],
      },
      {
        type: "p",
        text: `Our [prefab granny flats](/expandable-homes) are the expandable homes, the range people buy for this job. The 37 m² at ${R(expandable6m)} ex VAT is not a bare shell: it has two bedrooms, a bathroom and a kitchen of basic stainless-steel cabinetry and a sink (no appliances), with 75 mm EPS insulated walls, vinyl flooring, double-glazed windows and factory-installed plumbing and electrics; the 74 m² at ${R(expandable12m)} goes up to four bedrooms.`,
      },
      {
        type: "p",
        text: `All of those arrive as one module and expand on site within hours. Where a conventional granny flat means months of trades in the garden, this is a delivery.`,
      },
      {
        type: "callout",
        title: "The number to compare",
        text: `A delivered-unit price is a factory-gate price. Add transport, a level slab or plinths, and the water, sewerage and electrical connections back to the house. A conventional quote usually excludes fees and connections too. Get both to "standing, connected and usable" before you compare them, or you are comparing two different things.`,
      },

      { type: "h2", text: "What the municipality needs from you" },
      {
        type: "p",
        text: `This is the step people skip, and it is the one that can stop the project. A second dwelling touches two separate questions:`,
      },
      {
        type: "ul",
        items: [
          `**Zoning**: does your stand's zoning permit a second dwelling at all? Some do, some allow it only with consent, some do not.`,
          `**Building plans**: municipalities generally require approved plans for a second dwelling, and views differ on relocatable structures. Coverage limits, height and how close to a boundary you may build all come into it.`,
        ],
      },
      {
        type: "p",
        text: `Both are decided by your local authority, not by a national rule and not by us. Phone your building control department before you commit. It is a free call and everything else depends on it. If you are in a complex or estate, [your body corporate or HOA rules](/blog/prefab-homes-on-estates-south-africa) can be stricter than the municipality's. We supply the unit's dimensions and specifications for your submission. There is more detail in [where can you put a housing pod](/blog/where-can-you-put-a-housing-pod), which covers plans, foundations and site access in full.`,
      },

      { type: "h2", text: "Does it pay for itself?" },
      {
        type: "p",
        text: `Often, and that is the real reason so many people ask. Run the arithmetic yourself rather than trusting anyone's headline yield:`,
      },
      {
        type: "ol",
        items: [
          `Find what a comparable self-contained unit actually lets for **in your suburb**, not the city average. Search current listings, not agent estimates.`,
          `Subtract what it costs you to run: rates impact, insurance, maintenance, and the months it stands empty between tenants.`,
          `Divide the total delivered-and-connected cost by the annual net figure. That is your payback in years.`,
          `Ask what the same money does elsewhere over the same period before you commit it to a building.`,
        ],
      },
      {
        type: "p",
        text: `Two honest caveats. Rental income is not guaranteed, and a unit that is not approved is harder to let, harder to insure and harder to sell. And a granny flat put up for family rather than income does not need to pay back at all: the value is that someone has their own front door.`,
      },

      { type: "h2", text: "Which size to choose" },
      {
        type: "ul",
        items: [
          `**A parent, a couple, or a lettable unit**: the 37 m² at ${R(expandable6m)} (two bedrooms, a fitted bathroom and a stainless-steel kitchen without appliances). This is the size most rental demand sits at.`,
          `**A family, or a permanent second home**: the 74 m² at ${R(expandable12m)}, with layouts up to four bedrooms.`,
          `**A guest suite rather than a let**: an [Apple Cabin](/apple-cabins) from ${R(apple)} ex VAT, if the unit is going to be looked at as much as lived in.`,
        ],
      },
      {
        type: "img",
        image: { src: "/images/products/expandable-homes/brochure-dollhouse.jpg", width: 1360, height: 1166, alt: "Cutaway drawing of a two-bedroom Expandable Home showing the bedrooms, bathroom, kitchen and living area." },
        caption: "A two-bedroom Expandable Home, roof off: bedrooms, bathroom, kitchen and living area in one unit.",
      },
      {
        type: "cta",
        text: `See the sizes, what is fitted in each, and what the extras cost.`,
        href: "/expandable-homes",
        label: "Expandable homes",
      },
    ],
    faqs: [
      {
        q: "How much does a granny flat cost in South Africa?",
        a: `Conventionally built, an industry cost guide (checked October 2026) put a mid-range one-bedroom granny flat at R150 000 to R300 000, with budget builds from R50 000 and the top end past R500 000, depending on finishes and scope. As a delivered unit, our expandable homes start at ${R(expandable)} ex VAT for a self-contained 37 m² with two bedrooms, its own bathroom and a basic kitchen. Add transport, groundwork and service connections to either figure.`,
      },
      {
        q: "Do I need council approval for a granny flat?",
        a: "Generally yes, and there are two questions rather than one: whether your zoning permits a second dwelling at all, and whether the structure needs approved building plans. Both are decided by your local municipality. Phone their building control department before ordering anything, and check your HOA or body corporate rules, which can be stricter.",
      },
      {
        q: "What is the cheapest way to build a granny flat in South Africa?",
        a: `Build less, and price it complete. The bathroom and kitchen are the expensive parts and cost roughly the same in 18 m² as in 60 m², so the lowest total comes from the smallest unit that still has both. Conventionally built, an industry cost guide (checked October 2026) put a mid-range one-bedroom granny flat at R150 000 to R300 000; our 37 m² expandable home is ${R(expandable)} ex VAT with two bedrooms, its bathroom and a basic kitchen already in. Add transport, groundwork, connections and plans to either figure before you compare.`,
      },
      {
        q: "Is a prefab granny flat cheaper than building one?",
        a: "Usually on time and on certainty, and often on total cost, by a margin rather than a multiple. Per square metre ex VAT, our expandable homes land at or below the R10 000 to R15 000 per square metre that our [cost comparison](/blog/is-a-prefab-home-cheaper-than-building) uses for a mid-range conventional build; the difference is that our rate already includes insulation, glazing, a fitted bathroom and installed services. Our prices exclude VAT, and the published figures behind that band do not say whether they include it.",
      },
      {
        q: "Can I get a bond for a granny flat?",
        a: "Financing a prefab second dwelling is harder than financing conventional construction, and banks differ sharply on it. We cover which South African banks will and will not lend against a prefab structure in our guide to prefab home finance.",
      },
    ],
    references: [
      {
        title: "Cost of building a 1-bedroom house (granny flat) in South Africa",
        publisher: "Kandua",
        url: "https://kandua.com/cost-guides/cost-of-building-a-1-bedroom-house-granny-flat-in-south-africa",
        note: "Industry cost guide for the conventional-build figures quoted here: R150 000 to R300 000 for a mid-range one-bedroom granny flat, and R50 000 to R500 000+ from budget to luxury. Estimates from a home-services marketplace, not official statistics.",
        checked: "2026-10-16",
      },
      {
        title: "What it costs to build a house in South Africa",
        publisher: "ooba Home Loans",
        url: "https://www.ooba.co.za/resources/cost-to-build-a-house/",
        note: "Cross-check on conventional rand-per-square-metre rates.",
        checked: "2026-10-16",
      },
      {
        title: "Plans and minor building work",
        publisher: "sans10400.co.za",
        url: "https://www.sans10400.co.za/minor-building-work/",
        note: "Background on when building plan approval is required. Your municipality makes the final call.",
        checked: "2026-10-16",
      },
    ],
  },

  /* ================================================================ 6 ==== */
  {
    slug: "prefab-home-finance-south-africa",
    seoTitle: "Can You Get a Home Loan for a Prefab Home?",
    title: "Can you get a home loan for a prefab home in South Africa?",
    description:
      "Which South African banks will bond a prefab home and which will not, the conditions FNB and Nedbank attach, and what works when a bond does not.",
    datePublished: "2026-09-02",
    dateModified: "2026-11-16",
    keywords: [
      "home loan prefab house South Africa",
      "bond for prefab home",
      "finance a modular home South Africa",
      "can you get a mortgage on a prefab house",
      "prefab home finance",
      "tiny home finance South Africa",
    ],
    imageProduct: "nature-cabins",
    leadImage: { src: "/images/products/nature-cabins/exterior-timber-render.jpg", width: 2400, height: 1018, alt: "Render of a Nature Cabin with an arched timber gable and glass front in a misty mountain meadow." },
    readingMinutes: 8,
    body: [
      {
        type: "p",
        text: `Settle this before you choose a unit. Plainly: **a conventional bond on a prefabricated home is harder to get in South Africa than a bond on a brick house, and some major banks will not do it at all.**`,
      },
      {
        type: "p",
        text: `That is not a reason to walk away. It is a reason to sort the money out before you fall in love with a unit.`,
      },

      { type: "h2", text: "Where the banks stand" },
      {
        type: "p",
        text: `According to bond originator ooba, which places home loans across all the major South African lenders, the positions differ sharply:`,
      },
      {
        type: "table",
        caption: "South African bank positions on bonding a prefabricated home",
        head: ["Bank", "Position", "What that means in practice"],
        rows: [
          ["Standard Bank", "Not currently bonding prefab", "Reported as falling outside their acceptable security requirements"],
          ["Absa", "Not currently bonding prefab", "Same position: outside acceptable security"],
          ["FNB", "Open, with conditions", "The home must be fixed to a foundation and comply with the National Building Regulations"],
          ["Nedbank", "Open, structured differently", "Land and unit assessed separately; land financing reported to require a 50% deposit"],
        ],
      },
      {
        type: "p",
        text: `Bank policy changes, and these are reported positions rather than a quote. Confirm directly with the bank or a bond originator before you plan around any of it. But the shape of the answer has been stable for a while, and it tells you what matters.`,
      },

      { type: "h2", text: "What the lenders are actually worried about" },
      {
        type: "p",
        text: `A bond is secured against something the bank could sell if you stopped paying. That security logic explains every condition above:`,
      },
      {
        type: "ul",
        items: [
          `**Is it fixed, or can it be driven away?** A structure that can be lifted onto a truck is weak security. This is why FNB's condition is a fixed foundation: it is the difference between a building and a large movable asset.`,
          `**Is it approved?** Compliance with the National Building Regulations is what makes it a lawful permanent structure. An unapproved building is a liability on a valuation, not an asset.`,
          `**Will it hold value?** Bonds run for twenty years. The lender is asking what the structure is worth in year fifteen, and there is thinner resale data for prefab than for brick.`,
        ],
      },
      {
        type: "callout",
        title: "The decision this forces you to make early",
        text: `Fixed and approved, or relocatable? Fixed-and-approved opens the widest finance options and behaves like property for valuation and resale. Relocatable keeps the flexibility to take the unit with you, but narrows finance sharply. Both are legitimate. Just decide before you order, because the foundation specification follows from it.`,
      },

      { type: "h2", text: "The routes that work when a bond does not" },
      {
        type: "ol",
        items: [
          `**Third-party finance.** ${site.finance}. This is the route we point buyers to. The provider we refer them to finances the unit as a movable asset rather than as property, broadly the same lending category as a truck or earthmoving equipment, which is why it works where a bond does not. The term is typically around five years, against the twenty years or more of a bond. That term, far more than the rate, is what sets the instalment: [what five years does to the monthly figure](/blog/rent-to-own-tiny-home-south-africa) is worth understanding before you choose a unit. You will need a valid SA ID or passport, your latest three months' bank statements, payslips or proof of income and a good credit record; a deposit may be required depending on the unit.`,
          `**Access bond or further advance.** If you already own property with equity, drawing against an existing bond is often the cheapest money available, and the bank is lending against the house it already holds, not against the new unit.`,
          `**Personal or unsecured lending.** Faster and less fussy about what you buy, but the interest rate reflects that. Realistic for the lower end of the range rather than a glamping capsule.`,
          `**Cash, in stages.** Uncommon with conventional building, but a genuine option here: the units are discrete products with published prices, so buying a smaller one now and a second later is a real plan rather than a fantasy. An [X-Fold](/folding-homes) at ${R(folding)} ex VAT is a very different funding problem from a [glamping capsule](/glamping-capsules) at ${R(capsule)} ex VAT.`,
        ],
      },

      { type: "h2", text: "How to prepare, in order" },
      {
        type: "ol",
        items: [
          `Decide fixed-and-approved versus relocatable. Everything else follows.`,
          `Talk to your municipality about approval for the structure you have in mind.`,
          `Speak to a bond originator or your own bank **before** [paying a deposit](/blog/before-you-pay-a-deposit-on-a-tiny-home), and ask specifically about a prefabricated structure, not about "a home".`,
          `Get the total delivered, standing and connected cost in writing, since that is what has to be funded, not the unit price.`,
          `Then ask us about the third-party finance option if a bond is not going to work.`,
        ],
      },
      {
        type: "p",
        text: `One thing to be clear about on our side: finance is provided by an outside provider and approval is their decision, never ours. A home is either paid for in full or financed by that provider, subject to credit approval.`,
      },
      {
        type: "p",
        text: `If the finance answer pushes you toward a smaller unit than you hoped for, that is worth knowing before you shop rather than after. The [expandable homes](/expandable-homes) from ${R(expandable)} ex VAT are the cheapest genuinely self-contained option, and the full range with prices sits on the [housing pods page](/housing-pods).`,
      },
      {
        type: "cta",
        text: `Price the unit you want first: the finance conversation is much shorter when you know the number.`,
        href: "/quote",
        label: "Get an instant quote",
      },
    ],
    faqs: [
      {
        q: "Will a South African bank give me a bond on a prefab home?",
        a: "Some will and some will not. Standard Bank and Absa have been reported as not currently bonding prefabricated structures, as they fall outside their acceptable security requirements. FNB is open to it where the home is fixed to a foundation and complies with the National Building Regulations, and Nedbank assesses the land and the unit separately, with a reported 50% deposit requirement on the land. Confirm current policy with the bank or a bond originator.",
      },
      {
        q: "Why is it harder to finance a prefab home?",
        a: "Because a bond is secured against something the bank could sell. A structure that can be lifted onto a truck is weaker security than a brick house, and there is less resale data to value it against over a twenty-year term. Fixing the unit to a permanent foundation and getting it approved addresses most of that concern.",
      },
      {
        q: "Can you get a home loan for a mobile home?",
        a: "Not usually while it can still be moved. A bond is secured against something the bank could sell, and a unit that can be lifted onto a truck is weak security. FNB has been reported as open to bonding a prefab home, on condition that it is fixed to a foundation and complies with the National Building Regulations. If the unit will stay movable, one route that works is finance through a third-party provider, subject to credit approval, which finances it as a movable asset rather than as property.",
      },
      {
        q: "How can I finance a tiny home if I cannot get a bond?",
        a: `${site.finance}. Beyond that, an access bond or further advance against property you already own is usually the cheapest option, and unsecured lending works at the lower end of the range. Ask us when you request a quote and we will point you at the provider.`,
      },
      {
        q: "Do you offer rent-to-own or in-house finance?",
        a: "No. We are not a registered financial institution, so there is no in-house financing, rent-to-own or instalment arrangement here. A home is either paid for in full or financed by an outside provider, subject to that provider's credit approval.",
      },
      {
        q: "Does the unit need approved plans to be financed?",
        a: "For FNB it is explicit: the home must comply with the National Building Regulations and be fixed to a foundation. More broadly, an approved permanent structure is treated as property while an unapproved one is a problem on a valuation, so approval helps with finance, insurance and resale alike.",
      },
    ],
    references: [
      {
        title: "Prefab homes: will the bank grant you a bond?",
        publisher: "ooba Home Loans",
        url: "https://www.ooba.co.za/resources/prefab-homes/",
        note: "Source for every bank position quoted in this article, including the FNB foundation and National Building Regulations conditions and the Nedbank land-deposit structure.",
        checked: "2026-10-16",
      },
      {
        title: "SANS 10400: the application of the National Building Regulations",
        publisher: "sans10400.co.za",
        url: "https://www.sans10400.co.za/",
        note: "The standards FNB's compliance condition refers to.",
        checked: "2026-10-16",
      },
      {
        title: "National Home Builders Registration Council",
        publisher: "NHBRC",
        url: "https://nhbrc.org.za/",
        note: "Home-warranty registration, which lenders may ask about on a new dwelling.",
        checked: "2026-10-16",
      },
    ],
  },
  /* ================================================================ 7 ==== */
  {
    slug: "start-a-glamping-business-south-africa",
    seoTitle: "Starting a Glamping Business in South Africa",
    title: "Starting a glamping business in South Africa: what the units cost",
    description:
      "Unit costs, what is standard versus an extra, and the occupancy arithmetic that decides whether a glamping business in South Africa actually pays.",
    datePublished: "2026-09-02",
    dateModified: "2026-11-19",
    keywords: [
      "start a glamping business South Africa",
      "glamping business setup cost",
      "glamping pods for sale South Africa",
      "eco lodge accommodation units",
      "Airbnb cabin investment South Africa",
      "glamping site startup",
    ],
    imageProduct: "glamping-capsules",
    readingMinutes: 10,
    body: [
      {
        type: "p",
        text: `The units in this guide start at ${R(apple)} ex VAT (Apple Cabin), and the price table is below. First, the market: glamping is a growing accommodation category in South Africa. Market research updated in June 2026 puts the local glamping market at **USD 28.1 million in 2025, forecast to reach USD 76.5 million by 2034**, a compound growth rate above 11%.`,
      },
      {
        type: "p",
        text: `That is the encouraging half. Here is the other half, and the reason to read the arithmetic before the brochure: national accommodation occupancy was reported at **43.9% in July 2026**, up from 40.6% in June. Your units stand empty more nights than they are let. Any plan that assumes otherwise is not a plan.`,
      },

      { type: "h2", text: "What the units cost" },
      {
        type: "table",
        caption: "Tiny Homes SA accommodation units for a glamping or lodge operation",
        head: ["Unit", "From (ex VAT)", "Size", "Standard inclusions", "Suits"],
        rows: [
          ["Apple Cabin", R(apple), "13 – 26.5 m²", "Luxury bathroom fittings in all sizes; kitchenette on the 9 m and 11.8 m models", "Entry to the premium end; strong photography"],
          ["Glamping Capsule", R(capsule), "18.6 – 38 m²", "Bathroom + premium fittings, geyser, insulation, smart entry", "Flagship units where the room is the reason for the booking"],
          ["Nature Cabin", R(nature), "21 m² + terrace", "Fully fitted bathroom; kitchen, air conditioning and water heater not included", "Extra rooms for a lodge or guest farm, delivered fully built"],
        ],
      },
      {
        type: "p",
        text: `A note on the [glamping capsules](/glamping-capsules): the bathroom, its premium fittings, a geyser, multi-layer insulation, plumbing and electrics, lighting and intelligent front-door access are standard on every model. The **kitchen and air conditioning are extras**. For a glamping operation that is usually the right way round (many sites feed guests centrally and do not want a kitchen in every unit), but price it deliberately rather than assuming.`,
      },
      /* The supplier's old two-size floor-plan sheet sat here until the 13 Nov
         2026 reader review: its 27.2 and 36.8 m² labels are the pre-July 2026
         8.5 m and 11.5 m × 3.2 m capsules, replaced when the owner's price
         spreadsheet set the current range (site ea42e28, 16 Jul 2026). This is
         the current 9.5 m plan the configurator shows, sizes from products.ts. */
      {
        type: "img",
        image: { src: "/images/products/glamping-capsules/plans/capsule-9-5.svg", width: 2056, height: 976, alt: "Floor plan of the 9.5 m Glamping Capsule: two bedrooms with double beds at either end, separated by a central bathroom with a shower, toilet, washbasin and a utility cupboard." },
        caption: `The 9.5 m Glamping Capsule, 30.4 m², ${R(variantPrice("glamping-capsules", "capsule-8-5"))} ex VAT: two bedrooms either side of a central bathroom. The range runs from the 18.6 m² entry capsule at ${R(capsule)} up to the largest, the 38 m² Space D7.`,
      },
      {
        type: "p",
        text: `[Apple Cabins](/apple-cabins) from ${R(apple)} ex VAT are the lower-capital entry, with panoramic glazing and luxury bathroom fittings in all three sizes. [Nature cabins](/nature-cabins) at ${R(nature)} are timber-look cabins with a viewing terrace and a fully fitted bathroom, delivered fully built. A kitchen, air conditioning and a water heater are not included in the price.`,
      },

      { type: "h2", text: "The costs that are not the unit" },
      {
        type: "p",
        text: `Unit price is the part everyone budgets. These are the parts that surprise operators:`,
      },
      {
        type: "ul",
        items: [
          `**Transport to site**, quoted on distance and access, and glamping sites are, by definition, usually not next to a main road.`,
          `**Groundwork**: a level slab or properly levelled plinths, per unit, plus decking and paths.`,
          `**Services**: water, sewerage or a treatment solution, and power to each unit. On remote sites this is frequently the largest line after the units themselves.`,
          `**Approval and land use**: tourist accommodation is a land-use question as much as a building one, and a rural stand may need consent for the use, not just plans for the structure.`,
          `**Everything a guest touches**: linen, furniture, fittings, a booking system, signage, insurance, staff.`,
        ],
      },
      {
        type: "callout",
        title: "Build the model on the units you can fund now",
        text: `Occupancy of 43.9% nationally in July 2026 means the difference between three units and six is not a doubling of profit. It is a doubling of fixed cost against a market that may not fill either. Starting with a couple of units lets you learn your real occupancy and rate before you add more, and it is the cheaper mistake if the location turns out not to work.`,
      },

      { type: "h2", text: "The arithmetic that decides it" },
      {
        type: "ol",
        items: [
          `**Find the real nightly rate** for comparable units within an hour of your site. Current live listings, not aspiration.`,
          `**Choose an occupancy you can defend.** Start below the national figure for a new, unknown site with no reviews. Model 30%, 40% and 50% and see which of them still works.`,
          `**Subtract the running cost**: cleaning and linen per stay, platform commission, power and water, maintenance, insurance, staff.`,
          `**Divide total setup (units, transport, groundwork, services, fit-out) by annual net.** That is payback in years.`,
          `**Then ask what happens in a bad year.** A site that only works at 55% occupancy is a site that fails in its first winter.`,
        ],
      },
      {
        type: "p",
        text: `We can tell you exactly what a unit costs, delivered. We cannot tell you what it will earn, and any supplier who offers you a yield figure for your site is guessing with your money.`,
      },

      { type: "h2", text: "What makes a unit book" },
      {
        type: "img",
        image: { src: "/images/products/glamping-capsules/interior-bed-bushveld-view.jpg", width: 1200, height: 896, alt: "Double bed inside a Glamping Capsule facing black-framed panoramic glass over golden bushveld grass." },
      },
      {
        type: "p",
        text: `The reason this category grew is that the accommodation itself became the product. A guest chooses a pod over a perfectly good hotel room because it photographs unlike anything else and because it puts them somewhere a hotel cannot. Practically, that means:`,
      },
      {
        type: "ul",
        items: [
          `**The view through the glass is the product.** 270° glazing pointed at a parking area is money wasted. Site the units for the outlook before anything else.`,
          `**Separation matters more than size.** Guests pay for privacy. Units in a row facing each other undo the thing they came for.`,
          `**Year-round comfort protects the rate.** Insulation, glazing and heating are what let you charge in July as well as December. Air conditioning is an extra on the capsules. For a commercial site it is rarely optional.`,
          `**Delivery speed is revenue.** Capsules and Apple Cabins arrive fully built and are ready within hours to days on a prepared site, so the site is not closed for a construction season.`,
        ],
      },
      {
        type: "cta",
        text: `Planning several units for a glamping or lodge operation? Send us your company name, what the units will be used for, where they will go and how many you need.`,
        href: "/contact#business",
        label: "Send a business enquiry",
      },
    ],
    faqs: [
      {
        q: "How much does it cost to start a glamping business in South Africa?",
        a: `The units are the biggest single line: Apple Cabins from ${R(apple)} ex VAT, glamping capsules from ${R(capsule)}, nature cabins at ${R(nature)}. On top of that budget transport, a level base per unit, water, sewerage and power to each site, decking and paths, and full guest fit-out. Land use and building approval are separate again.`,
      },
      {
        q: "Which unit is best for a glamping site?",
        a: "Glamping capsules where the unit itself is the reason for the booking and you want the highest nightly rate; Apple Cabins where you want the premium look at lower capital per key; nature cabins where you want a timber-look cabin with its own viewing terrace, delivered fully built (a kitchen, air conditioning and a water heater are not included in its price).",
      },
      {
        q: "What occupancy should I plan for?",
        a: "National accommodation occupancy was reported at 43.9% in July 2026 and 40.6% in June. A new site with no reviews should model below that and check the plan still works at 30%. Any model that only breaks even above 50% is fragile.",
      },
      {
        q: "Do glamping units need building plans?",
        a: "Usually, and tourist accommodation raises a land-use question as well: a rural stand may need consent for the use itself, not just plans for the structures. Both are decided by your local municipality, so speak to them before committing to a layout.",
      },
    ],
    references: [
      {
        title: "South Africa glamping market size, share and forecast",
        publisher: "IMARC Group",
        url: "https://www.imarcgroup.com/south-africa-glamping-market",
        note: "Source for the market size: USD 28.1m in 2025, forecast USD 76.5m by 2034, an 11.42% CAGR over 2026 to 2034 (page last updated 12 June 2026).",
        checked: "2026-10-16",
      },
      {
        title: "South Africa accommodation occupancy rate",
        publisher: "CEIC Data",
        url: "https://www.ceicdata.com/en/south-africa/accommodation-statistics/accommodation-occupancy-rate",
        note: "Source for the national occupancy figures, which CEIC takes from Statistics South Africa: 43.9% for July 2026 and 40.6% for June 2026.",
        checked: "2026-10-16",
      },
      {
        title: "Tourism statistics",
        publisher: "Statistics South Africa",
        url: "https://www.statssa.gov.za/?cat=36",
        note: "Official tourist accommodation and tourism releases: the primary data behind occupancy and income figures.",
      },
    ],
  },

  /* ================================================================ 8 ==== */
  {
    slug: "off-grid-tiny-home-south-africa",
    seoTitle: "Off-Grid Tiny Homes in South Africa",
    title: "Taking a tiny home off-grid in South Africa: power, water and sewerage",
    description:
      "What running a prefab home off-grid involves (solar sizing, water supply, waste treatment) and the decisions to make before the unit is built.",
    datePublished: "2026-09-02",
    dateModified: "2026-11-19",
    keywords: [
      "off grid tiny home South Africa",
      "off grid cabin South Africa",
      "solar power tiny house",
      "off grid water sewerage South Africa",
      "self sufficient prefab home",
      "off grid living South Africa",
    ],
    imageProduct: "nature-cabins",
    leadImage: { src: "/images/products/nature-cabins/exterior-timber-render.jpg", width: 2400, height: 1018, alt: "Render of a Nature Cabin with an arched timber gable and glass front in a misty mountain meadow." },
    readingMinutes: 9,
    body: [
      {
        type: "p",
        text: `Off-grid is not one decision. It is three (power, water and waste), and they are independent. Plenty of South African sites are off-grid for electricity and on municipal water, or on borehole water with a grid connection. Working out which of the three you actually need is the first job, and it changes what the unit has to be.`,
      },
      {
        type: "p",
        text: `The whole range can be paired with solar power, gas geysers and rainwater tanks, sized and quoted for your model and site. What follows is what to think about before you ask for that quote.`,
      },

      { type: "h2", text: "Power" },
      {
        type: "p",
        text: `Solar sizing is driven by what you run, not by the size of the building. The pattern that catches people out is that the everyday loads (a fridge running all day, a geyser element, a kettle) dominate, while lights barely register.`,
      },
      {
        type: "ul",
        items: [
          `**Water heating is the biggest single load.** An electric geyser element will size your entire system on its own. Moving hot water to gas, or to a heat pump, changes the economics of everything downstream.`,
          `**The fridge sets the overnight battery.** It is the load that never stops, so it determines how much storage you need to get to morning.`,
          `**Heating and cooling are seasonal spikes.** Air conditioning in a Limpopo February is a different system from the one that covers a mild spring.`,
          `**Winter is the design case.** Size on the worst month, not the average, or the system that works in November fails in June.`,
        ],
      },
      {
        type: "p",
        text: `Insulation is the cheapest energy decision you will make, because a unit that holds its temperature needs less of everything else. The [expandable homes](/expandable-homes) come with 75 mm EPS insulated walls and offer a polyurethane upgrade; the [nature cabins](/nature-cabins) use polyurethane-insulated walls; the [glamping capsules](/glamping-capsules) use multi-layer thermal insulation, with a 100 mm polyurethane upgrade on the Space range. Double glazing is standard across the fitted ranges.`,
      },

      { type: "h2", text: "Water" },
      {
        type: "p",
        text: `Three sources, usually in combination: **municipal**, **borehole** and **rainwater**. Rainwater is the one people over-estimate: a roof the size of a tiny home's collects far less than intuition suggests, and South African rainfall is seasonal almost everywhere, so tank capacity has to carry the dry months, not the average.`,
      },
      {
        type: "ul",
        items: [
          `Work out the **dry-season gap**, not the annual total. That gap sizes the tank.`,
          `Borehole water needs **testing and usually treatment** before anyone drinks it, and the pump is an electrical load your solar system has to carry.`,
          `**Pressure** matters for how the unit feels to live in. A gravity-fed tank behaves very differently from a pumped supply at a shower head.`,
        ],
      },

      { type: "h2", text: "Sewerage" },
      {
        type: "p",
        text: `The least glamorous decision and the one most likely to be regulated. Where there is no municipal connection the options run from conservancy tanks (sealed, pumped out periodically) through septic-and-soakaway to package treatment plants, and which are permitted depends on your soil, your water table, the site's proximity to watercourses and your local authority's rules.`,
      },
      {
        type: "p",
        text: `Get this specified early. It is a civil works job on your site rather than something the unit arrives with, and it has a way of costing more than people budget.`,
      },
      {
        type: "callout",
        title: "Decide before the unit is built, not after",
        text: `On the ranges that arrive fitted, the electrical layout is installed at the factory, as is the geyser on the glamping capsules. Changing the specification before it is built is a conversation; changing it after delivery is a retrofit into a finished, insulated unit. Off-grid intentions belong on the order, not on the snag list.`,
      },

      { type: "h2", text: "What arrives ready, and what does not" },
      {
        type: "ul",
        items: [
          `[X-Fold](/folding-homes): electrics only (two plug points, a light fitting and a small DB board). **No plumbing.** The blankest canvas here, and the cheapest to adapt.`,
          `[Expandable homes](/expandable-homes): bathroom with factory-installed plumbing and electrical in every size.`,
          `[Apple Cabins](/apple-cabins): integrated lighting and plumbing, bathroom fittings in all three sizes.`,
          `[Glamping capsules](/glamping-capsules): complete plumbing and electrics, bathroom and geyser standard on every model.`,
          `[Nature cabins](/nature-cabins): a fully fitted bathroom as standard. A kitchen, air conditioning and a water heater are not included in the price.`,
        ],
      },
      {
        type: "p",
        text: `In every case the unit arrives ready to be connected to something. Solar, gas geysers and rainwater tanks are sized and quoted for your site rather than sold as a standard package, because a Karoo farm and a coastal plot are not the same problem.`,
      },

      { type: "h2", text: "A sensible order" },
      {
        type: "ol",
        items: [
          `Decide which of power, water and waste are genuinely off-grid on your site.`,
          `List your real electrical loads, honestly, including the fridge and any water heating.`,
          `Settle water heating first: it moves the solar sizing more than anything else.`,
          `Ask the municipality what sewerage solutions are permitted where you are.`,
          `Then choose the unit, and put the off-grid specification on the order.`,
        ],
      },
      {
        type: "cta",
        text: `Tell us the site and the loads and we will size and quote the off-grid setup with the unit.`,
        href: "/contact",
        label: "Ask about your site",
      },
    ],
    faqs: [
      {
        q: "Can a prefab tiny home run completely off-grid?",
        a: "Yes. The range is designed to pair with solar power, gas geysers and rainwater tanks, sized and quoted for your model and site. Power, water and sewerage are three separate decisions, and many sites are off-grid for only one or two of them.",
      },
      {
        q: "What is the biggest electrical load in an off-grid tiny home?",
        a: "Water heating, by a wide margin. An electric geyser element will size the whole system on its own. Moving hot water to gas changes the economics of everything downstream. The fridge is second, because it runs continuously and therefore sets your overnight battery capacity.",
      },
      {
        q: "Is rainwater enough for a tiny home in South Africa?",
        a: "Rarely on its own. A small roof collects less than people expect, and rainfall here is seasonal almost everywhere, so tanks have to carry the dry months rather than the annual average. Most off-grid sites combine rainwater with a borehole or a municipal connection.",
      },
      {
        q: "Which unit is easiest to set up off-grid?",
        a: "The X-Fold is the blankest canvas because it arrives with electrics only and no plumbing, so nothing has to be undone. The nature cabin is the opposite: it arrives fully built with its bathroom fitted, which means the off-grid specification needs to be agreed before it is built rather than retrofitted after.",
      },
    ],
    references: [
      {
        title: "SANS 10400: the application of the National Building Regulations",
        publisher: "sans10400.co.za",
        url: "https://www.sans10400.co.za/",
        note: "Includes the parts covering drainage, non-water-borne sanitation and energy usage in buildings, which govern what off-grid solutions are permitted.",
        checked: "2026-10-16",
      },
      {
        title: "Plans and minor building work",
        publisher: "sans10400.co.za",
        url: "https://www.sans10400.co.za/minor-building-work/",
        note: "Background on approval: anything you build needs plans unless it counts as minor building work, and even minor building work needs your local authority's permission before you start.",
        checked: "2026-10-16",
      },
    ],
  },

  /* ================================================================ 9 ==== */
  {
    slug: "staff-accommodation-units-south-africa",
    // Was "Staff Accommodation Units in South Africa" until 14 Nov 2026: the
    // new /staff-accommodation page now carries that commercial search, so the
    // guide's title leads with what it answers (the cost) to avoid two pages
    // with one title (T-109). "& Site Offices" came off on 15 Nov 2026: the
    // new /site-offices page carries that commercial search (W13), and this
    // guide links to it from its "Site offices" section.
    seoTitle: "Staff Accommodation Unit Costs in South Africa",
    title: "Staff quarters and accommodation units: what each one costs",
    description:
      "Staff quarters on a farm, mine or building site in South Africa: unit prices, what comes wired or plumbed, and the ablution question that sets the budget.",
    datePublished: "2026-09-02",
    dateModified: "2026-11-17",
    keywords: [
      "staff accommodation units South Africa",
      "farm worker housing South Africa",
      "construction site accommodation",
      "mine accommodation units",
      "prefab staff housing cost",
    ],
    imageProduct: "folding-homes",
    leadImage: { src: "/images/products/folding-homes/site-installations-aerial.jpg", width: 2000, height: 1116, alt: "Render of rows of white X-Fold units on a cleared site in dry bushveld, seen from above." },
    readingMinutes: 8,
    body: [
      {
        type: "p",
        text: `Housing staff on a farm, a mine or a construction site is a different purchase from buying a home. The unit matters less than the cost per bed, how fast it can be standing, and whether it can move to the next site when this one finishes.`,
      },
      {
        type: "p",
        text: `Here is how the range prices out for that job.`,
      },

      { type: "h2", text: "The two units that suit staff housing" },
      {
        type: "table",
        caption: "Units for staff accommodation and site offices",
        head: ["", "X-Fold", "Expandable home"],
        rows: [
          ["From (ex VAT)", R(folding), R(expandable)],
          ["Floor area", "15 m²", "37 – 74 m²"],
          ["Plumbing", "None: shared ablutions or local fit-out", "Bathroom and services installed"],
          ["Electrics", "2 plugs, light, small DB board", "Full installation"],
          ["Setup", "Unfolds in minutes, 2 people", "Expands on site within hours"],
          ["Stackable", "Two units high", "No"],
          ["Relocatable", "Folds down and moves", "Ask us before you order"],
        ],
      },
      {
        type: "p",
        text: `For volume deployment the [X-Fold](/folding-homes) at ${R(folding)} ex VAT is the workhorse. It ships flat (which matters when you are moving twenty of them) and two people unfold it in minutes with no specialist crew. It carries upgraded floor beams, EPS insulation and a basic electrical setup, and it stacks two high where ground space is tight.`,
      },
      {
        type: "img",
        image: { src: "/images/products/folding-homes/folding-mechanism.png", width: 1600, height: 1421, alt: "X-Fold half-folded, its hinged wall panels opening in an X shape." },
        caption: "The X-Fold half-folded. Several stack flat on one truck, and the hinged walls open out on site.",
      },
      {
        type: "p",
        text: `The [expandable homes](/expandable-homes) from ${R(expandable)} are the answer where staff need self-contained accommodation rather than a room: two bedrooms, a bathroom, a basic kitchen and installed services in every size. The 74 m² suits family accommodation or a supervisor's unit.`,
      },

      { type: "h2", text: "The ablution question decides your budget" },
      {
        type: "p",
        text: `This is the decision that moves the number more than anything else, and it is worth making before you count units.`,
      },
      {
        type: "p",
        text: `The X-Fold arrives **wired but not plumbed**. That is deliberate and it is what keeps the price where it is. It gives you two routes: a **shared ablution block** serving several units, or a local installer fitting a wet room into each. Shared blocks are usually cheaper per bed once you house more than a few people, and they concentrate the plumbing into one civil job rather than twenty. Per-unit fit-out buys privacy and suits family or supervisor accommodation.`,
      },
      {
        type: "img",
        image: { src: "/images/products/folding-homes/interior-shell-empty-v2.jpg", width: 2000, height: 1333, alt: "Empty X-Fold interior with white wall boards, a vinyl floor, a steel door, a window and a small DB board, and no plumbing." },
        caption: "An X-Fold as it arrives: wired, with a small DB board, and no plumbing.",
      },
      {
        type: "callout",
        title: "Cost per bed, not cost per unit",
        text: `Divide the total (units, transport, groundwork, ablutions and connections) by the number of people actually housed. A cheaper unit that needs its own plumbing can lose to a more expensive one that does not, and neither price tag tells you that on its own.`,
      },

      { type: "h2", text: "Site offices" },
      {
        type: "p",
        text: `The same unit does this job. An X-Fold unfolds into a weather-tight 15 m² site office in minutes, so the project office is open the day the unit lands, with plug points, a light and a small DB board already wired. When the job finishes it [folds back down and goes to the next site](/blog/mobile-homes-south-africa). Our page on [site offices](/site-offices) compares it with the expandable units, which come with their own bathroom.`,
      },
      {
        type: "p",
        text: `Worth comparing against hire rates over the real project duration: on a long programme, buying and relocating a unit you keep is often the cheaper answer, and you own an asset at the end. It also doubles as a lockable, insulated storeroom for tools and stock: the steel frame and steel door take daily use.`,
      },

      { type: "h2", text: "What to check before you order" },
      {
        type: "ol",
        items: [
          `**Access for the delivery.** X-Folds arrive flat on a truck and are offloaded by crane or forklift, which we arrange and quote with the delivery. Expandables arrive as a module and need a truck close by.`,
          `**Ground and base.** Level slab or properly levelled plinths, per unit. On a temporary site this is still not optional: a unit standing out of level does not close properly.`,
          `**Ablutions and services**, per the section above. Settle this first.`,
          `**Approval.** Even temporary staff accommodation can be a land-use and building question. Ask the local authority.`,
          `**The legal context.** Housing people on land you own, particularly farm workers, carries obligations beyond the building itself. That is a question for your own legal advisor, not for a supplier.`,
        ],
      },
      {
        type: "p",
        text: `Ordering several? We quote the delivery for the whole order. Our page on [staff accommodation units](/staff-accommodation) sets out what a multi-unit order involves, from the site to the timeline.`,
      },
      {
        type: "cta",
        text: `Tell us how many people you need to house and where, and we will price the units and the delivery together.`,
        href: "/contact",
        label: "Ask about a volume order",
      },
    ],
    faqs: [
      {
        q: "What does staff accommodation cost per unit in South Africa?",
        a: `Our X-Fold is ${R(folding)} ex VAT for an insulated, wired 15 m² room: the volume-deployment option, stackable two high and relocatable. Self-contained accommodation with its own bathroom and kitchen starts at ${R(expandable)} ex VAT for a two-bedroom 37 m² expandable home. Add transport, groundwork and ablutions or connections to both.`,
      },
      {
        q: "Does the X-Fold have a bathroom?",
        a: "No. It arrives wired for electricity (two plug points, a light fitting and a small DB board) but with no plumbing. For staff accommodation that means either a shared ablution block, which is usually cheaper per bed once you house more than a few people, or a local installer fitting a wet room into individual units.",
      },
      {
        q: "Can the units be moved to the next site?",
        a: "The X-Fold can: it folds back down and travels flat, which is what makes it work for construction and mining where the site changes. For an expandable home, ask us before you order.",
      },
      {
        q: "Is it cheaper to buy or hire a site office?",
        a: "Over a short project, hire. Over a long programme or across several successive sites, buying usually wins and leaves you owning a relocatable asset. Compare hire rate times realistic project duration against purchase plus transport, and remember the unit can serve as a secure storeroom between deployments.",
      },
    ],
    references: [
      {
        title: "SANS 10400: the application of the National Building Regulations",
        publisher: "sans10400.co.za",
        url: "https://www.sans10400.co.za/",
        note: "The standards habitable accommodation is measured against, including the parts covering lighting, ventilation and sanitary fittings.",
        checked: "2026-10-16",
      },
      {
        title: "Building statistics (Statistical release P5041.1)",
        publisher: "Statistics South Africa",
        url: "https://www.statssa.gov.za/publications/P50411/",
        note: "Official building data, useful for context on residential and non-residential construction volumes.",
      },
    ],
  },
  /* =============================================================== 10 ==== */
  {
    slug: "outdoor-kitchen-cost-south-africa",
    seoTitle: "What Does an Outdoor Kitchen Cost in SA?",
    title: "What does an outdoor kitchen cost in South Africa?",
    description:
      "Building a braai area or buying a delivered outdoor kitchen: what the lengths cost, which extras are worth it, and the ones only larger units can take.",
    datePublished: "2026-09-02",
    // 26 Oct 2026: new prices, the 3.5 m and 3.9 m on request, and the pizza
    // oven extra. 14 Nov 2026: final-check wording (one cooking method, ex VAT).
    dateModified: "2026-11-14",
    keywords: [
      "outdoor kitchen South Africa",
      "outdoor kitchen cost",
      "built in braai cost South Africa",
      "outdoor entertainment area cost",
      "braai area ideas South Africa",
      "modular outdoor kitchen price",
    ],
    imageProduct: "outdoor-kitchens",
    readingMinutes: 7,
    body: [
      {
        type: "p",
        text: `South Africans entertain outside, so a built-in braai area is a popular home project, and an easy one to under-budget. Bricklaying, a countertop, plumbing to a sink, an electrician for lights and plugs, and a roof over the whole thing: it is four trades and a project manager for what people imagine is a weekend job.`,
      },
      {
        type: "p",
        text: `The delivered alternative is a single unit that arrives complete. Here is what it costs and where the money goes.`,
      },

      { type: "h2", text: "What a delivered outdoor kitchen costs" },
      {
        type: "table",
        caption: "Tiny Homes SA outdoor kitchen lengths and prices, ex VAT",
        head: ["Length", "Price ex VAT", "Approx. weight", "Notes"],
        rows: [
          ["2.5 m", variantPriceLabel("outdoor-kitchens", "ok-2-5"), "±500 kg", "The compact entertainer"],
          ["2.9 m", variantPriceLabel("outdoor-kitchens", "ok-2-9"), "±600 kg", "Extra prep space"],
          ["3.5 m", variantPriceLabel("outdoor-kitchens", "ok-3-5"), "±700 kg", "Takes the double grill and kettle grill"],
          ["3.9 m", variantPriceLabel("outdoor-kitchens", "ok-3-9"), "±750 kg", "The largest, for serious entertaining"],
        ],
      },
      {
        type: "img",
        image: { src: "/images/products/outdoor-kitchens/kitchen-storage-detail.jpg", width: 2000, height: 1500, alt: "Outdoor Kitchen cabinets and a drawer open under the LED canopy, with plates, glassware and linen stacked inside." },
      },
      {
        type: "p",
        text: `All four are 0.8 m deep and 2.4 m high, in a wide range of custom colours. Every one arrives with the same core specification: a **remote-controlled motorised lift-up roof**, a quartz stone countertop with a water-barrier edge, a stainless-steel sink with a pull-out faucet, embedded plumbing and electrical with an outdoor distribution box, recessed lighting and an adjustable LED ambient strip.`,
      },
      {
        type: "p",
        text: `The frame is corrosion-resistant galvanised steel with an aluminium-alloy shell, and the interior panels are aluminium honeycomb, high-temperature resistant and wipe-clean after the braai. It is built to live outdoors permanently rather than to be covered up in winter.`,
      },

      { type: "h2", text: "Building versus buying" },
      {
        type: "p",
        text: `A masonry braai area is the better answer in some cases: if it has to match existing brickwork, tuck into an awkward corner, or form part of a larger renovation already underway. What it is not is quicker or more predictable.`,
      },
      {
        type: "ul",
        items: [
          `**Trades.** A built braai area needs a bricklayer, a plumber, an electrician and someone for the countertop and roof. The delivered unit needs a level base and two connections.`,
          `**Price certainty.** You are quoted a figure for a finished unit rather than a rate against a scope that grows.`,
          `**Time.** Weeks of site work versus a delivery, positioned and connected.`,
          `**It can move.** A built braai stays with the house. The unit does not have to.`,
          `**Layout.** This is where building wins: a delivered unit comes in four lengths and one depth, and that is that.`,
        ],
      },
      {
        type: "callout",
        title: "Two things to sort before delivery",
        text: `A level base (these are 500 to 750 kg units) and where water and power come from. The plumbing and electrical are embedded in the unit, but something still has to feed them. Sort both while the order is in production, so that delivery day is just a delivery and not the start of another project.`,
      },

      { type: "h2", text: "Which extras are worth it" },
      {
        type: "p",
        text: `The unit arrives with the countertop, sink, plumbing, electrics and lighting already in. What it does **not** arrive with is anything to cook on. That is a deliberate choice, because how South Africans cook outside varies enormously.`,
      },
      {
        type: "table",
        caption: "Outdoor kitchen extras, ex VAT",
        head: ["Extra", "Price ex VAT", "Worth knowing"],
        rows: [
          ["Single gas grill", R(optionOf("outdoor-kitchens", "gas-grill-single")), "The default choice on any length"],
          ["Double gas grill", R(optionOf("outdoor-kitchens", "gas-grill-double")), "3.5 m and 3.9 m only"],
          ["Kettle grill", R(optionOf("outdoor-kitchens", "kettle-grill")), "3.5 m and 3.9 m only (for charcoal)"],
          ["Induction flat-top stove", R(optionOf("outdoor-kitchens", "induction-stove")), "Pans and sides, not braai duty"],
          ["Extractor fan", R(optionOf("outdoor-kitchens", "extractor-fan")), "Matters most under a closed roof"],
          ["Bar fridge", R(optionOf("outdoor-kitchens", "bar-fridge")), "Saves the trip inside"],
          ["Pizza oven", R(optionOf("outdoor-kitchens", "pizza-oven")), "Any length"],
          ["Stainless-steel countertop", R(optionOf("outdoor-kitchens", "stainless-countertop")), "Over the quartz, for heavy use"],
          ["Extra cabinet module", `${R(optionOf("outdoor-kitchens", "extra-cabinets"))}/m`, "Storage is the thing people underestimate"],
          ["Outdoor speaker", R(optionOf("outdoor-kitchens", "outdoor-speaker")), "Low cost, high use"],
          ["Starry-sky ceiling", R(optionOf("outdoor-kitchens", "starry-sky-ceiling")), "Pure theatre, and it works"],
        ],
      },
      {
        type: "p",
        text: `The constraint worth planning around: **the double gas grill and the kettle grill are only available on the 3.5 m and 3.9 m units**, and each unit takes one cooking method. If you braai over charcoal, that decides your length before anything else does. Choosing the 2.9 m to save money and then wanting a kettle grill is the regret to avoid.`,
      },

      { type: "h2", text: "How to choose a length" },
      {
        type: "ol",
        items: [
          `**Start with how you cook.** Charcoal means 3.5 m or larger, because of the kettle grill restriction above, and each unit takes one cooking method.`,
          `**Then count the people.** Prep space is what runs out when you are feeding twelve, not cooking surface.`,
          `**Then check the wall.** 0.8 m deep and 2.4 m high, so you need the run of space and the height clearance for the roof to lift.`,
          `**Then add storage.** Extra cabinet modules at ${R(optionOf("outdoor-kitchens", "extra-cabinets"))} per metre are cheap next to the unit and get used every single time.`,
        ],
      },
      {
        type: "p",
        text: `If the outdoor kitchen is going in alongside a guest unit or a rental cabin, it is worth pricing them together: an [Apple Cabin](/apple-cabins) or [nature cabin](/nature-cabins) with a proper entertainment area beside it is a materially better letting proposition than either on its own.`,
      },
      {
        type: "cta",
        text: `Configure a length with the extras you want and see the price update as you go.`,
        href: "/outdoor-kitchens",
        label: "See the outdoor kitchens",
      },
    ],
    faqs: [
      {
        q: "How much does an outdoor kitchen cost in South Africa?",
        a: `Ours run from ${R(variantPrice("outdoor-kitchens", "ok-2-5"))} ex VAT for the 2.5 m to ${R(variantPrice("outdoor-kitchens", "ok-2-9"))} for the 2.9 m, and the 3.5 m and 3.9 m are priced on request. Each is delivered ready to use with the motorised roof, quartz countertop, stainless-steel sink and embedded plumbing and electrics included. Cooking appliances are extras, from ${R(optionOf("outdoor-kitchens", "gas-grill-single"))} ex VAT for a single gas grill.`,
      },
      {
        q: "Is it cheaper to build a braai area or buy one?",
        a: "Building can be cheaper on materials alone, but it needs a bricklayer, a plumber, an electrician and a countertop installer, and the final figure is not known at the start. A delivered unit is one quoted price, needs a level base and two connections, and can move with you. Building wins when the area must match existing brickwork or fit an awkward space.",
      },
      {
        q: "Which outdoor kitchen size do I need for a kettle grill?",
        a: `The kettle grill (${R(optionOf("outdoor-kitchens", "kettle-grill"))} ex VAT) and the double gas grill are available on the 3.5 m and 3.9 m units only. If charcoal braaiing matters to you, that sets your minimum length.`,
      },
      {
        q: "Does the outdoor kitchen need plumbing and electrical work?",
        a: "The plumbing and electrics are embedded in the unit, including an outdoor distribution box with leakage protection, but water and power still have to be brought to where it stands. Arrange both, plus a level base for a unit weighing 500 to 750 kg, before delivery.",
      },
    ],
    references: [
      {
        title: "SANS 10400: the application of the National Building Regulations",
        publisher: "sans10400.co.za",
        url: "https://www.sans10400.co.za/",
        note: "The building regulations for any type of structure, drainage included (Part P). They do not cover electrical installations: for wiring, the site refers you to SANS 10142.",
        checked: "2026-10-16",
      },
      {
        title: "What it costs to build a house in South Africa",
        publisher: "ooba Home Loans",
        url: "https://www.ooba.co.za/resources/cost-to-build-a-house/",
        note: "Context for the conventional building rates a masonry braai area is quoted against.",
        checked: "2026-10-16",
      },
    ],
  },
  /* =============================================================== 11 ==== */
  {
    slug: "prefab-vs-building-a-house-south-africa",
    seoTitle: "Prefab vs Building a House in South Africa",
    title: "Prefab vs building a house in South Africa: the pros and cons",
    description:
      "What prefab and building a house each cost you in South Africa: money, time, paperwork, finance and resale, and which situations each one suits.",
    datePublished: "2026-09-02",
    dateModified: "2026-11-19",
    keywords: [
      "prefab vs building a house",
      "prefab home pros and cons",
      "modular home advantages disadvantages South Africa",
      "should I build or buy a prefab",
      "prefab house disadvantages",
      "brick vs prefab South Africa",
    ],
    imageProduct: "expandable-homes",
    leadImage: { src: "/images/products/expandable-homes/exterior-mid-expansion.jpg", width: 2000, height: 1333, alt: "Expandable Home part-way through opening out on site, its side sections folding down." },
    readingMinutes: 9,
    body: [
      {
        type: "p",
        text: `We sell [prefab homes](/), so treat the framing here with appropriate suspicion, and then check the cons list, which is longer and more specific than the one you will find on most suppliers' websites. There are situations where conventional building is straightforwardly the better decision, and pretending otherwise wastes your time and ours.`,
      },

      { type: "h2", text: "What you are actually choosing between" },
      {
        type: "p",
        text: `Not "cheap versus expensive". You are choosing between **a construction project** and **a purchase**.`,
      },
      {
        type: "p",
        text: `A conventional build is a project you run: you appoint people, approve drawings, carry the risk of variation, and end up with something drawn for your site. A prefab is a product you buy: [a set specification at a quoted price](/blog/what-is-included-in-a-prefab-house-price), delivered. Almost every advantage and disadvantage below flows from that one distinction.`,
      },

      { type: "h2", text: "Building conventionally: the case for" },
      {
        type: "ul",
        items: [
          `**It fits the site and the brief exactly.** Awkward plot, specific view, a layout your family actually needs: you can draw it. Prefab comes in catalogue sizes.`,
          `**Finance is easier.** Far more lenders will bond conventional construction than a prefabricated structure. We go through the bank-by-bank position in [can you get a home loan for a prefab home](/blog/prefab-home-finance-south-africa).`,
          `**It matches what is already there.** If the new building has to read as part of an existing house, masonry does that and a delivered unit does not.`,
          `**Valuation and resale are well understood.** Valuers, insurers and buyers have decades of comparable data on brick. Prefab has thinner data, which shows up as caution.`,
          `**Marginal cost falls if you are already building.** Contractors on site for a bigger job can add a room more cheaply than a separate delivered unit with its own transport and groundwork.`,
        ],
      },
      {
        type: "img",
        image: { src: "/images/blog/builder-laying-cement-blocks.webp", width: 1200, height: 799, alt: "A builder's hands setting a cement block on a fresh bed of mortar." },
      },

      { type: "h2", text: "Building conventionally: the case against" },
      {
        type: "ul",
        items: [
          `**You do not know the final number.** You are quoted a rate against a scope, and scope moves. Contingency is not pessimism, it is arithmetic.`,
          `**The paperwork is heavy.** Plans by a registered competent person, municipal approval, NHBRC enrolment for a new home, an electrical certificate, an occupancy certificate before anyone may move in. Set out in full in [what you actually need to put a building on your land](/blog/building-approval-south-africa-what-you-need).`,
          `**It takes months, on your property.** Trades, deliveries, noise, dust and a garden you cannot use.`,
          `**You carry the coordination risk.** When the plumber and the electrician disagree about a wall, that is your problem and your delay.`,
          `**It cannot leave.** Whatever you spend stays with the property.`,
        ],
      },

      { type: "h2", text: "Prefab: the case for" },
      {
        type: "ul",
        items: [
          `**One price, known up front.** You are buying a finished unit, not a rate against a scope.`,
          `**Speed.** Around 90 days from deposit. On-site setup is quick: an [X-Fold](/folding-homes) unfolds in minutes, an expandable home is set up the day it arrives, and cabins and capsules arrive fully built and are placed onto a prepared site.`,
          `**Almost no disruption.** The building work happens somewhere else. Your property sees a delivery, not a site.`,
          `**Factory conditions.** Panels built indoors, to a repeated specification, out of the weather, which is a genuinely different quality-control problem from wet trades on site in February.`,
          `**Fewer people to coordinate.** A base, a delivery and two connections, rather than five trades in sequence.`,
          `**It can move.** Our X-Fold folds back down and travels flat, so if you sell or the use changes, it is not stuck. If you may want to move one of our other units later, ask us before you order.`,
          `**A lighter regulatory route may exist.** A structure genuinely declared temporary follows a different and much shorter path than a permanent building, with real limits, covered in the guide linked above.`,
        ],
      },

      { type: "h2", text: "Prefab: the case against" },
      {
        type: "p",
        text: `The part most supplier websites skip. All of these are real:`,
      },
      {
        type: "ul",
        items: [
          `**Finance is harder.** Some major South African banks do not currently bond prefabricated structures at all. If you need a bond rather than cash or third-party finance, check this before anything else.`,
          `**It is not automatically cheaper.** Per square metre ex VAT, our [expandable homes](/expandable-homes) land at or below the R10 000 to R15 000 per square metre we use for a mid-range conventional build, but our premium cabins and capsules sit well above it. Our prices exclude VAT, and the published figures behind that band do not say whether they include it. We ran our own numbers against conventional rates in [is a prefab home cheaper than building](/blog/is-a-prefab-home-cheaper-than-building), and the answer is "sometimes".`,
          `**Catalogue sizes.** You choose from what exists. If the space has to be a specific shape, this is the wrong product.`,
          `**Delivery access can kill it.** Every range except the X-Fold arrives whole and must be lifted or rolled into place, and the X-Fold still needs a crane or forklift to come off the truck. Gate width, cables, slope and soft ground decide feasibility, and no amount of budget fixes a site a truck cannot reach.`,
          `**Resale data is thinner.** Valuers and insurers have less to go on. A relocatable unit on plinths is treated differently from a fixed, approved dwelling, by everyone.`,
          `**Approval is not automatically avoided.** A permanently founded prefab dwelling generally faces the same municipal approval as any other dwelling. The lighter route exists only for genuinely temporary structures, and it is time-limited.`,
          `**Extras add up.** The advertised price is factory-gate. Transport, groundwork and service connections are yours, and on a distant or awkward site they are not small.`,
        ],
      },

      { type: "h2", text: "Side by side" },
      {
        type: "table",
        caption: "Conventional building versus a delivered prefab unit",
        head: ["", "Build conventionally", "Prefab unit"],
        rows: [
          ["Final cost known", "At the end", "Before you order"],
          ["Time on your property", "Months", "Hours to a few days"],
          ["Layout", "Anything you can draw", "Catalogue sizes"],
          ["Paperwork", "Full approval path", "Full path if permanent; lighter if genuinely temporary"],
          ["Bond finance", "Widely available", "Restricted: some banks decline outright"],
          ["Coordination", "Yours", "Largely the supplier's"],
          ["Weather risk during build", "Yours", "The factory's"],
          ["Can it be moved later", "No", "Yes"],
          ["Resale comparables", "Deep", "Thin"],
        ],
      },

      { type: "h2", text: "Which one fits your situation" },
      {
        type: "h3", text: "Choose conventional building if…",
      },
      {
        type: "ul",
        items: [
          `You need a bond and cannot use cash or third-party finance.`,
          `The layout genuinely has to be bespoke.`,
          `It must match existing brickwork or form part of a larger renovation already underway.`,
          `Delivery vehicles cannot reach the position.`,
        ],
      },
      { type: "h3", text: "Choose prefab if…" },
      {
        type: "ul",
        items: [
          `Knowing the final figure up front matters more to you than a bespoke plan.`,
          `You want the building usable in months rather than a year.`,
          `You cannot live through a construction site: a working farm, a lodge taking bookings, a home with small children.`,
          `The use might change, or you might move, and a relocatable asset is worth something to you.`,
          `The job is a standard one: [a granny flat](/blog/granny-flat-cost-south-africa), a guest unit, staff accommodation, a site office, a rental cabin.`,
        ],
      },
      {
        type: "callout",
        title: "The question that settles it fastest",
        text: `"Do I need a bond?" If yes, find out whether your bank will lend against a prefabricated structure before you look at a single unit. It is a five-minute call, and it removes an entire option, in one direction or the other, before you spend any time on the rest.`,
      },
      {
        type: "p",
        text: `And whichever way you lean, go and stand inside a unit before deciding. Small buildings photograph much larger than they measure, and fifteen minutes settles a question that no amount of comparison reading will.`,
      },
      {
        type: "cta",
        text: `Housing a crew or a workforce? Send us your company name, what the units will be used for, where they will go and how many you need.`,
        href: "/contact#business",
        label: "Send a business enquiry",
      },
    ],
    faqs: [
      {
        q: "What are the main disadvantages of a prefab home?",
        a: "Bond finance is restricted: some major South African banks do not currently bond prefabricated structures at all. Beyond that: catalogue sizes rather than bespoke layouts, delivery access can make a site unworkable at any budget, resale and valuation data is thinner than for brick, and the advertised price excludes transport, groundwork and service connections.",
      },
      {
        q: "How long does it take to build a house in South Africa?",
        a: "A conventionally built house takes months on your property, after its plans have been drawn and approved, and nobody may move in before the occupancy certificate is issued. Most of our homes take around 90 days from deposit to move-in, and the work on your property is short: an X-Fold unfolds in minutes, an expandable home is set up the day it arrives, and cabins and capsules arrive fully built and are placed onto a prepared site. A permanently founded prefab dwelling generally faces the same municipal approval as any other dwelling, so start the paperwork early whichever way you build.",
      },
      {
        q: "Is prefab better quality than brick?",
        a: "Different, rather than better. Factory assembly means repeatable conditions, indoors, out of the weather: a genuinely different quality-control problem from wet trades working on site in bad weather. But a well-built masonry house by a good contractor is an excellent building, and a poorly specified prefab is still a poorly specified building.",
      },
      {
        q: "Do prefab homes need building plans in South Africa?",
        a: "A permanently founded prefab dwelling generally faces the same municipal approval path as any other dwelling. A structure genuinely declared temporary follows a lighter route under regulation A23 (provisional authorisation on layout drawings rather than a full plan set), but it is time-limited, and if it is not extended or converted to a full approval before the period ends, the Act requires the owner to remove or demolish it.",
      },
      {
        q: "Does a prefab home lose value?",
        a: "It depends heavily on whether it is fixed and approved. A permanently founded, municipally approved dwelling with an occupancy certificate is treated as property. A relocatable unit standing on plinths behaves more like a movable asset, which is an advantage if you want to take it with you and a disadvantage at valuation.",
      },
    ],
    references: [
      {
        title: "Prefab homes: will the bank grant you a bond?",
        publisher: "ooba Home Loans",
        url: "https://www.ooba.co.za/resources/prefab-homes/",
        note: "Source for the finance restriction cited in the cons list.",
        checked: "2026-10-16",
      },
      {
        title: "National Building Regulations and Building Standards Act 103 of 1977",
        publisher: "SAFLII (consolidated legislation)",
        url: "https://www.saflii.org/za/legis/consol_act/nbrabsa1977476/",
        note: "The Act governing plan approval, temporary buildings and occupancy certificates for both routes.",
      },
      {
        title: "What it costs to build a house in South Africa",
        publisher: "ooba Home Loans",
        url: "https://www.ooba.co.za/resources/cost-to-build-a-house/",
        note: "Conventional building cost context.",
        checked: "2026-10-16",
      },
    ],
  },

  /* =============================================================== 12 ==== */
  {
    slug: "building-approval-south-africa-what-you-need",
    seoTitle: "Building Plan Approval in SA: What You Need",
    title: "What you actually need to put a building on your land in South Africa",
    description:
      "Do you need building plans in South Africa? Zoning, who draws the plans, NHBRC and the occupancy certificate, against the lighter temporary-building route.",
    datePublished: "2026-09-02",
    dateModified: "2026-11-17",
    keywords: [
      "building plans approval South Africa",
      "what permits do I need to build South Africa",
      "occupancy certificate South Africa",
      "NHBRC enrolment requirement",
      "temporary building regulation A23",
      "do I need plans for a prefab structure",
    ],
    imageProduct: "expandable-homes",
    leadImage: { src: "/images/blog/pencil-on-a-construction-drawing.webp", width: 1600, height: 899, alt: "A pencil and scale ruler on a printed construction drawing with dimensions." },
    readingMinutes: 12,
    body: [
      {
        type: "callout",
        title: "This is not legal advice",
        text: `What follows is national framework, researched and sourced at the foot of this article. Building approval in South Africa is administered by your local municipality, and by-laws and practice differ. Where this article and your building control department disagree, they are right.`,
      },
      {
        type: "p",
        text: `"Ask your municipality" is the right first step, and it helps to know the framework before you phone. Here it is, so you know what you are asking about and can tell whether the answer you get sounds right.`,
      },
      {
        type: "p",
        text: `There are **two different legal routes**, and which one you are on changes everything. First, though, a question that comes before either route.`,
      },

      { type: "h2", text: "Does a movable structure need plans?" },
      {
        type: "p",
        text: `The Act answers this directly. Section 1 of the National Building Regulations and Building Standards Act 103 of 1977 defines a building as including:`,
      },
      {
        type: "callout",
        title: "Section 1, definition of “building”",
        text: `“…**any other structure, whether of a temporary or permanent nature and irrespective of the materials used in the erection thereof**, erected or used for or in connection with — (i) **the accommodation or convenience of human beings** or animals…”`,
      },
      {
        type: "p",
        text: `Read that carefully, because it settles the question. A structure does not escape the Act by being **temporary**, by being **movable**, or by being made of **steel rather than brick**. All three are expressly covered. If people will live in it, it is a building.`,
      },
      {
        type: "p",
        text: `And section 4(1) is equally blunt: "No person shall without the prior approval in writing of the local authority in question, erect any building in respect of which plans and specifications are to be drawn and submitted in terms of this Act."`,
      },
      {
        type: "p",
        text: `So the honest answer to "does a movable tiny home need plans?" is: **it needs the local authority's permission either way, but not necessarily a full architectural plan set.** The lighter option is real, and it is route 2 below.`,
      },
      {
        type: "callout",
        title: "Do not confuse a tiny home with a caravan",
        text: `Caravans and trailers are road vehicles, registered under road traffic law, and are treated differently. A tiny home delivered on a truck and set down on plinths is not a caravan: it has no wheels, no registration and it stays put. Advice that tiny homes need no permits often comes from the US or Australia and describes homes on registered road trailers. It does not transfer to a unit standing on your plot in South Africa.`,
      },

      { type: "h2", text: "Route 1: a permanent building" },
      {
        type: "p",
        text: `This is the path for anything intended to stay: a house, a granny flat, a permanently founded cabin. It runs under the **National Building Regulations and Building Standards Act 103 of 1977**, with SANS 10400 supplying the deemed-to-satisfy standards.`,
      },

      { type: "h3", text: "Step 1: Land use, before anything else" },
      {
        type: "p",
        text: `Zoning is a separate question from building plans, and it is the one that can stop the project outright. Land use sits under the **Spatial Planning and Land Use Management Act 16 of 2013 (SPLUMA)** and your municipality's land use scheme.`,
      },
      {
        type: "p",
        text: `For a second dwelling on a Residential 1 stand, your municipality's land use scheme decides whether it is allowed outright, needs **consent use** (permission under the scheme for a use the zoning allows only with the municipality's consent) or needs a rezoning. Consent use is decided by the municipal planning authority and can come with conditions, including ones that end it if, for example, the use is not started within a set period, so read the conditions in the approval. Rezoning permanently changes the zoning and is the heavier application.`,
      },

      { type: "h3", text: "Step 2: Plans, drawn by someone specific" },
      {
        type: "p",
        text: `You cannot draw them yourself. Building plans must be prepared and submitted by a **competent person**, registered in an appropriate category under the Architectural Profession Act, the Engineering Profession Act or another relevant act. For architectural services, that means the **South African Council for the Architectural Profession (SACAP)**: a person who is not registered with SACAP is not legally allowed to provide them.`,
      },
      {
        type: "p",
        text: `Its four professional categories are Professional Architect, Professional Senior Architectural Technologist, Professional Architectural Technologist and Professional Architectural Draughtsperson, and which of them may design a project depends on its complexity and the sensitivity of the site.`,
      },
      {
        type: "p",
        text: `SACAP's Code of Conduct requires them to use their title and SACAP registration number in their architectural reports and other documentation, and practising in any of those categories without being registered in it is an offence under the Architectural Profession Act.`,
      },
      {
        type: "p",
        text: `Depending on the structure, an engineer may also have to take responsibility for the foundation or structural design: a rational design signed by a registered professional rather than a deemed-to-satisfy detail.`,
      },

      { type: "h3", text: "Step 3: Municipal approval, with a clock on it" },
      {
        type: "p",
        text: `Once submitted, the Act gives the local authority a deadline to grant or refuse:`,
      },
      {
        type: "ul",
        items: [
          `**Under 500 m² architectural area: 30 days** from receipt of the application.`,
          `**500 m² or larger: 60 days.**`,
        ],
      },
      {
        type: "p",
        text: `Those are the statutory periods; real-world turnaround depends on the municipality and on how many times the plans come back for correction. One more clause catches people out: **an approval lapses after 12 months** if the work has not commenced or proceeded, unless you apply in writing for an extension.`,
      },

      { type: "h3", text: "Step 4: NHBRC, if it is a new home" },
      {
        type: "p",
        text: `Under the **Housing Consumers Protection Measures Act 95 of 1998**, a new home must be enrolled with the NHBRC **15 days before construction commences**, and the home must be available for inspection by the Council's inspectorate throughout construction.`,
      },
      {
        type: "p",
        text: `Section 10(1) goes further: no person may carry on business as a home builder, or receive payment under an agreement for the sale or construction of a home, unless registered as a home builder. Failing to register is an offence under section 21, carrying a fine of up to **R25 000 or a year's imprisonment on each charge**. Late enrolment is possible but attracts a fee and a special inspection.`,
      },
      {
        type: "p",
        text: `An owner-builder exemption exists, applied for to the NHBRC, and it comes with real trade-offs: no warranty cover, and an undertaking not to sell the home for five years. Apply **before you build**: if construction has started, the NHBRC asks for a competent person's report and certificates for the stages already built.`,
      },

      { type: "h3", text: "Step 5: Certificates, at the end" },
      {
        type: "ul",
        items: [
          `**Electrical certificate of compliance.** Required under the Occupational Health and Safety Act and the Electrical Installation Regulations, issued by a registered person holding a wireman's licence. A property cannot transfer on a certificate older than two years, and any addition or alteration needs a certificate for at least that work.`,
          `**Occupancy certificate.** Section 14 of the Act. Once the building is complete you request it in writing, and within **14 days** the local authority must either issue it or tell you in writing that it refuses. Nobody may lawfully occupy the building without it unless the municipality has given written permission to use it first, and it is the document that surfaces years later when you sell.`,
        ],
      },
      {
        type: "callout",
        title: "Route 1 in one paragraph",
        text: `Land use decision, plans by a registered competent person, a 30- or 60-day municipal clock, NHBRC enrolment 15 days before you break ground, inspections through construction, an electrical certificate and an occupancy certificate at the end. None of it is optional, and the occupancy certificate is the one that bites at resale.`,
      },

      { type: "h2", text: "Route 2: a temporary building" },
      {
        type: "p",
        text: `**Regulation A23** of the National Building Regulations deals with temporary buildings. A temporary building is defined as one "so declared by the owner and that is being used or is to be used for a specified purpose for a specified limited period of time", explicitly excluding a builder's shed.`,
      },
      {
        type: "p",
        text: `Permission is still required before you erect it. But what you submit is much lighter than a full plan set:`,
      },
      {
        type: "ul",
        items: [
          `A statement specifying the **period** of authorisation you need.`,
          `A **site plan** showing existing structures and exactly where it will stand.`,
          `**Layout drawings** giving size, form and materials.`,
          `Any **structural safety details** the authority asks for.`,
        ],
      },
      {
        type: "p",
        text: `The local authority assesses the intended use and life of the building, the area it will stand in, and whether suitable materials are available to build it.`,
      },
      {
        type: "p",
        text: `What the authority grants is **provisional authorisation**, for a limited period set with regard to the period you asked for. Two separate things can then happen, and they are worth keeping apart because they are different sub-regulations:`,
      },
      {
        type: "ol",
        items: [
          `**Extension (A23(4)).** The authority may, at your request, grant one or more extensions of the period. Where the public has access to the building, each request must be accompanied by a certificate from an approved competent person confirming the structural system is satisfactory.`,
          `**Conversion to permanent (A23(5)–(6)).** Not later than the last day of the authorised period, you may submit the additional plans and details the authority requires so it can consider a full section 4 application. If that is approved, you then submit an affidavit confirming what was built matches those plans. This is the legitimate path from temporary to permanent.`,
        ],
      },
      {
        type: "p",
        text: `And the consequence of doing neither is explicit. Under A23(7), if those plans and details are not submitted, or the authority refuses them, **the owner shall forthwith remove or demolish the building**. That is the sentence to keep in mind before treating a temporary authorisation as a permanent solution.`,
      },
      {
        type: "p",
        text: `One more thing this route is not: a loophole. A temporary building is one "so declared by the owner" for a "specified purpose for a specified limited period". Declaring a permanent home temporary to dodge the approval path is a misdeclaration with a demolition clause attached to it.`,
      },

      { type: "h2", text: "What minor building work does, and does not, cover" },
      {
        type: "p",
        text: `There is also a third possibility. A building control officer may exempt an owner in writing from submitting plans for **minor building work**, and authorise it subject to conditions. The listed categories carry size thresholds:`,
      },
      {
        type: "table",
        caption: "Examples of minor building work and their thresholds",
        head: ["Structure", "Threshold"],
        rows: [
          ["Tool shed", "Max 10 m²"],
          ["Greenhouse", "Max 15 m²"],
          ["Open-sided carport or shelter", "Max 40 m²"],
          ["Children's playhouse", "Max 5 m²"],
          ["Aviary", "Max 20 m²"],
          ["Freestanding wall or fence", "Max 1.8 m, non-retaining"],
        ],
      },
      {
        type: "p",
        text: `Read that list carefully and notice what is **missing from it: a dwelling**. Minor building work covers sheds, carports, playhouses and walls, not habitable accommodation. A tiny home someone sleeps in does not become exempt because it is small. And even where the exemption applies, the work must still comply with the National Building Regulations; you are excused the plans, not the standards.`,
      },

      { type: "h2", text: "Which route applies to which unit" },
      {
        type: "table",
        caption: "How the two routes map onto real uses",
        head: ["What you are doing", "Likely route", "Why"],
        rows: [
          ["Granny flat, permanently founded", "Route 1, in full", "A dwelling intended to stay; plus the land-use question for a second dwelling"],
          ["Site office for a 14-month project", "Route 2 (A23)", "Genuinely temporary, specified period, removed at the end"],
          ["Rental cabin on a farm, staying", "Route 1", "Permanent accommodation, plus a land-use question for the use itself"],
          ["Staff accommodation for one site, then moved on", "Route 2 (A23)", "Time-bound, relocates with the operation"],
          ["Home office in the garden", "Ask the building control officer", "Depends on foundation, permanence and whether anyone sleeps in it"],
          ["Tool store up to 10 m²", "Minor building work", "Listed category, written exemption from the building control officer"],
        ],
      },
      {
        type: "p",
        text: `Our range spans both. An [X-Fold](/folding-homes) that [folds down and moves between sites](/blog/mobile-homes-south-africa) is the natural temporary-building case. A [nature cabin](/nature-cabins) or a permanently founded [expandable home](/expandable-homes) used as a granny flat is a route 1 building, and should be treated as one from the start.`,
      },

      { type: "h2", text: "What to ask, and in what order" },
      {
        type: "ol",
        items: [
          `**Phone your municipality's building control department.** Free. Describe the actual structure, its size, its foundation and whether anyone will sleep in it, not "a tiny home", which means different things to different officials.`,
          `**Ask the land-use question separately**: does my zoning permit this use, and do I need consent use?`,
          `**Ask which route applies**: permanent building, temporary building under A23, or minor building work.`,
          `**If route 1**, appoint a registered competent person early: nothing proceeds until plans exist.`,
          `**If route 2**, confirm the period you can get and what happens at expiry, before you buy.`,
          `**Check your HOA or body corporate rules**, which can be stricter than the municipality's.`,
          `**Tell your insurer** what you are putting up, and confirm it is covered.`,
        ],
      },
      {
        type: "p",
        text: `We supply the dimensions and specifications of any unit for your submission. What we cannot do, and what nobody selling you a building can honestly do, is tell you what your municipality will decide.`,
      },
      {
        type: "cta",
        text: `Tell us the unit and the site and we will give you the dimensions and specifications your submission needs.`,
        href: "/contact",
        label: "Ask for the specifications",
      },
    ],
    faqs: [
      {
        q: "How long does building plan approval take in South Africa?",
        a: "The National Building Regulations and Building Standards Act gives the local authority 30 days to grant or refuse where the architectural area is under 500 m², and 60 days where it is 500 m² or more. Real turnaround depends on the municipality and on how many revisions the plans need. An approval lapses after 12 months if work has not started, unless extended in writing.",
      },
      {
        q: "Can I draw my own building plans in South Africa?",
        a: "No. Plans must be prepared and submitted by a competent person, registered in an appropriate category under the Architectural Profession Act, the Engineering Profession Act or another relevant act. For architectural services, that means someone registered with SACAP. SACAP's four professional categories are Professional Architect, Professional Senior Architectural Technologist, Professional Architectural Technologist and Professional Architectural Draughtsperson. SACAP's Code of Conduct requires them to use their title and SACAP registration number in their architectural reports and other documentation, and practising in any of those categories without being registered in it is an offence under the Architectural Profession Act.",
      },
      {
        q: "Do I need an occupancy certificate?",
        a: "For a permanent building, yes. Section 14 of the Act gives the local authority 14 days from the owner's written request after completion to issue one or refuse in writing, and nobody may lawfully occupy the building without it unless the local authority has given written permission to use it first. It is also the document that surfaces when you sell.",
      },
      {
        q: "Does a tiny home count as minor building work?",
        a: "Not if anyone lives in it. The minor building work categories include sheds, carports, playhouses, aviaries, greenhouses and freestanding walls, with size thresholds. Habitable accommodation is not on the list. Being small does not exempt a dwelling. The lighter route for a genuinely temporary structure is regulation A23, not minor building work.",
      },
      {
        q: "Does a movable or relocatable structure need building plans in South Africa?",
        a: "It needs the local authority's permission either way. Section 1 of the National Building Regulations and Building Standards Act defines a building to include any structure \"whether of a temporary or permanent nature and irrespective of the materials used\" that is erected or used for the accommodation of human beings, so being movable, temporary or steel-framed does not take it outside the Act. What being genuinely temporary can change is the paperwork: regulation A23 allows provisional authorisation on layout drawings, a site plan and a statement of period rather than a full architectural plan set.",
      },
      {
        q: "Is a tiny home the same as a caravan for planning purposes?",
        a: "No. Caravans and trailers are road vehicles registered under road traffic law. A tiny home delivered by truck and set down on plinths has no wheels and no registration, and is a structure on your land. Advice that tiny homes need no permits often comes from the US or Australia and describes homes on registered road trailers; it does not apply to a unit standing on a plot in South Africa.",
      },
      {
        q: "What is a temporary building under regulation A23?",
        a: "One declared by the owner to be used for a specified purpose for a specified limited period. Instead of a full plan set you submit the period required, a site plan, layout drawings showing size, form and materials, and any structural safety details required. Authorisation is time-limited, extensions must be applied for before expiry, and if authorisation is refused or lapses the structure must be removed.",
      },
      {
        q: "Do I need building plans for a wendy house?",
        a: "It depends on what the wendy house is for. Used as a tool shed of up to 10 m² or a children's playhouse of up to 5 m², it falls under minor building work, and the building control officer can exempt you in writing from submitting plans, though it must still meet the National Building Regulations. A wendy house that someone lives or sleeps in is a building under the Act whatever it is made of, and minor building work does not cover it. Phone your municipality's building control department, describe the structure and its use, and ask which route applies before you buy.",
      },
      {
        q: "Are tiny homes legal in South Africa?",
        a: "Yes, on the same terms as any other building. A tiny home someone lives in is a building under the National Building Regulations and Building Standards Act, whether it is temporary, movable or steel-framed, so it needs the local authority's permission: approved plans for a permanent home, or provisional authorisation under regulation A23 for a genuinely temporary one. Your zoning also has to allow the use: your municipality's land use scheme says whether a second dwelling needs consent use, a rezoning or neither.",
      },
      {
        q: "Does a prefab home need NHBRC enrolment?",
        a: "If it is a new home, the Housing Consumers Protection Measures Act requires enrolment 15 days before construction commences, with inspection access throughout. Section 10(1) also requires anyone carrying on business as a home builder to be registered, with a fine of up to R25 000 or a year's imprisonment per charge for failing to do so. An owner builder can apply to the NHBRC for exemption, best before building starts; an exempt home has no warranty cover, and the owner undertakes not to sell it for five years.",
      },
    ],
    references: [
      {
        title: "National Building Regulations and Building Standards Act 103 of 1977",
        publisher: "SAFLII (consolidated legislation)",
        url: "https://www.saflii.org/za/legis/consol_act/nbrabsa1977476/",
        note: "Primary source for the 30/60-day approval periods, the 12-month lapse, temporary buildings and the section 14 occupancy certificate.",
      },
      {
        title: "Regulations under the National Building Regulations and Building Standards Act",
        publisher: "SAFLII (consolidated regulations)",
        url: "https://www.saflii.org/za/legis/consol_reg/rutnbrabsa1977693/",
        note: "The regulations themselves, including regulation A23 on temporary buildings and the minor building work definitions.",
      },
      {
        title: "Housing Consumers Protection Measures Act 95 of 1998",
        publisher: "SAFLII (consolidated legislation)",
        url: "https://www.saflii.org/za/legis/consol_act/hcpma1998443/",
        note: "Source for NHBRC enrolment, the section 10(1) registration requirement and the section 21 penalties.",
      },
      {
        title: "National Home Builders Registration Council Rules",
        publisher: "National Home Builders Registration Council (NHBRC)",
        url: "https://www.nhbrc.org.za/wp-content/uploads/2019/05/2.2.2-NHBRC-Rules.pdf",
        note: "Rule 3(a): a home is submitted for enrolment 15 days before construction commences and is available for inspection throughout construction. Rule 14(3): on a late enrolment, the Council can require an additional late enrolment fee for a special inspection.",
        checked: "2026-11-17",
      },
      {
        title: "Owner Builder Application Form (30 November 2018)",
        publisher: "National Home Builders Registration Council (NHBRC)",
        url: "https://www.nhbrc.org.za/wp-content/uploads/2021/05/Owner-Builder-Application-Form-30-November-2018.pdf",
        note: "The owner undertakes not to sell the house within five years of exemption (item 5) and accepts that there is no warranty protection (item 6); if construction has started, a competent person's report and certificates for completed stages are attached (item 14).",
        checked: "2026-11-17",
      },
      {
        title: "Temporary buildings",
        publisher: "sans10400.co.za",
        url: "https://www.sans10400.co.za/temporary-buildings/",
        note: "Plain-language explanation of regulation A23: what must be submitted, the assessment criteria, extensions and removal.",
        checked: "2026-10-16",
      },
      {
        title: "Plans and minor building work",
        publisher: "sans10400.co.za",
        url: "https://www.sans10400.co.za/minor-building-work/",
        note: "Source for the minor building work categories and size thresholds in the table above.",
        checked: "2026-10-16",
      },
      {
        title: "A competent person",
        publisher: "sans10400.co.za",
        url: "https://www.sans10400.co.za/a-competent-person/",
        note: "Who may draw and submit building plans: a competent person, registered in an appropriate category under the acts for the architectural, engineering or natural scientific professions, or any other relevant act.",
        checked: "2026-10-16",
      },
      {
        title: "Architectural Profession Act 44 of 2000",
        publisher: "South African Council for the Architectural Profession (SACAP)",
        url: "https://www.sacapsa.com/documents/uploads/OUP38xHG3lrMZ5Fi-0.pdf",
        note: "Section 18(1) lists the registration categories, including the four professional ones; section 18(2) says a person may not practise in a category unless registered in it, and section 41(1) makes contravening section 18(2) an offence.",
        checked: "2026-10-16",
      },
      {
        title: "For Public",
        publisher: "South African Council for the Architectural Profession (SACAP)",
        url: "https://www.sacapsa.com/for-public",
        note: "SACAP's statement that a person who is not registered with SACAP is not legally allowed to provide architectural services in South Africa.",
        checked: "2026-10-16",
      },
      {
        title: "Identification of Work for the Architectural Profession (Board Notice 901 of 2026)",
        publisher: "South African Council for the Architectural Profession (SACAP)",
        url: "https://www.sacapsa.com/documents/uploads/GcP5nKKkSf45Xipk-0.pdf",
        note: "The work each category of registration may design is based on the competence requirements, the complexity of the project and the sensitivity of the site.",
        checked: "2026-10-16",
      },
      {
        title: "Code of Conduct for Registered Persons (Board Notice 7 of 2021)",
        publisher: "South African Council for the Architectural Profession (SACAP)",
        url: "https://www.sacapsa.com/documents/uploads/WGxnWxu4FdvIwr6S-0.pdf",
        note: "Rule 5.11(e): registered persons use their titles and SACAP registration number in all architectural reports and other documentation relating to their work.",
        checked: "2026-10-16",
      },
      {
        title: "Electrical Installation Regulations",
        publisher: "SAFLII (consolidated regulations)",
        url: "https://www.saflii.org/za/legis/consol_reg/eir342/",
        note: "The regulations behind the electrical certificate of compliance requirement.",
      },
      {
        title: "Electrical Installation Regulations, 2009: 7. Certificate of compliance",
        publisher: "Acts Online",
        url: "https://www.acts.co.za/occupational-health-/ei2009_nr242_7__certificate_of_compliance",
        note: "Regulation 7(4): an addition or alteration needs a certificate of compliance for at least that work. Regulation 7(5): a change of ownership may not be allowed on a certificate older than two years.",
        checked: "2026-11-17",
      },
      {
        title: "Spatial Planning and Land Use Management Act 16 of 2013",
        publisher: "South African Government",
        url: "https://www.gov.za/documents/spatial-planning-and-land-use-management-act",
        note: "The land use framework behind zoning, consent use and rezoning applications.",
        checked: "2026-10-16",
      },
      {
        title: "The City of Johannesburg Municipal Planning By-law, 2016",
        publisher: "City of Johannesburg",
        url: "https://cpms.joburg.org.za/asset_uplds/docs/Laws%20and%20Regulations/The%20City%20of%20JHB%20Municipal%20Planning%20By-law.pdf",
        note: "An example of how one municipality handles consent use: section 19(1) lets an owner apply for consent use as the City's land use scheme provides, and section 19(7) lets the approval carry conditions under which the consent lapses, such as the use not starting within a stated period.",
        checked: "2026-11-17",
      },
    ],
  },
  /* =============================================================== 13 ==== */
  /* The money question the bond article does NOT answer.
     /blog/prefab-home-finance-south-africa owns "will a bank bond it" — the
     bank-by-bank positions, the security logic, the fixed-vs-relocatable
     decision. This post owns a different query and must keep owning a
     different one: "can I rent-to-own it" and "what does it cost a month".
     Those arrive together in the inbox and neither has an honest answer
     published anywhere in this market. Where the two posts touch, this one
     states the conclusion in a sentence and links across rather than
     re-arguing it — two pages competing for "prefab home finance" would rank
     neither. */
  {
    slug: "rent-to-own-tiny-home-south-africa",
    seoTitle: "Rent-to-Own a Tiny Home in South Africa?",
    title: "Can you rent-to-own a tiny home in South Africa?",
    description:
      "The honest answer on rent-to-own, why a tiny home is financed as a movable asset instead of a bond, and what a five-year term does to the monthly figure.",
    datePublished: "2026-09-21",
    dateModified: "2026-11-16",
    keywords: [
      "rent to own tiny homes South Africa",
      "tiny home finance South Africa",
      "tiny house monthly payment South Africa",
      "asset finance tiny home",
      "how to pay for a tiny home South Africa",
      "prefab home instalments",
    ],
    imageProduct: "folding-homes",
    leadImage: { src: "/images/products/folding-homes/exterior-timber-door.jpg", width: 2000, height: 857, alt: "Timber-clad X-Fold with a steel door and window, on a lawn at golden hour." },
    readingMinutes: 8,
    body: [
      {
        type: "p",
        text: `We don't offer rent-to-own, and a new bond on the unit itself is usually out of reach. Drawing on a bond you already have is a different question, and we'll come to it.`,
      },
      {
        type: "p",
        text: `Those are the two money questions we get more than any others, and they usually come in the same email: **can I rent-to-own it**, and **can I put it on my bond**. Neither answer ends the conversation. There's a third route, the one most of our buyers actually use, and this page explains how it works and what it does to the monthly figure.`,
      },

      { type: "h2", text: "Why we don't offer rent-to-own" },
      {
        type: "p",
        text: `We're not a registered financial institution, so we don't offer in-house financing, rent-to-own terms or instalments of any kind. You either pay for a home in full or finance it through an outside provider, and that provider's credit decision is theirs, never ours.`,
      },
      {
        type: "p",
        text: `We say that plainly for a reason. Any arrangement that takes your money in instalments before the home is fully yours rests on a promise, and it's a promise we'd rather not make than break. Whatever it's called, the question to ask is what happens to the money you've already paid if the business has a bad year. We'd rather not put a customer in that position at all.`,
      },
      {
        type: "callout",
        title: "If another supplier does offer it, ask these three things",
        text: `One: who owns the unit while you're paying? Two: what happens to the money you've already paid if you miss an instalment? Three: whether the supplier is registered with the National Credit Regulator as a credit provider. A registered credit provider has an NCR registration number, and you can look it up on the regulator's website. Paying for movable goods in instalments, with interest or fees on top, is a credit agreement under the National Credit Act whatever the flyer calls it, and the Act generally requires whoever extends that credit to be a registered credit provider.`,
      },

      { type: "h2", text: "Why a new home loan usually won't cover it" },
      {
        type: "p",
        text: `Banks don't generally classify these units as permanent residential structures, which puts them outside what a home loan is secured against. Some lenders will bond a prefabricated home if it's fixed to a permanent foundation and complies with the National Building Regulations. Others won't consider it at all.`,
      },
      {
        type: "p",
        text: `Where each bank stands is a whole article of its own, and it's the one to read if you own land and you're weighing up a fixed, approved build: [Can you get a home loan for a prefab home?](/blog/prefab-home-finance-south-africa) The rest of this page is about what's still open to you when the answer comes back no.`,
      },

      { type: "h2", text: "It's financed as a movable asset, not as property" },
      {
        type: "p",
        text: `This is the part that surprises people. The provider we refer buyers to doesn't underwrite a tiny home like a house. It underwrites it like **equipment**, in broadly the same lending category as a truck or a piece of yellow-metal earthmoving plant.`,
      },
      {
        type: "p",
        text: `That sounds dismissive until you see why it's good news. A bond lender is asking what a structure will be worth in year fifteen. An asset financier is asking something much easier to answer: if it came to it, could I identify this thing, take it away and sell it? A finished tiny home answers that well. A half-built brick extension answers it terribly. The same classification that rules the unit out for a bond is what makes asset finance possible.`,
      },
      {
        type: "p",
        text: `Three things follow from that, and they change how you should shop.`,
      },
      {
        type: "p",
        text: `The first is security, and it's worth asking about early. A bond needs a title deed to attach to, which ties it to land you own. Finance on a movable unit is a different arrangement, so if your site is family land, a farm or a rented stand, ask the provider what it takes as security before anything else. The decision is theirs, not ours.`,
      },
      {
        type: "p",
        text: `The term is short, too. Asset finance runs over a handful of years rather than decades, and the provider we refer buyers to typically structures it over five.`,
      },
      {
        type: "p",
        text: `And it's a credit decision about you, not a valuation of a property. Your credit record and affordability carry the application. There's no bond registration, no conveyancer and no transfer duty in the process.`,
      },

      { type: "h2", text: "The five-year term is the thing to plan around" },
      {
        type: "p",
        text: `A bond usually runs for twenty years or more. The provider we refer buyers to typically structures finance on a unit like this over five. Same capital, a quarter of the time or less. That, far more than the interest rate, is what sets the monthly number.`,
      },
      {
        type: "p",
        text: `The table below uses our own prices to show the shape of it. **These are capital only.** They divide the price by the term and ignore interest, fees, the deposit and VAT, so a real instalment will be higher than every figure here. They're a floor, not a quote. We're not a credit provider and can't quote you one. What they do show is what the term does.`,
      },
      {
        type: "table",
        caption:
          "What the term does to the monthly figure: capital only, before interest, fees, deposit and VAT",
        head: ["Unit", "Price ex VAT", "Over 5 years", "Over 20 years, for scale"],
        rows: [
          ["X-Fold folding home", R(folding), capitalPerMonth(folding, 60), capitalPerMonth(folding, 240)],
          ["Expandable home", R(expandable), capitalPerMonth(expandable, 60), capitalPerMonth(expandable, 240)],
          ["Apple cabin", R(apple), capitalPerMonth(apple, 60), capitalPerMonth(apple, 240)],
          ["Glamping capsule", R(capsule), capitalPerMonth(capsule, 60), capitalPerMonth(capsule, 240)],
        ],
      },
      {
        type: "p",
        text: `The twenty-year column isn't an option on these units. It's there to show what you give up when a bond is off the table. Without interest, as in the table, the five-year figure is four times the twenty-year one. Add interest and the gap narrows, but the five-year instalment stays far higher, and that's easy to underestimate when you budget for a tiny home. If you've been mentally pricing a R1 million house at bond rates and you assume a ${R(expandable)} unit will feel like pocket change, the first instalment will come as a surprise.`,
      },
      {
        type: "callout",
        title: "What this should change about how you shop",
        text: `Work out what you can service **over five years** and shop for that number, not the one you could service over twenty. The gap between those two numbers is the gap between the [X-Fold](/folding-homes) end of the range and the [glamping capsule](/glamping-capsules) end, and it's far better to find that out before you've chosen a unit than after.`,
      },

      { type: "h2", text: "The routes that exist, cheapest money first" },
      {
        type: "ol",
        items: [
          `An access bond or further advance, if you already own property with equity. It's usually the cheapest money available and the longest term, because the bank is lending against the house it already holds rather than against the new unit. It's worth checking before anything else.`,
          `Third-party asset finance, the movable-asset structure described above. ${site.finance}. Ask us when you request a quote and we'll point you to the provider.`,
          `A personal loan from your own bank. Depending on your circumstances and its lending criteria, your existing bank may simply lend you the money as an unsecured personal loan. It's faster and less fussy about what you're buying, at a rate that reflects that, and realistic at the lower end of the range rather than for a capsule.`,
          `Cash, in stages. That works here in a way it never does with [conventional building](/blog/prefab-vs-building-a-house-south-africa), because the units are separate products with published prices. An [outdoor kitchen](/outdoor-kitchens) or an X-Fold now and a second unit later is a real plan, not a fantasy.`,
        ],
      },

      { type: "h2", text: "What you need before you apply" },
      {
        type: "p",
        text: `The provider's requirements are theirs and can change, but an application generally needs:`,
      },
      {
        type: "ul",
        items: [
          `A valid South African ID or passport.`,
          `Your latest three months' bank statements.`,
          `Payslips or proof of income.`,
          `A good credit record.`,
          `A deposit, which may be required depending on the unit.`,
        ],
      },
      {
        type: "p",
        text: `Have one more number ready: the **total cost of getting the home delivered, set up and connected**, not the unit price. Delivery is quoted separately on distance and site access, and groundwork and connections are real money. That total is what has to be funded, and an application built on the sticker price alone tends to come up short at exactly the wrong moment.`,
      },
      {
        type: "callout",
        title: "Not financial advice",
        text: `We sell homes, not credit. Nothing here is a credit quotation, an offer of finance or advice about your circumstances. The provider's rates, terms and requirements are theirs, and they change. Get the agreement in writing and read what it says about ownership, early settlement and what happens if you fall behind.`,
      },
      {
        type: "p",
        text: `If the finance answer points you to a smaller unit than you'd hoped for, it's better to learn that now. The [expandable homes](/expandable-homes) from ${R(expandable)} ex VAT are the cheapest fully self-contained option, and the whole range is on the [housing pods page](/housing-pods) with its prices.`,
      },
      {
        type: "cta",
        text: `Price the unit first. The finance conversation is a lot shorter once you know the number.`,
        href: "/quote",
        label: "Get an instant quote",
      },
    ],
    faqs: [
      {
        q: "Do you offer rent-to-own on a tiny home?",
        a: "No. We're not a registered financial institution, so we don't offer in-house financing, rent-to-own terms or instalments. You either pay for a home in full or finance it through an outside provider, subject to that provider's credit approval. We can point you to the finance option when you request a quote.",
      },
      {
        q: "How is a tiny home financed in South Africa?",
        a: `${site.finance}. The provider we refer buyers to finances the unit as a movable asset rather than as property, in broadly the same lending category as a truck or earthmoving equipment, because banks don't generally classify these units as permanent residential structures. Approval rests on your credit record and affordability, not on a property valuation.`,
      },
      {
        q: "How long is the finance term on a tiny home?",
        a: "Around five years is typical with the provider we refer buyers to. That's much shorter than a home loan, which usually runs for twenty years or more, and the term sets the monthly instalment more than the interest rate does. Budget against a five-year term, not a bond-length one, because on the same capital the five-year instalment is far higher.",
      },
      {
        q: "Can I put a tiny home on my home loan or bond?",
        a: "Usually not as a new bond on the unit itself. Banks don't generally classify these units as permanent residential structures, so they fall outside what a home loan is secured against. Some lenders will consider a prefabricated home that's fixed to a permanent foundation and complies with the National Building Regulations, and others won't consider it at all. Our article on prefab home loans sets out where the major banks stand. Drawing on a bond you already have, through an access bond or a further advance, is a separate option worth asking your bank about.",
      },
      {
        q: "Do I need to own the land to finance a tiny home?",
        a: "Possibly not, but ask the provider before you plan around it. A bond needs a title deed to attach to. Finance on a movable unit is a different arrangement, so if your site is family land, a farm or a rented stand, that's the first question to put to the provider. The decision is theirs, not ours.",
      },
      {
        q: "What do I need to apply for finance on a tiny home?",
        a: "Generally a valid SA ID or passport, your latest three months' bank statements, payslips or proof of income, and a good credit record. A deposit may be required, depending on the unit. Have the total delivered and installed cost ready, not only the unit price, because that's the amount you actually have to fund.",
      },
    ],
    references: [
      {
        title: "National Credit Act 34 of 2005",
        publisher: "South African Government",
        url: "https://www.gov.za/documents/national-credit-act",
        note: "The framework behind the instalment-agreement and registered-credit-provider points: what makes a rent-to-own arrangement a credit agreement in substance.",
        checked: "2026-10-16",
      },
      {
        title: "National Credit Act: Determination of threshold for credit provider registration",
        publisher: "South African Government",
        url: "https://www.gov.za/documents/national-credit-act-determination-threshold-credit-provider-registration-11-may-2016-0000",
        note: "Government Notice 513 of 11 May 2016, which set the registration threshold at nil, so a credit provider must be registered however little credit it extends. The Act's original text above still shows the old threshold.",
        checked: "2026-10-16",
      },
      {
        title: "National Credit Regulator",
        publisher: "NCR",
        url: "https://www.ncr.org.za/",
        note: "The regulator that registers credit providers, and where a provider's registration can be checked under Registrants → Credit Providers.",
        checked: "2026-10-16",
      },
      {
        title: "Prefab homes: will the bank grant you a bond?",
        publisher: "ooba Home Loans",
        url: "https://www.ooba.co.za/resources/prefab-homes/",
        note: "Source for the position that some major South African banks decline prefabricated structures while others will bond them subject to a fixed foundation and National Building Regulations compliance.",
        checked: "2026-10-16",
      },
    ],
  },

  /* =============================================================== 14 ==== */
  {
    slug: "modular-homes-south-africa-explained",
    seoTitle: "What Is a Modular Home? Modular vs Prefab",
    title: "What is a modular home? Modular, prefab and flat-pack explained",
    description:
      "What is a modular home, and how is it different from prefab or flat-pack? Plain definitions, which of our units is which, and what approval it needs.",
    datePublished: "2026-10-07",
    dateModified: "2026-10-29",
    keywords: [
      "what is a modular home",
      "modular vs prefab",
      "difference between modular and prefab homes",
      "what is a prefab home",
    ],
    imageProduct: "expandable-homes",
    readingMinutes: 6,
    body: [
      {
        type: "p",
        text: `A modular home is a home built away from your site as one or more complete sections, called modules. They are carried in on a truck and set down on a prepared base. The walls, floor, roof and, usually, the plumbing and wiring are made before the home reaches your property. On site, the work is the base, the placing and the connections to water, power and drainage.`,
      },
      {
        type: "p",
        text: `In South Africa the word travels with several others: prefab, flat-pack, container home, pod, tiny home. People use them loosely, and sellers pick whichever one suits what they make, so the word on its own tells you little about the unit.`,
      },
      {
        type: "p",
        text: `This guide says what each word usually means and what modular does and does not change about approval. It also shows which of our own units fits which word, and what to ask before you buy. If you came here shopping for [modular homes in South Africa](/), our home page shows every range we sell.`,
      },

      { type: "h2", text: "What is the difference between modular, prefab and flat-pack?" },
      {
        type: "p",
        text: `Prefab is the widest of the three, and a modular home is one kind of prefab. Flat-pack is another kind: it arrives in panels or folded, not as a finished section. The table sets out how each word is usually used.`,
      },
      {
        type: "img",
        image: { src: "/images/products/folding-homes/unfold-mechanism-diagram.jpg", width: 1000, height: 1000, alt: "Diagram of the X-Fold assembled, flat-packed for transport, and unfolding." },
        caption: "Flat-pack in practice: the X-Fold assembled, folded flat for the truck, and unfolding.",
      },
      {
        type: "table",
        caption: "How each word is usually used",
        head: ["Word", "What it usually means"],
        rows: [
          ["Prefab (prefabricated)", "The widest term. Any building whose parts are made off site. A modular home is one kind of prefab."],
          ["Modular", "Built as complete three-dimensional sections away from the site, then delivered and set on a base."],
          ["Flat-pack or kit", "Delivered as panels or a folded frame, and put up or unfolded on site."],
          ["Expandable", "A module that travels folded or closed up, then opens out on site to a larger floor."],
          ["Container home", "A converted shipping container, so its width is fixed by the container."],
          ["Tiny home or pod", "A description of size and use. It says nothing about how the home was built."],
        ],
      },
      {
        type: "p",
        text: `These are our working definitions, written to help you compare what is on offer. They are not drawn from any regulation, and another supplier may use the words differently. When in doubt, ask how the unit arrives and what is still to be done when it lands.`,
      },

      { type: "h2", text: "Does a modular home still need building approval?" },
      {
        type: "p",
        text: `Yes. A home made off site is still a building once it is on your land and someone lives in it. George Municipality's building control notice puts the national rule plainly: "The National Building Regulations and Building Standards Act requires submission of building plans to and approval by the Municipality before any construction work commences" ([George Municipality](https://www.george.gov.za/notices/obtain-building-plan-approval-before-commencing-with-construction/)). The same notice lists stop-work orders and compliance notices among the consequences of building first.`,
      },
      {
        type: "p",
        text: `So the approval question is the same for a modular home as for a brick one. The detail of which route applies, a permanent building or a temporary one, is in our [guide to building approval](/blog/building-approval-south-africa-what-you-need). For the wider choice between the two, our guide to [prefab versus building a house](/blog/prefab-vs-building-a-house-south-africa) weighs the money, time, paperwork, finance and resale of each route.`,
      },

      { type: "h2", text: "How does a modular home show it meets the building regulations?" },
      {
        type: "p",
        text: `If the way it is built is not covered by the South African National Standards, it shows it meets the regulations through a rational design or an Agrément certificate. A building control officer will want to know how the system shows it meets the regulations.`,
      },
      {
        type: "p",
        text: `Agrément South Africa, a public entity of the National Department of Public Works and Infrastructure, was set up "to assess innovative, non-standardised construction products and systems". Its own guidance says: "As per the National Building Regulations and Building Standards Act, unconventional building methods can only be deemed to satisfy by way of rational design or Agrément certification" ([Agrément South Africa FAQ](https://agrement.co.za/faq/)).`,
      },
      {
        type: "p",
        text: `In practice, that gives two routes:`,
      },
      {
        type: "ol",
        items: [
          `A rational design. A registered professional, usually an engineer, takes responsibility for showing that the structure meets the regulations for your particular building, and signs for it.`,
          `An Agrément certificate. The building system itself has been assessed and certified. Agrément South Africa says a certificate is valid for three years, subject to annual fees and audits, and it publishes a list of [active certificates](https://agrement.co.za/active-certificates/) that anyone can look through.`,
        ],
      },
      {
        type: "p",
        text: `Agrément also says its certificates can help a system gain acceptance with regulatory authorities and with financial institutions. If you will need a loan, ask the lender about this before you choose a unit.`,
      },

      { type: "h2", text: "How do you choose the best modular home?" },
      {
        type: "p",
        text: `Whichever supplier you are talking to, including us, these questions separate one offer from another.`,
      },
      {
        type: "ol",
        items: [
          `How does it arrive? Flat, as a closed module, or fully built. This decides how much work happens on your site.`,
          `What is already inside? Bathroom, kitchen, plumbing, wiring. A unit without plumbing needs a bathroom fitted on site, or a shared ablution block, before anyone can live in it.`,
          `What base does it need? A slab, plinths or something else, and who builds it.`,
          `Can the truck reach the site? Large fully built units need a route an oversized truck can use.`,
          `Which route will the plans submission use? A rational design for your building, or a certificate for the system, and who provides the paperwork. For our own units, engineers at the companies that build them sign off the design, and the paperwork comes from those companies, so ask us for it early.`,
          `What is left out of the price? For our own units, that is groundwork, service connections, council plan approval, VAT and transport, all quoted or arranged separately.`,
        ],
      },

      { type: "h2", text: "Which of our units is modular, and which is flat-pack?" },
      {
        type: "p",
        text: `Our homes and cabins arrive in one of three ways: flat, as a single module that expands, or fully built.`,
      },
      {
        type: "p",
        text: `The [X-Fold](/folding-homes) is the flat-pack one. It arrives flat on a truck and unfolds on site into a weather-tight, insulated room. It comes wired for electricity and has no plumbing, so a bathroom is a job for a local installer. It is prefab, and it is flat-pack rather than modular.`,
      },
      {
        type: "p",
        text: `The [expandable homes](/expandable-homes) are expandable modules. Each one is delivered as a single module, and the 6m and 12m sizes expand on site, opening out to a much larger floor than they take up on the truck. The plumbing and electrics are already installed when it arrives. Of everything we sell, this is the closest to the usual picture of a modular home. It is a full home in one section, made before it reaches you, with a bathroom, a kitchen and, on the larger sizes, bedrooms.`,
      },
      {
        type: "p",
        text: `The [Apple Cabins](/apple-cabins), [Glamping Capsules](/glamping-capsules) and [Nature Cabins](/nature-cabins) are fully built modules. Here is how each one arrives. The Apple Cabins arrive fully assembled. The Glamping Capsules are delivered and placed on site with no on-site construction. The Nature Cabin arrives fully built and needs only its final connections to services. Because it comes on an oversized cargo truck, the site has to be reachable on roads that don't need a 4x4.`,
      },
      {
        type: "p",
        text: `None of our units is a converted shipping container. If you are weighing one up, our [comparison of pods, container homes and wendy houses](/blog/housing-pod-vs-container-home-vs-wendy-house) covers the differences.`,
      },

      { type: "h2", text: "Where can you see the difference for yourself?" },
      {
        type: "p",
        text: `The labels matter less once you can see the ranges next to each other. Our [housing pods guide](/housing-pods) puts our homes and cabins side by side, with their prices and what a unit price does and does not include. Start there if you are still choosing between a folding room, an expandable home and a fully built cabin. You can also browse [every range we sell](/) from the home page. If you are in or near Gauteng, [walk in to our showroom in Centurion](/contact#viewing) on any weekday between 09:00 and 16:00 and look at the build quality for yourself.`,
      },
      {
        type: "p",
        text: `This article is general information about building terms and the approval framework. It is not legal advice. Your municipality's building control office decides what it needs for your site.`,
      },
    ],
  },

  /* =============================================================== 15 ==== */
  {
    slug: "what-is-included-in-a-prefab-house-price",
    seoTitle: "What Is Included in a Prefab House Price?",
    title: "What is included in a prefab house price?",
    description:
      "What is included in a prefab house price: what our two-bedroom units come with as standard, which upgrades cost extra, and how to compare two quotes.",
    datePublished: "2026-10-07",
    dateModified: "2026-10-07",
    keywords: [
      "what is included in a prefab house price",
      "what does a prefab home price include",
      "what comes standard in a prefab house",
      "does a prefab house price include a kitchen",
      "prefab house hidden costs",
    ],
    imageProduct: "glamping-capsules",
    leadImage: { src: "/images/products/expandable-homes/exterior-hero-dusk.jpg", width: 2000, height: 857, alt: "Long white Expandable Home with lit windows and glass doors at dusk." },
    readingMinutes: 7,
    body: [
      {
        type: "p",
        text: `What a prefab house price includes depends on the specification behind it. Read the price as the unit and the fittings that specification lists as standard, and nothing around the unit unless the quote says otherwise. On our two-bedroom units, the price includes insulated walls, double glazing, a bathroom, and the plumbing and wiring inside, with a kitchen on the expandable homes. The base, the connections to services, council approval, transport to your site and VAT come on top.`,
      },
      {
        type: "p",
        text: `Our current [two-bedroom prefab house prices](/expandable-homes) are on the expandable homes page, and the capsule prices are on the [glamping capsules](/glamping-capsules) page. Those pages, not this post, carry the figures. A price on its own cannot show what it buys, so we go through that here, item by item, for both of our two-bedroom ranges.`,
      },
      {
        type: "p",
        text: `Further down are the upgrades each range charges extra for, and what to check line by line when you set another supplier's quote beside ours. Our [housing pods page](/housing-pods) covers the smaller units, for when one bedroom or an open-plan room is enough.`,
      },

      { type: "h2", text: "What does the price of a two-bedroom expandable home include?" },
      {
        type: "p",
        text: `The rooms, the fittings in them and the shell around them. Two bedrooms come as standard on the two larger sizes, the 6m and the 12m, and the 12m can be laid out with more. Both sizes have a fully fitted bathroom with a separate shower, and a kitchen of basic stainless-steel cabinetry and a sink, with no appliances.`,
      },
      {
        type: "p",
        text: `The shell is in the price as well. The frame is galvanised steel, and the walls are panels insulated with EPS, which is expanded polystyrene. The floor is timber-look vinyl. The windows are aluminium-framed double glazing with fly screens, and the entry door is sliding glass. You choose where the windows and the door go, and the size cards for the 6m and 12m say how many windows each one comes with.`,
      },
      {
        type: "p",
        text: `The plumbing and wiring inside the unit come as standard on every size. Joining them to your property is a separate job, which we come to below.`,
      },

      { type: "h2", text: "What comes standard in a two-bedroom glamping capsule?" },
      {
        type: "p",
        text: `A bathroom with premium fittings, a geyser, multi-layer insulation, complete plumbing and electrical, interior and exterior lighting, what our glamping capsules page calls intelligent front-door access, and the double glazing. All of that is standard on every capsule model. The glazing runs from floor to ceiling and wraps around each room.`,
      },
      {
        type: "img",
        image: { src: "/images/products/glamping-capsules/interior-ensuite.jpg", width: 1200, height: 896, alt: "Ensuite bathroom inside a Glamping Capsule with a rain shower and a stone basin on a floating vanity." },
      },
      {
        type: "p",
        text: `In the core range, the 9.5m and 11.5m capsules have two bedrooms either side of a central bathroom, and the 11.5m adds a balcony. The Space range is a more premium build. Its D8 has two bedrooms and a bathroom with a tub, and the D7 is available as a two-bedroom on request. Other sizes and layouts can be ordered too, so check that the layout on your quotation is the one you want.`,
      },
      {
        type: "p",
        text: `Every capsule arrives fully built, and our [guide to modular homes](/blog/modular-homes-south-africa-explained) explains what that means next to flat-pack and expandable units. The standard list leaves out the kitchen and the air conditioning, which are optional on every model.`,
      },

      { type: "h2", text: "Which upgrades are priced on top?" },
      {
        type: "p",
        text: `The expandable homes offer the same upgrades on every size. You can swap the EPS walls for polyurethane insulation in a metal carved board panel, change the vinyl to waterproof SPC laminate, or add a full glass front wall. The insulation and the flooring are priced by floor area, so they scale with the size you choose.`,
      },
      {
        type: "p",
        text: `One of those is not optional everywhere. Our expandable homes page says the metal carved board [resists salt-air corrosion](/blog/prefab-homes-coast-salt-air) and is required on coastal sites. If you are pricing a 6m for a plot in Ballito, price it with that panel from the start, because the standard wall is not the one you will be buying.`,
      },
      {
        type: "p",
        text: `The core capsules list central air conditioning, a kitchen sold by the metre, under-floor heating, motorised curtains and a skylight with a roller shade. The Space range has a longer list: a full kitchen, under-floor heating, smart double-track curtains, thicker polyurethane insulation, a skylight with an electric sunshade, a fully enclosed balcony and an HD projector with a screen. The capsule page says the extras it lists are a selection, so ask about anything you want that is not there.`,
      },

      { type: "h2", text: "Does a prefab house price include a kitchen?" },
      {
        type: "p",
        text: `Not always, and the word kitchen can mean very different things. On the two-bedroom expandable homes, the standard price includes the kitchen's stainless-steel cabinetry and sink, without appliances. On the capsules it is an extra, and the capsule page describes two different kitchens. The core range's is basic cabinetry with a sink and a stone top, sold by the metre, with no appliances. The Space range's full kitchen has a stone countertop, a sink, a double stove and an oven.`,
      },
      {
        type: "p",
        text: `So before you compare a capsule with an expandable home, add the kitchen you want to the capsule. Leave it off and the gap between the two looks smaller than it is.`,
      },
      {
        type: "p",
        text: `With any supplier, ask what the kitchen contains: cabinets and a sink, or appliances as well, and which ones. Of the kitchens described here, only the Space range's full kitchen comes with appliances.`,
      },

      { type: "h2", text: "What sits outside the price of the unit?" },
      {
        type: "p",
        text: `Treat everything around the unit as outside its price until a quote says otherwise: the base it stands on, the connections to water, sewerage and power, council approval, transport to your site and VAT. Our [housing pod cost guide](/blog/housing-pod-cost-south-africa) and our guide to [where you can put a pod](/blog/where-can-you-put-a-housing-pod) go through each of them. Connecting the wiring also needs a certificate of compliance from a registered electrician, which our [building approval guide](/blog/building-approval-south-africa-what-you-need) explains.`,
      },

      { type: "h2", text: "How do you compare two prefab house quotes?" },
      {
        type: "p",
        text: `Match the two specifications line by line before you look at either total. Check:`,
      },
      {
        type: "ul",
        items: [
          `the kitchen, and whether it comes with appliances`,
          `the bathroom: a shower or a bath, and what heats the water (a geyser is standard in our capsules)`,
          `what the walls are insulated with and, on a coastal site, whether the exterior is made for salt air`,
          `the windows and doors: how many there are, and whether they are double-glazed`,
          `the floor area, because a lower headline price on a much smaller unit can work out [dearer per square metre](/blog/is-a-prefab-home-cheaper-than-building)`,
          `what the guarantee covers, and for how long`,
        ],
      },
      {
        type: "p",
        text: `Then check how each price treats VAT. VAT is charged at the standard rate of 15% on goods and services supplied by registered vendors ([SARS](https://www.sars.gov.za/types-of-tax/value-added-tax/)). If one quote is marked ex VAT and the other includes it, add 15% to the first before you compare them. A supplier that is not registered for VAT does not charge it, so ask which applies.`,
      },
      {
        type: "p",
        text: `If a quote is silent on any of these, ask the supplier to put the answer in writing before you weigh one total against the other.`,
      },

      { type: "h2", text: "How do you get a quotation for one of our units?" },
      {
        type: "p",
        text: `It starts on the product page and ends with a formal quotation. Every price on our product pages is ex VAT, and the headline price is for the unit alone. The size you choose sets the base price in the configurator, and the total updates as you add finishes and modules. Extras pricing there is provisional until your formal quotation confirms it line by line. Treat a configured total as a guide, and the quotation as the number.`,
      },
      {
        type: "p",
        text: `Transport to your site is quoted separately, on distance and access. Installation on site is its own line too, within your quotation. Ask whether our turnkey service covers your area and your unit. Where it does, we can arrange the groundwork, connections and installation, or you can use your own contractors. Nothing in this post is a quotation.`,
      },

      { type: "h2", text: "Where do you start pricing a two-bedroom unit?" },
      {
        type: "p",
        text: `On the product page, with the specification open beside the price. Choose a two-bedroom size on the [expandable homes page](/expandable-homes) and add any upgrade your site calls for, such as the coastal wall panel. Write down what the page lists as standard. For a capsule, do the same on the [glamping capsules page](/glamping-capsules), and add the kitchen if you want it, and ask about air conditioning on a Space model. Then add what sits outside the unit, from the base to the VAT, before you compare your total with any other quote.`,
      },
    ],
  },

  /* =============================================================== 16 ==== */
  {
    slug: "mobile-homes-south-africa",
    seoTitle: "Mobile Homes South Africa: What Can You Buy?",
    title: "Mobile homes in South Africa: what can you buy, and which units can be moved again?",
    description:
      "Mobile homes in South Africa: what the law calls a mobile home, which prefab units can be moved again, and what a move needs at each end.",
    datePublished: "2026-10-07",
    dateModified: "2026-11-14",
    keywords: [
      "mobile homes South Africa",
      "mobile homes for sale",
      "relocatable homes South Africa",
      "can you move a prefab home",
    ],
    imageProduct: "folding-homes",
    leadImage: { src: "/images/products/folding-homes/exterior-lawn-1.jpg", width: 1584, height: 672, alt: "White X-Fold with a barred window and steel door in a suburban garden." },
    readingMinutes: 8,
    body: [
      {
        type: "p",
        text: `In South Africa, a mobile home is not the same thing as a caravan. Where municipal by-laws define the two, a caravan is a vehicle and a mobile home is an approved dwelling with its services connected. You can move one, but the building law counts putting it up again as erecting it, so check with building control at the new address before the move. Of our own ranges, the X-Fold is the one designed to fold back down and move.`,
      },
      {
        type: "p",
        text: `The words mobile home, park home, relocatable home and caravan get used for very different things, so it pays to know which one you are being sold. If you are comparing mobile homes for sale, start by asking whether you are looking at a vehicle or at a home that stands on a base.`,
      },
      {
        type: "p",
        text: `We start with what the law means by a mobile home, and why a move sends you back to the municipality. Then we look at which of our units can be moved again, and what a move needs at each end. If the words you are stuck on are prefab, modular and flat-pack, our guide to [what a modular home is](/blog/modular-homes-south-africa-explained) sorts those out first.`,
      },

      { type: "h2", text: "What counts as a mobile home in South Africa?" },
      {
        type: "p",
        text: `In everyday speech, almost anything that arrives ready-made on a truck gets called a mobile home. The law is narrower. Its clearest wording sits in by-laws that some municipalities make for parks for caravans and mobile homes.`,
      },
      {
        type: "p",
        text: `Take Drakenstein Municipality's Parks for Caravans and Mobile Homes By-law, published in the Western Cape Provincial Gazette in 2007. It defines a caravan as "any vehicle permanently fitted out for use by persons for living and sleeping purposes, whether or not such a vehicle is a trailer".`,
      },
      {
        type: "p",
        text: `A mobile home is a structure assembled off site and approved by the municipality, with its services connected. In the by-law's words, it is "designed to be used as a permanent dwelling". [Cederberg Municipality's by-law on the same subject](https://www.westerncape.gov.za/department-premier/files/wcg-blob-files?file=documents/gazette-2004-10-6181-provin04ex-exgaz6181-1c54bafb.pdf&type=file#page=197), gazetted in 2004, defines both words the same way.`,
      },
      {
        type: "p",
        text: `So a caravan is a vehicle, and a mobile home is a home. It is approved, connected to services and meant to be lived in for good. Mobile only means it can be moved. It does not make it a vehicle.`,
      },
      {
        type: "p",
        text: `The same by-laws explain the park in park home. A park is land used for caravans or mobile homes. The by-law sets rules for running one: a site plan filed with the municipality, marked-out sites, space between units, and water and ablutions to a set standard. It also limits how long anyone may live in a caravan in a park, and how many sites may be lived on permanently unless the municipality approves more. If you are looking at a park home in a holiday resort, ask the park what its approval allows before you buy.`,
      },

      { type: "h2", text: "Do you need approval again when a unit moves?" },
      {
        type: "p",
        text: `Yes, as we read the Act, and again at every address the unit moves to. Under the [National Building Regulations and Building Standards Act](https://www.gov.za/documents/national-building-regulations-and-building-standards-act-16-apr-2015-1302), a building includes any structure "whether of a temporary or permanent nature" that is used to accommodate people. The Act's definition of erecting a building includes "re-erection". And section 4(1) says no one may erect a building that needs plans without the local authority's written approval first.`,
      },
      {
        type: "p",
        text: `Read together, those mean that a unit lifted off one site and set down on another is being erected again, as far as the Act is concerned. The municipality where it lands decides on it afresh. The approval from the first address does not travel on the truck.`,
      },
      {
        type: "p",
        text: `A unit that will only stand somewhere for a stated time, such as a site office for one contract, has a separate route. The Act lets the national building regulations deal with temporary buildings, and they do so in regulation A23. That route is still an application, not an exemption. Drakenstein's [Building Control By-law](https://www.westerncape.gov.za/department-premier/files/wcg-blob-files?file=documents/gazette-2020-03-8220-8220-gaz-13-march-2020-d48966d7.pdf&type=file#page=12), for one, lists temporary buildings under regulation A23 among the buildings that need the municipality's approval. Our [guide to building approval](/blog/building-approval-south-africa-what-you-need) explains how the temporary route works and what happens when the period runs out. None of this is legal advice, and building control at each address has the final word.`,
      },

      { type: "h2", text: "Can a prefab home be moved after it is installed?" },
      {
        type: "p",
        text: `Some can, and in our range the one designed for it is the [X-Fold folding home](/folding-homes). It travels flat and unfolds where it will stand, without a specialist crew. When it needs to go somewhere else, you fold it back down, load it and set it up at the new site. That is the point of the design.`,
      },
      {
        type: "img",
        image: { src: "/images/products/folding-homes/unfold-mechanism-diagram.jpg", width: 1000, height: 1000, alt: "Diagram of the X-Fold assembled, flat-packed for transport, and unfolding." },
        caption: "The X-Fold assembled, folded flat for the truck, and unfolding again.",
      },
      {
        type: "p",
        text: `Several of its uses depend on being able to move it. A site office folds down when the job finishes and goes to the next site. A storeroom on a farm or yard moves when the operation does. Bought instead of a wendy house, it is a room you can fold down and take with you if you move house.`,
      },
      {
        type: "p",
        text: `Our other homes and cabins arrive ready-made. The [expandable homes](/expandable-homes) travel as one module and open out on site. The [Apple Cabins](/apple-cabins) come fully assembled and are installed by professionals. The [glamping capsules](/glamping-capsules) and [Nature Cabins](/nature-cabins) come fully built and are placed on a prepared site. If you think you will want to move one of these later, ask us before you order rather than after.`,
      },

      { type: "h2", text: "What does moving a unit involve?" },
      {
        type: "p",
        text: `Moving a prefab home is a job with steps at both ends, not just a drive. Say an X-Fold has been the site office on a contract near Rustenburg, and the next job is outside Polokwane. The move would run in roughly this order:`,
      },
      {
        type: "ol",
        items: [
          `Phone building control in the municipality where it is going, and have the approval or temporary authorisation in place before anything else.`,
          `Get the new base ready. An X-Fold needs a level concrete slab or properly levelled precast plinths, just as it did at the first site.`,
          `Have the power disconnected. Unless someone added a bathroom on site, an X-Fold has power and nothing else to undo.`,
          `Fold it down and lift it onto the truck. That takes a crane or a forklift, with room to use it, at both ends.`,
          `Set it on the new base, unfold it and have it reconnected.`,
        ],
      },
      {
        type: "p",
        text: `A slab cannot come with you, so budget for a base at every address the unit will stand on, not just the first.`,
      },
      {
        type: "p",
        text: `An X-Fold that has had a bathroom fitted on site asks more of a move. The water and drainage have to be undone with the power before the lift, and made good again at the new site. Our guide to [what is included in a prefab house price](/blog/what-is-included-in-a-prefab-house-price) lists the costs that sit outside the unit itself, and a move brings most of them back.`,
      },

      { type: "h2", text: "What does the truck need at each end?" },
      {
        type: "p",
        text: `Room to work, at both addresses. The truck has to reach the spot, and the crane or forklift needs space to lift. Our guide on [where you can put a housing pod](/blog/where-can-you-put-a-housing-pod) covers what stops a delivery at the gate, from narrow driveways to overhead cables. Every one of those checks applies again on the way out.`,
      },
      {
        type: "p",
        text: `Size matters on the road as well. A load bigger or heavier than the road rules allow travels as an abnormal load, and that needs a permit from the provincial authority. The [Western Cape Government's permit page](https://www.westerncape.gov.za/mobility/service/permits-abnormal-loads-and-vehicles), for example, says the requirements depend on the size and nature of the load. Applications must go in well before the travel date, and a permit's conditions can include traffic assistance. Ask whoever quotes the transport whether the permit and any escort are in the price.`,
      },
      {
        type: "p",
        text: `A folding unit has the easiest time of it, because the X-Fold ships flat and stacks on a truck. A fully built unit travels at its full size, so check early whether yours counts as an abnormal load.`,
      },

      { type: "h2", text: "When is a relocatable unit the right choice?" },
      {
        type: "p",
        text: `When the work moves, or might. Site offices, staff accommodation and secure storerooms are all X-Fold uses, and each of them can follow a project from one site to the next. Our guide to [staff accommodation and site offices](/blog/staff-accommodation-units-south-africa) works through that kind of purchase.`,
      },
      {
        type: "p",
        text: `If the home is for a parent at the bottom of the garden and will stay put, being able to move it matters less than what is inside. A bathroom and a kitchen of its own will count for more, and the expandable homes include both on every size. If you will need finance, our guide to [home loans for prefab homes](/blog/prefab-home-finance-south-africa) explains why a unit that can move is financed differently.`,
      },

      { type: "h2", text: "What do we do, and what do you arrange?" },
      {
        type: "p",
        text: `We deliver to all nine provinces and quote each delivery for its address, because distance and access set the cost. For an X-Fold, we arrange the crane or forklift that offloads it and quote it with the delivery. If you would rather not organise the groundwork yourself, ask about our turnkey service.`,
      },
      {
        type: "p",
        text: `We also supply each unit's dimensions and specifications for your plans submission. The approval itself is between you and your municipality, and no supplier can tell you in advance what it will decide.`,
      },

      { type: "h2", text: "What should you do next?" },
      {
        type: "p",
        text: `Start with how often the unit will move. If it will follow the work, the [folding homes](/folding-homes) page has the X-Fold's full specification. If it will move once, or maybe never, choose it for what you need inside it.`,
      },
      {
        type: "p",
        text: `Then make two calls before any money changes hands. One is to building control where the unit will first stand. The other is to whoever will move it, with photographs of the way in to the site. Our [showroom in Centurion](/contact#viewing) has units you can stand inside before you decide, and you can walk in on any weekday between 09:00 and 16:00.`,
      },
      {
        type: "p",
        text: `After that, every later move starts the same way: with a call to building control at the new address.`,
      },
    ],
  },

  /* =============================================================== 17 ==== */
  {
    slug: "prefab-homes-coast-salt-air",
    seoTitle: "Coastal Prefab Homes in SA: Salt Air & Specs",
    title: "Prefab homes on the coast: what does salt air do, and what should you specify?",
    description:
      "Buying a prefab home for the South African coast? What salt air does to steel, the exterior panel we require near the sea, and the coastal rules to check.",
    datePublished: "2026-10-07",
    dateModified: "2026-10-29",
    keywords: [
      "prefab homes Cape Town",
      "prefab homes coast South Africa",
      "prefab home salt air",
      "coastal management line",
      "prefab homes KZN",
    ],
    imageProduct: "expandable-homes",
    leadImage: { src: "/images/products/expandable-homes/scenic-coastal.jpg", width: 2000, height: 1500, alt: "White Expandable Home in coastal dunes at sunset with the sea behind." },
    readingMinutes: 6,
    body: [
      {
        type: "p",
        text: `Salt air rusts steel faster than inland air does, so a prefab home going to the coast needs an exterior made for it. On our X-Fold folding homes and expandable homes, that's the metal carved board panel, and we require it on coastal sites. And before you buy, check whether a coastal management line affects your plot.`,
      },
      {
        type: "p",
        text: `That holds anywhere from the West Coast round to the KwaZulu-Natal North Coast.`,
      },

      { type: "h2", text: "What salt does to steel" },
      {
        type: "p",
        text: `It speeds up rust. Metal corrodes when a film of moisture sits on it, and sea salt dissolved in that film [makes the reaction much faster](https://www.branz.co.nz/documents/1207/FS_Metal_Corrosion_1_v3.pdf). The [international standard](https://www.evs.ee/en/iso-9223-2012) that classifies how corrosive the air is in a given place names airborne salinity as a key factor, alongside humidity and sulphur dioxide.`,
      },
      {
        type: "img",
        image: { src: "/images/blog/rust-streaks-on-painted-steel.webp", width: 1000, height: 666, alt: "Rust streaks running down a painted steel panel below a corroded bolt." },
      },
      {
        type: "p",
        text: `Galvanising doesn't make a frame immune, either. In tests by BRANZ, New Zealand's building research body, galvanised steel at its coastal site generally corroded faster than the same parts at its rural site. Salt travels, too. Wind off the sea carries it inland, so a plot with no sea view can still be exposed.`,
      },
      {
        type: "p",
        text: `That's New Zealand research, and their coast isn't ours. The chemistry is the same, though. It's why we treat the coast as part of the specification, not as a finish you pick.`,
      },
      {
        type: "p",
        text: `The parts most at risk are the ones the rain doesn't reach. You might expect the walls facing the sea to suffer most, but sheltered spots, like wall faces under an eave or a deck, [often collect the most salt](https://www.branz.co.nz/documents/1209/FS_Metal_Corrosion_3_v2.pdf) because rain never rinses them. An exposed roof gets washed every time it rains. A sheltered wall just keeps collecting salt.`,
      },
      {
        type: "p",
        text: `That's also why the same metal sheet can be [recommended for a roof in a harsh coastal setting but not for wall cladding](https://www.branz.co.nz/documents/1207/FS_Metal_Corrosion_1_v3.pdf). So when you compare units for the coast, ask what the walls are made of as well as the roof.`,
      },

      { type: "h2", text: "What we specify on each range" },
      {
        type: "p",
        text: `It depends on the range. On ours, near the sea, it works like this.`,
      },
      {
        type: "p",
        text: `The standard panels on our [X-Fold folding homes](/folding-homes) corrode in salt air. So near the coast the X-Fold takes the metal carved board exterior instead, and we require it there. It replaces the standard panel exterior and comes in a wide choice of colours and textures.`,
      },
      {
        type: "p",
        text: `The [expandable homes](/expandable-homes) have a galvanised steel frame, with EPS insulated wall panels as standard. On a coastal site the walls change to the polyurethane metal carved board panel, which resists salt-air corrosion and insulates better than the standard panel. Inland, it's an insulation upgrade. At the coast, it's part of the specification.`,
      },
      {
        type: "p",
        text: `The [Nature Cabin](/nature-cabins) has a steel structure behind its timber-look exterior, and for a coastal site we specify the cabin for salt air on the quotation.`,
      },
      {
        type: "p",
        text: `Then there are the Apple Cabins and glamping capsules. There's no coastal option to tick in the configurator for these, so we confirm the right coastal specification on your formal quotation.`,
      },
      {
        type: "p",
        text: `Our [outdoor kitchens](/outdoor-kitchens) have a corrosion-resistant galvanised steel frame, an aluminium-alloy shell and rust-resistant aluminium switches and sockets. Resistant is the honest word. Salt still settles on them, so they need the same rinsing as anything else near the sea.`,
      },
      {
        type: "p",
        text: `If you're still deciding between kinds of prefab home, our guide to [what a modular home is](/blog/modular-homes-south-africa-explained) explains how they compare.`,
      },

      { type: "h2", text: "How the quote knows your site is coastal" },
      {
        type: "p",
        text: `It goes by the delivery address. When you build a [quote on our site](/quote), it checks the town and suburb against the coastal places it recognises. If the address is in a coastal town and you're pricing an X-Fold or an expandable home, it adds the coastal panel to the quote by itself. You'll see it marked as included because your address is a coastal site, and you can't remove it.`,
      },
      {
        type: "p",
        text: `If the address is in a coastal province (the Western Cape, Eastern Cape, KwaZulu-Natal or Northern Cape) but the town isn't on its list, the quote asks you outright whether the site is near the sea. It won't issue the quote until you answer. An address in a landlocked province is treated as inland.`,
      },
      {
        type: "p",
        text: `We built it that way because no town list can hold every coastal suburb, and guessing wrong in the inland direction means a unit that rusts. If you're not sure, say yes. We'll confirm the specification with you when we prepare the formal quotation.`,
      },

      { type: "h2", text: "Looking after it by the sea" },
      {
        type: "p",
        text: `Rinse off the salt that rain can't reach. Washing down surfaces exposed to wind-driven salt spray is [basic maintenance](https://www.branz.co.nz/documents/1209/FS_Metal_Corrosion_3_v2.pdf), and so is recoating protective finishes. Get the maintenance recommendations for each product and follow them. For a unit on the coast, that means:`,
      },
      {
        type: "ul",
        items: [
          `Hose down the sheltered walls, the areas under overhangs and the underside of any deck with fresh water, more often than you would inland.`,
          `Look for scratches or chips in the exterior finish and get them touched up before rust gets a start.`,
          `Ask us how often the outside of your unit should be washed, and keep the answer with your paperwork.`,
        ],
      },

      { type: "h2", text: "Coastal rules to check before you buy" },
      {
        type: "p",
        text: `Building approval works at the coast the way it does anywhere else. The [National Building Regulations and Building Standards Act](https://www.gov.za/documents/national-building-regulations-and-building-standards-act-16-apr-2015-1302) says no one may put up a building that needs plans without the local authority's written approval first. Our guide to [building approval](/blog/building-approval-south-africa-what-you-need) walks through how that works for a prefab unit.`,
      },
      {
        type: "p",
        text: `Close to the shore, there's another layer. The [Integrated Coastal Management Act](https://www.gov.za/documents/national-environmental-management-integrated-coastal-management-act) sets up a coastal protection zone, where the use of land next to the shore can be "managed, regulated or restricted". Part of the point is to protect people and property from "dynamic coastal processes", sea-level rise included. And under the Act as [amended and consolidated](https://leap.unep.org/en/akn/za/act/2008/24/eng%402023-06-30), the MEC responsible in each coastal province sets coastal management lines and may prohibit or restrict building seaward of them.`,
      },
      {
        type: "p",
        text: `These lines are real, and they're mapped. The Western Cape Government, for one, publishes coastal management lines for the West Coast District, marking an area where development is ["prohibited or controlled"](https://gis.westerncape.gov.za/server2/rest/services/DEADP/Coastal_Management_Lines_West_Coast/MapServer/info/iteminfo?f=pjson). If your plot is anywhere near the high-water mark, ask the municipality whether a coastal management line or the coastal protection zone affects it, and do that before you pay for anything. This is general information, not legal advice. The municipality and the province have the final word on any particular plot.`,
      },

      { type: "h2", text: "What to do next" },
      {
        type: "p",
        text: `Start with the address. Put your delivery address into the quote and see whether it flags the site as coastal. Then compare the coastal panel on the [expandable homes page](/expandable-homes), or on the X-Fold if a folding unit suits you better.`,
      },
      {
        type: "p",
        text: `Make a couple of calls early, too. Ask the municipality's building control office about approval and any coastal line on the plot, and ask us to confirm the coastal specification for the unit you have in mind. And if you're near Centurion, [walk in to our showroom](/contact#viewing) on any weekday between 09:00 and 16:00 and stand inside our units before you decide.`,
      },
    ],
  },

  /* =============================================================== 18 ==== */
  {
    slug: "before-you-pay-a-deposit-on-a-tiny-home",
    seoTitle: `Before You Pay a Deposit on a Tiny Home`,
    title: `What to check before you pay a deposit on a tiny home`,
    description:
      `Before you pay a deposit on a tiny home: see it in person, check who you are paying, get the whole job in writing and know what cancelling would cost.`,
    datePublished: "2026-10-30",
    keywords: [
      "how to buy a tiny home safely",
      "tiny home deposit",
      "deposit on a tiny home",
      "before you pay a deposit",
      "Consumer Protection Act deposit",
    ],
    imageProduct: "expandable-homes",
    leadImage: { src: "/images/products/expandable-homes/exterior-front-elevation.jpg", width: 2000, height: 1333, alt: "Front of an Expandable Home with a gabled roof, glass doors and two windows." },
    readingMinutes: 6,
    body: [
      {
        type: "p",
        text: `Stand inside the home, check who you're paying, get the whole job in writing, and know what cancelling would cost. Do all of that before any money leaves your account. Run the same checks if you're ordering units for a business, such as [staff housing](/staff-accommodation) or a lodge.`,
      },
      {
        type: "p",
        text: `Here's where the deposit sits in our own process. You [choose and customise your home](/) and see the price as you build it, then you confirm the order with a deposit. That's the point where your home goes into production. So everything below belongs before it.`,
      },
      { type: "h2", text: `See it, measure it, then decide` },
      {
        type: "p",
        text: `Photographs are kind to small buildings. A render is kinder still. The only way to know whether the bedroom takes your bed, whether the ceiling feels low, or how the doors close, is to stand inside the real thing.`,
      },
      {
        type: "p",
        text: `That's why our homes are standing at our showroom in Centurion. You can walk in on any weekday between 09:00 and 16:00, with no appointment: [here's how to find it](/contact#viewing). When you come out, bring a tape. Open the cupboards, look at the joins, check the door widths.`,
      },
      {
        type: "p",
        text: `If a seller can't show you the actual unit, or something built to the same specification, ask yourself why before you pay.`,
      },
      { type: "h2", text: `Check who you're actually paying` },
      {
        type: "p",
        text: `A website and a set of photographs prove very little. A registered company name, a physical place you can visit and a phone number a person answers prove a lot more.`,
      },
      {
        type: "p",
        text: `Our registered name, Tiny Homes (Pty) Ltd, is on our home page. Whoever you buy from, you can look a company up on the [Companies and Intellectual Property Commission's company search](https://www.cipc.co.za/) and check that the name on the invoice is a real, registered business.`,
      },
      {
        type: "p",
        text: `Then check where the money goes. Criminals can [break into a business's email account and write as if they were that business](https://www.sabric.co.za/how-to-stay-safe/), so an email saying a seller's banking details have changed deserves a phone call before you act on it. If you ever get a message like that, from us or anyone else, phone the business on the number printed on its website, not the number in the email, and confirm before you pay.`,
      },
      { type: "h2", text: `Get the whole job on paper, base and delivery included` },
      {
        type: "p",
        text: `Whoever you buy from, the work around the unit (the base, the connections, delivery and offloading) belongs in the paperwork before the deposit. Our [terms](/terms) set out what our prices cover. We've written about [what a prefab house price includes and how to compare quotes](/blog/what-is-included-in-a-prefab-house-price), so here's the short version for the deposit stage.`,
      },
      {
        type: "p",
        text: `On our side, the online quote lists its own terms at the foot of the quote, so read them alongside the list below. Before you pay a deposit, to us or anyone, make sure the paperwork shows:`,
      },
      {
        type: "ol",
        items: [
          `The exact model, size and specification, including finishes and any extras you chose.`,
          `What's included and what's excluded, line by line, with VAT shown.`,
          `Delivery to your address, offloading and any craneage.`,
          `Who prepares the base and connects water, sewerage and power.`,
          `What the deposit secures, and what happens to it if you cancel.`,
        ],
      },
      {
        type: "p",
        text: `The law backs you on this. Where the Consumer Protection Act applies, a written consumer agreement has to come with [a copy of its terms in plain language, setting out an itemised breakdown of what you owe](https://www.gov.za/sites/default/files/gcis_document/201409/321864670.pdf).`,
      },
      {
        type: "p",
        text: `Buying through a company or trust? Read this part. The Act [doesn't apply to a sale where the buyer is a company, trust or other juristic person whose asset value or annual turnover reaches the threshold the Minister sets](https://www.gov.za/sites/default/files/gcis_document/201409/321864670.pdf), so a buyer like that can't count on the rights in this post and should check what its own contract says. And if you buy solely on a description or a sample, the Act says [what's delivered must match it in all material respects](https://www.gov.za/sites/default/files/gcis_document/201409/321864670.pdf). That's a good reason to keep the specification you were quoted on.`,
      },
      { type: "h2", text: `Settle the site before the money` },
      {
        type: "p",
        text: `The other questions to settle are about your property: whether the municipality wants plans, what the home will stand on, and whether a truck can reach the spot.`,
      },
      {
        type: "p",
        text: `Our [terms](/terms) set out who prepares the site and what happens if a truck can't reach your spot, so read them before you order. We'd much rather you sent us photographs of the route in before you order. Our guide on [where you can put a housing pod](/blog/where-can-you-put-a-housing-pod) walks through the municipality, the base, services and access in the order they matter.`,
      },
      {
        type: "p",
        text: `Ask about delivery terms too. Unless the agreement says otherwise, the Act makes it an implied condition that [goods are delivered on the agreed date at the agreed place, and stay at the supplier's risk until you accept delivery](https://www.gov.za/sites/default/files/gcis_document/201409/321864670.pdf). Read what your agreement says before you sign it.`,
      },
      { type: "h2", text: `Sort out finance before you commit` },
      {
        type: "p",
        text: `If you need finance, get the answer before you pay a deposit, not after. Finance on our homes is through a third-party provider, subject to credit approval, and the decision is theirs. Our [guide to financing a prefab home](/blog/prefab-home-finance-south-africa) explains why these homes are usually financed differently from a house with a bond.`,
      },
      {
        type: "p",
        text: `Whoever offers you credit, check that they're on the [National Credit Regulator's register of credit providers](https://www.ncr.org.za/register_of_registrants/registered_cp.php). The NCR is [the body that registers credit providers](https://www.ncr.org.za/index.php/departments/registrations-compliance), and the register can be searched by name. If anyone offers to let you pay off a home in instalments before it's yours, our [rent-to-own guide](/blog/rent-to-own-tiny-home-south-africa) lists the questions to ask.`,
      },
      { type: "h2", text: `What the deposit does, and what cancelling could cost` },
      {
        type: "p",
        text: `With us, the deposit is the moment your home goes into production, so before you pay it, ask us what happens to the deposit if you cancel, and get the answer in writing.`,
      },
      {
        type: "p",
        text: `Where the Consumer Protection Act applies, it gives you a right to [cancel an advance order, and lets a supplier ask for a reasonable deposit and charge a reasonable cancellation fee](https://www.gov.za/sites/default/files/gcis_document/201409/321864670.pdf). What counts as a reasonable cancellation charge depends on things like how much notice you give and the general practice in the industry. That right doesn't cover special-order goods, which the Act defines as goods a supplier was required or expected to procure, create or alter specifically to satisfy your requirements. A home configured to your specification may fall into that category. If the cancellation terms matter to your decision, have someone qualified read them before you sign.`,
      },
      {
        type: "p",
        text: `While a supplier holds your deposit, the Act says it [must not treat that money as its own and must look after it with reasonable care](https://www.gov.za/sites/default/files/gcis_document/201409/321864670.pdf).`,
      },
      { type: "h2", text: `If something goes wrong` },
      {
        type: "p",
        text: `Start with the supplier, in writing, and keep copies of everything: the quotation, the agreement, proof of payment and any emails. If that doesn't resolve it, you can [escalate the complaint to the Consumer Goods and Services Ombud](https://www.cgso.org.za/), the industry ombud set up in line with the Consumer Protection Act. This is general information, not legal advice. For your own contract, speak to a qualified person.`,
      },
      { type: "h2", text: `Ask us the awkward questions before you pay` },
      {
        type: "p",
        text: `Start with the paperwork. If you're buying units for a business, [send us a business enquiry](/contact#business) using the button below, and we'll come back to you with a formal quotation. If you're buying a home for yourself, [build your quote](/quote) and you'll see every extra listed line by line. Then check what you have against the list above, and ask us about anything that isn't clear before you pay a deposit.`,
      },
    ],
  },
  /* =============================================================== 19 ==== */
  {
    slug: "buying-prefab-buildings-for-a-business",
    seoTitle: `Buying Prefab Buildings for a Business in SA`,
    title: `Buying prefab buildings for a business: what to have ready before you ask for a quote`,
    description:
      `Buying prefab buildings for staff, guests or a site? What to tell us, what to settle on site and what to ask the municipality before we quote.`,
    datePublished: "2026-11-08",
    keywords: [
      "prefab buildings for sale",
      "modular site buildings",
      "prefab buildings for a business",
      "buying prefab buildings",
      "prefab site office and staff units",
    ],
    imageProduct: "folding-homes",
    leadImage: { src: "/images/products/folding-homes/site-installations-collage.png", width: 1376, height: 768, alt: "Render of rows of white X-Fold units laid out in a grid on an open site at sunrise." },
    readingMinutes: 5,
    body: [
      {
        type: "p",
        text: `If you're buying prefab buildings for a business, the quotation we send back can only be as exact as your enquiry. So the business enquiry on our [contact page](/contact#business) asks for the same things every time: your company name, what the units will be used for, where they will go, and how many you're looking at, with the range if you know it. We'll come back to you with a formal quotation.`,
      },
      {
        type: "p",
        text: `Those questions look short. Each of them hides decisions, and the more of them you've made before you write, the closer the quote is to the job you're actually planning. Here's what sits behind each answer.`,
      },
      { type: "h2", text: `The use you name decides which range you're pricing` },
      {
        type: "p",
        text: `Our ranges were built for different work, and the use you give us usually narrows the choice on its own.`,
      },
      {
        type: "ul",
        items: [
          `**Rooms for on-site staff, farm workers or construction and mining crews.** That's the [X-Fold](/folding-homes): an insulated room that arrives flat on a truck and can be stacked where ground space is tight. It comes wired for electricity, with no plumbing.`,
          `**Self-contained staff units.** [Expandable homes](/expandable-homes) give mine, lodge, security or estate staff their own bathroom and kitchen in each unit, so there's no shared ablution block to build.`,
          `**A site office.** An X-Fold unfolds into a weather-tight site office and folds back down for the next site, so it moves with the work as a relocatable building. If you need something closer to a permanent office than a site cabin, an expandable home arrives with plumbing, electrics and a bathroom.`,
          `**Guest suites for a lodge or resort.** [Glamping capsules](/glamping-capsules), [nature cabins](/nature-cabins) and [Apple Cabins](/apple-cabins) arrive fully built, so you add suites without a building site.`,
          `**Shared facilities on an estate.** [Outdoor kitchens](/outdoor-kitchens) give [an estate or apartment scheme](/blog/prefab-homes-on-estates-south-africa) a communal braai facility.`,
        ],
      },
      {
        type: "img",
        image: { src: "/images/products/glamping-capsules/exterior-capsule-row-dusk.jpg", width: 1376, height: 768, alt: "Render of three white Glamping Capsules with lit interiors on wooden decks at dusk." },
        caption: "A render of Glamping Capsules set out as lodge guest suites.",
      },
      {
        type: "p",
        text: `If the job is housing staff, decide on ablutions before you count units. Shared block or a bathroom in every unit changes which range you want and what else goes on site, and our [staff accommodation guide](/blog/staff-accommodation-units-south-africa) works through that choice properly. Our page on [staff accommodation units](/staff-accommodation) compares the units side by side.`,
      },
      {
        type: "p",
        text: `A lodge might want guest suites and staff rooms on the same property. If that's you, list them separately in the enquiry, because each range has its own site needs.`,
      },
      { type: "h2", text: `Where they will go: the site behind the town name` },
      {
        type: "p",
        text: `The enquiry asks for the town and province, and the more we know about the site and the last stretch of road, the better we can plan the delivery.`,
      },
      {
        type: "p",
        text: `What we'll want to know about the site itself:`,
      },
      {
        type: "ol",
        items: [
          `**How a truck gets in.** X-Folds arrive flat on a truck and are offloaded by crane or forklift. Expandable homes arrive as a module and need a truck close by. Nature cabins come on an oversized cargo truck, so if the road in is a track that needs an off-road vehicle, the cabin can't be delivered there.`,
          `**What each unit stands on.** A level slab or properly levelled plinths for every unit. On a temporary site too: a unit that stands out of level doesn't close properly.`,
          `**Which services are ready, and who's doing them.** Ask us what has to be ready on site before delivery for the range you're buying, and put the groundwork on your programme from the start.`,
        ],
      },
      {
        type: "p",
        text: `If the units are split across sites, give us every address. Staff housing at a farm yard and a site office at a quarry down the road are different deliveries, so list each address with its own access notes.`,
      },
      { type: "h2", text: `How many, and in what order` },
      {
        type: "p",
        text: `Give us the full number you're planning, even if you'll want them in stages, and tell us how you'd like the phases to fall. Staff rooms before the guest suites, the site office before everything else, a block of units per building phase on an estate: whatever matches the way your project actually runs.`,
      },
      { type: "h2", text: `Ask the municipality before you sign off the order` },
      {
        type: "p",
        text: `A prefab unit is still a building in law. The [National Building Regulations and Building Standards Act](https://www.gov.za/sites/default/files/gcis_document/201504/act-103-1977.pdf) defines a building as any structure, temporary or permanent, used for accommodating people, for storing or selling goods, or for rendering a service. That covers staff housing, but it also covers a site office and a lockable storeroom. The same Act says nobody may put up a building that needs plans without the local authority's prior written approval.`,
      },
      {
        type: "p",
        text: `There's a land-use question too. Under the [Spatial Planning and Land Use Management Act](https://www.gov.za/sites/default/files/gcis_document/201409/367305-8act16of20.pdf), land may be used only for the purposes its land use scheme allows. A permitted use can be changed with the approval of a Municipal Planning Tribunal, or of a municipal official where the municipality has authorised one to decide that kind of application. Housing a crew on farmland or adding guest suites to a property can be a zoning matter as well as a building one.`,
      },
      {
        type: "p",
        text: `This is general information. The municipality's building control and planning offices decide what your units need, and housing workers on your own land carries obligations to take up with your own legal adviser. Our [building approval guide](/blog/building-approval-south-africa-what-you-need) sets out the routes in more detail, so you know what to ask.`,
      },
      { type: "h2", text: `What to put in the email` },
      {
        type: "p",
        text: `Copy this list into your enquiry and fill in what you can. Blanks are fine: they tell us what to ask you next.`,
      },
      {
        type: "ol",
        items: [
          `Company name, and your name and phone number.`,
          `What the units are for: staff rooms, self-contained staff units, site offices, guest suites or shared facilities.`,
          `The range, if you know it.`,
          `Every site address, with town and province.`,
          `How a truck reaches each site, and anything that makes the last stretch hard.`,
          `What the units will stand on, and which services are in or planned.`,
          `How many units in total, and how you'd like the phases to fall.`,
          `Where you are with the municipality.`,
        ],
      },
      {
        type: "p",
        text: `Email a business enquiry from our [contact page](/contact#business) with those answers, and we'll come back to you with a formal quotation.`,
      },
    ],
  },
  {
    slug: "prefab-homes-on-estates-south-africa",
    seoTitle: `Prefab Homes on Estates: What to Check First`,
    title: `Putting prefab homes on an estate or resort scheme: what to settle before you order`,
    description:
      `Putting prefab units on an estate or resort scheme in South Africa? What the estate's rules, zoning and building approval ask of you before you order.`,
    datePublished: "2026-11-15",
    keywords: [
      "prefab homes for estates south africa",
      "prefab units on an estate",
      "prefab units for a resort scheme",
      "estate rules for prefab homes",
      "prefab homes body corporate approval",
    ],
    imageProduct: "expandable-homes",
    leadImage: { src: "/images/products/expandable-homes/scenic-bushveld.jpg", width: 2000, height: 1500, alt: "Render of an Expandable Home on a timber deck among acacia trees and aloes in the bushveld." },
    readingMinutes: 6,
    body: [
      {
        type: "p",
        text: `Before you order prefab units for an estate or a resort scheme, find out who has to say yes, and in what order. On an estate, that means its own rules first, then the municipality: whether the land may be used this way, and whether the units need approved plans. Then work out how water, sewer and power reach every unit. A quotation can price the units. It can't tell you whether the estate will let them in.`,
      },
      {
        type: "p",
        text: `Here's how we'd work through it with you.`,
      },
      { type: "h2", text: `The estate's rules come before the council's` },
      {
        type: "p",
        text: `An estate run by an association or a body corporate is a community scheme in law. The [Community Schemes Ombud Service Act](https://www.gov.za/sites/default/files/gcis_document/201409/a92011.pdf) defines a community scheme as any arrangement with shared use of and responsibility for land and buildings. It names a sectional title scheme, a share block company and a home or property owners' association established to administer a property development among them. The same Act calls the scheme's rules, constitution, conditions and similar provisions its governance documentation: the papers that control how private areas and common areas are used and occupied.`,
      },
      {
        type: "p",
        text: `On a sectional title scheme, the [Sectional Titles Schemes Management Act](https://www.gov.za/sites/default/files/gcis_document/201409/a82011.pdf) says the scheme is run by rules covering the use and enjoyment of the sections and the common property, and those rules bind the body corporate, the owners and anyone living in a section.`,
      },
      {
        type: "p",
        text: `So before you choose a range, ask the managing agent or the association for those documents and read them for:`,
      },
      {
        type: "ol",
        items: [
          `Rules on exterior finishes, colours, roof shapes and materials.`,
          `Whether plans go to the estate, for example to an aesthetics or architectural committee, before they go to the municipality.`,
          `Where on a property a structure may stand, and what may go on common ground.`,
          `Rules on contractors, heavy vehicles and access through the gate.`,
        ],
      },
      {
        type: "p",
        text: `If you and the association disagree about how the scheme is being run, the Ombud Service provides a dispute resolution service for disputes about the administration of a community scheme between people with a material interest in it.`,
      },
      {
        type: "p",
        text: `[Expandable homes](/expandable-homes) come in a wide choice of exterior colours and finishes: brick, timber-grain, plain or textured. Outdoor kitchens come in colours from white and navy to grey, charcoal and green, chosen to match existing buildings. Send us the guidelines with your enquiry. Extras you choose are confirmed line by line on your formal quotation, which you can then show the committee.`,
      },
      {
        type: "img",
        image: { src: "/images/products/expandable-homes/brochure-hero.jpg", width: 2000, height: 1201, alt: "Render of an Expandable Home in a timber-grain finish on a deck beside a lake at sunset." },
      },
      { type: "h2", text: `Then the land use scheme: is this use allowed at all?` },
      {
        type: "p",
        text: `Rental units, guest suites for a resort, staff housing and a shared braai area are all uses of land, and the municipality's land use scheme decides which uses a property may have. Under the [Spatial Planning and Land Use Management Act](https://www.gov.za/sites/default/files/gcis_document/201409/367305-8act16of20.pdf), an approved land use scheme has the force of law and binds every owner and user of land, and land may be used only for the purposes the scheme permits. A permitted use can be changed with the approval of a Municipal Planning Tribunal, or of a municipal official where the municipality has authorised one to decide that kind of application.`,
      },
      {
        type: "p",
        text: `If you're the developer, check whether the approvals the estate already holds cover what you want to add. If you're the estate's managing body adding units to common ground, the same question applies to that ground. The municipality's town planning office is the place to ask.`,
      },
      { type: "h2", text: `And building approval for the units themselves` },
      {
        type: "p",
        text: `A prefab unit is a building in law. The [National Building Regulations and Building Standards Act](https://www.gov.za/sites/default/files/gcis_document/201504/act-103-1977.pdf) defines a building as any structure, temporary or permanent and whatever it's made of, used to accommodate people, and it says nobody may put up a building that needs plans without the local authority's prior written approval.`,
      },
      {
        type: "p",
        text: `Our [building approval guide](/blog/building-approval-south-africa-what-you-need) sets out the routes in more detail, so you know what to ask building control. On an estate, line the estate's sign-off and the council's up so neither is waiting on the other.`,
      },
      {
        type: "p",
        text: `This is general information. The estate's managing body and the municipality decide what your scheme needs, and the legal questions belong with your own attorney or town planner.`,
      },
      { type: "h2", text: `Plan water, sewer and power to every unit before the units arrive` },
      {
        type: "p",
        text: `The units we'd suggest for an estate come with their services built in. Every expandable home has its plumbing and electrics installed in the factory, with a bathroom and kitchen in every size. An [outdoor kitchen](/outdoor-kitchens) has its plumbing and electrical embedded. It comes with an outdoor distribution box with leakage protection and a cement-board base, and arrives ready to use when it's connected.`,
      },
      {
        type: "p",
        text: `What the scheme has to sort out is getting water, sewer and power to the spot where each unit will stand. On a sectional title scheme, the body corporate controls, manages and administers the common property for the benefit of all owners. So where those routes cross common property, speak to the body corporate before any trench crosses it. Each expandable home also needs a level slab or properly levelled plinths of its own.`,
      },
      {
        type: "p",
        text: `Ask us what has to be ready on site before delivery for the range you're buying, and put the groundwork on your programme from the start.`,
      },
      { type: "h2", text: `Rooms for estate staff, and the braai everyone shares` },
      {
        type: "p",
        text: `An estate or resort may need rooms for its own people as well as homes or suites for owners and guests. Expandable homes work as self-contained units for estate staff, each with its own bathroom and kitchen, so there's no shared ablution block to build. Our [staff accommodation guide](/blog/staff-accommodation-units-south-africa) works through that choice in full.`,
      },
      {
        type: "p",
        text: `For residents, an outdoor kitchen gives an estate or apartment scheme a communal braai facility. Because it will stand on ground everyone shares, get the association's or the body corporate's approval for where it goes before you order.`,
      },
      {
        type: "img",
        image: { src: "/images/products/outdoor-kitchens/kitchen-braai-dusk.jpg", width: 2000, height: 1500, alt: "Render of an Outdoor Kitchen with its lit canopy raised over a braai, sink and cabinets, beside a house at dusk." },
      },
      {
        type: "p",
        text: `If you're also buying units for other sites, our guide to [buying prefab buildings for a business](/blog/buying-prefab-buildings-for-a-business) covers the rest of the enquiry.`,
      },
      { type: "h2", text: `What to send with your enquiry` },
      {
        type: "p",
        text: `Our business enquiry asks for your company name, what the units will be used for, where they will go and how many you're looking at. For an estate, add:`,
      },
      {
        type: "ol",
        items: [
          `The estate or scheme's name, the town and province, and where on the property each unit will stand.`,
          `The range, if you know it, and whether every unit should be finished the same way.`,
          `The estate's design guidelines and any rules that touch new structures.`,
          `Where you are with the estate's approval and with the municipality.`,
        ],
      },
      {
        type: "p",
        text: `Email a business enquiry from our [contact page](/contact#business) with the estate's guidelines attached, and we'll come back to you with a formal quotation.`,
      },
    ],
  },
  {
    slug: "adding-guest-suites-to-a-lodge",
    seoTitle: `Adding Guest Suites to a Lodge: What to Settle First`,
    title: `Adding guest suites to a working lodge: what to settle before the units arrive`,
    description:
      `Adding prefab guest suites to a lodge or guest farm? What to settle on land use, building approval, delivery access and services before the units arrive.`,
    datePublished: "2026-11-25",
    keywords: [
      "modular lodge",
      "tiny house lodge",
      "tiny homes resort",
      "lodge accommodation units",
      "adding guest suites to a lodge",
    ],
    imageProduct: "nature-cabins",
    leadImage: { src: "/images/products/nature-cabins/exterior-two-cabins.jpg", width: 1600, height: 1200, alt: "Product picture of two timber-look Nature Cabins with glazed fronts in a misty forest clearing at dawn." },
    readingMinutes: 6,
    body: [
      {
        type: "p",
        text: `If you want more suites at a lodge that's already taking bookings, settle the paperwork and the site before you settle the unit. Check that your land may be used for more guest accommodation, find out what building control wants for the units, plan how a delivery truck reaches each spot without crossing your guests' path, and get water, power and sewerage to every slab before anything arrives. Get those right and the day the suites arrive is short and quiet.`,
      },
      {
        type: "p",
        text: `Here's how we'd work through it with you.`,
      },
      { type: "h2", text: `Why units that arrive built suit a lodge that stays open` },
      {
        type: "p",
        text: `The hardest thing about adding rooms to a lodge is the building site. Brickwork, deliveries of sand and cement, and a crew on the property for weeks sit badly next to guests who came for the quiet.`,
      },
      {
        type: "p",
        text: `Our [nature cabins](/nature-cabins), [glamping capsules](/glamping-capsules) and [Apple Cabins](/apple-cabins) arrive fully built. There's no on-site assembly programme for a nature cabin: after it's placed on a prepared site, only the final connections to water, electricity and sewerage remain. Capsules arrive the same way, so a lodge adds suites without closing to guests for a construction programme.`,
      },
      {
        type: "p",
        text: `Each nature cabin has its own fitted bathroom, so the main building carries less. That matters at a lodge where the ablutions are already busy.`,
      },
      { type: "h2", text: `Check your use rights before you choose a unit` },
      {
        type: "p",
        text: `This is the question to answer first, because no quotation can answer it for you. Adding guest suites is a question about land use as much as about building.`,
      },
      {
        type: "p",
        text: `Under the [Spatial Planning and Land Use Management Act](https://www.gov.za/sites/default/files/gcis_document/201409/367305-8act16of20.pdf), your municipality's land use scheme has the force of law and binds every owner and user of land, and land may be used only for the purposes the scheme permits. A permitted use can be changed with the approval of a Municipal Planning Tribunal, or of a municipal official where the municipality has authorised one to decide that kind of application.`,
      },
      {
        type: "p",
        text: `Many schemes allow some uses only with the municipality's say-so. The Western Cape's [Land Use Planning Act](https://www.wcpp.gov.za/sites/default/files/Western%20Cape%20Land%20Use%20Planning%20Act%2C%20Act%203%20of%202014.pdf) calls this a consent use: a use permitted in a particular zoning with the approval of a municipality. And municipalities can attach conditions to guest accommodation that go beyond the zoning label. Laingsburg's [Guest Accommodation Policy](https://www.laingsburg.gov.za/sites/default/files/Notices/Guest%20Accommodation%20Policy%20-%20approved%20on%2007%20September%202010%20%28003%29-converted.pdf), for example, lets its council determine or restrict the number of units in a resort development and lay down conditions to limit their impact.`,
      },
      {
        type: "p",
        text: `So the rights your lodge trades under today may or may not cover more suites. Ask the municipality's town planning office, with your erf or farm number and the approvals you already hold, whether the extra suites fit them or need an application.`,
      },
      { type: "h2", text: `Building plans, and the certificate at the end` },
      {
        type: "p",
        text: `A prefab suite is a building in law. The [National Building Regulations and Building Standards Act](https://www.gov.za/sites/default/files/gcis_document/201504/act-103-1977.pdf) counts any structure used to accommodate people as a building, whether it's temporary or permanent and whatever it's made of. Nobody may put up a building that needs plans without the local authority's prior written approval.`,
      },
      {
        type: "p",
        text: `Under the same Act, once a building is finished the owner asks the local authority in writing for a certificate of occupancy, and it issues one if it is satisfied the building was put up in line with the Act and the conditions of its approval, and once the certificate for the electrical installation that the Act asks for has been handed in. Ask building control what it will want to see before your new suites take paying guests, and put that on your programme next to the delivery date.`,
      },
      {
        type: "p",
        text: `Our [building approval guide](/blog/building-approval-south-africa-what-you-need) sets out the routes in more detail, so you know what to ask.`,
      },
      {
        type: "p",
        text: `This is general information. The municipality decides what your lodge needs, and the legal questions belong with your own town planner or attorney.`,
      },
      { type: "h2", text: `Get the truck to each spot without crossing the guest areas` },
      {
        type: "p",
        text: `A nature cabin comes by oversized cargo truck, so a site that only an off-road vehicle can reach can't be served. Delivery is quoted on your location and on how easy the site is to reach.`,
      },
      {
        type: "p",
        text: `At a working lodge, that means walking the route before you pick the spots. Look at the gate, the turns on the farm road, low branches, soft ground after rain and anything overhead. Then look at where the route passes guest rooms, the pool or the dining deck. A spot with a beautiful view that the truck can't reach without driving past breakfast may not be the right spot.`,
      },
      {
        type: "p",
        text: `Tell us which spots you have in mind when you enquire, and we'll quote delivery for that site.`,
      },
      { type: "h2", text: `Have water, power and sewerage at every slab before delivery` },
      {
        type: "p",
        text: `The suite arrives finished. The site has to be finished too. For a nature cabin, water, electricity, sewerage and the foundation are the client's responsibility and must be completed before delivery, with the final connections made after the cabin is placed. For capsules, the groundwork, electrical and plumbing are completed before delivery, and we assist with site preparation.`,
      },
      {
        type: "p",
        text: `The part that catches lodges out is the existing supply. More suites mean more showers, more kettles and more flushing on the same borehole, the same electrical supply and the same sewage system. Ask your electrician and plumber whether what the lodge has today can carry the extra suites, before you fix how many to order.`,
      },
      { type: "h2", text: `Which range suits which kind of guest` },
      {
        type: "p",
        text: `The ranges suit different guests, so match the unit to the stay you sell.`,
      },
      {
        type: "p",
        text: `A nature cabin gives each guest a private room with its own fitted bathroom and a viewing terrace. A kitchen, air conditioning and a water heater are not part of the price, so it suits a lodge that feeds its guests in the main building.`,
      },
      {
        type: "p",
        text: `A glamping capsule puts rooms either side of the bathroom, wrapped in panoramic glazing. The bathroom and geyser are standard, and a kitchen and air conditioning are options, so a lodge that feeds its guests in the main building doesn't pay for kitchens it won't use.`,
      },
      {
        type: "p",
        text: `An Apple Cabin leads with its panoramic glass, has bathroom fittings in every size and a kitchenette in the larger sizes, and opens with a smart lock.`,
      },
      {
        type: "img",
        image: { src: "/images/products/glamping-capsules/exterior-mountain-resort.jpg", width: 1600, height: 1069, alt: "Product picture of a white Glamping Capsule with curved panoramic glazing and a railed terrace above golden grass and a rocky koppie." },
      },
      {
        type: "p",
        text: `If you're still deciding whether the numbers work at all, our guide to [starting a glamping business](/blog/start-a-glamping-business-south-africa) covers what the units cost and the costs that aren't the unit.`,
      },
      { type: "h2", text: `What to send with your enquiry` },
      {
        type: "p",
        text: `Our business enquiry asks for your company name, what the units will be used for, where they will go and how many units you're looking at. For a lodge, add:`,
      },
      {
        type: "ol",
        items: [
          `The lodge's name, the town and province, and a pin or sketch of where each suite will stand.`,
          `The route a truck would take from the public road to those spots.`,
          `Which range you're leaning towards, and whether guests will cook in the suite.`,
          `Where you are with the municipality on land use and building plans.`,
        ],
      },
      {
        type: "p",
        text: `Email a business enquiry from our [contact page](/contact#business) with your site sketch attached, and we'll come back to you with a formal quotation.`,
      },
    ],
  },
  {
    slug: "modern-prefab-homes-south-africa",
    seoTitle: `Modern Prefab Homes in South Africa: What to Check`,
    title: `Modern prefab homes for a business: what to check behind the word`,
    description:
      `Buying modern prefab homes for staff, guests or an estate? Look past the photos: check the frame, walls, glazing and what arrives fitted, then compare.`,
    datePublished: "2026-12-02",
    keywords: [
      "modern prefab homes south africa",
      "modern prefab homes",
      "modern prefab houses",
    ],
    imageProduct: "glamping-capsules",
    leadImage: { src: "/images/products/glamping-capsules/detail-panoramic-glass.jpg", width: 1024, height: 1024, alt: "Product picture of a white Glamping Capsule's curved floor-to-ceiling glass wall, reflecting acacia trees and dry grass." },
    readingMinutes: 5,
    body: [
      {
        type: "p",
        text: `"Modern" tells you how a prefab unit looks. It doesn't tell you how it's built, or what's inside it when it arrives. If you're buying units for staff, guests or a development, put the photos aside and ask every supplier for the written specification: the frame, the wall insulation, the windows and doors, and a plain list of what's fitted at the factory and what you arrange on site. Compare those lines across quotes, and get the same specification written against every unit you order.`,
      },
      {
        type: "p",
        text: `Here's what we'd look at, and how our own [modern prefab houses, cabins and capsules](/#homes) answer each question.`,
      },
      { type: "h2", text: `A styled picture isn't the specification` },
      {
        type: "p",
        text: `Pictures sell a modern unit: the glass, the timber look, the furniture, the view. Some of what you see in a picture may not be part of the unit at all.`,
      },
      {
        type: "p",
        text: `Our own [nature cabin page](/nature-cabins) says so in plain words. Its pictures are styled: the wood stove, freestanding bath and timber-lined walls are not part of the standard cabin, and the specification on the page lists what is.`,
      },
      {
        type: "img",
        image: { src: "/images/products/nature-cabins/interior-fireplace-lounge.jpg", width: 1200, height: 896, alt: "Styled product picture of a Nature Cabin lounge with a wood stove, timber-lined walls, armchairs and a glass gable opening onto a deck." },
        caption: `A styled picture: the wood stove and timber-lined walls are not part of the standard cabin.`,
      },
      {
        type: "p",
        text: `So ask every supplier the same thing about every picture you liked: which of these things are in the price? Then compare specification lists, not galleries. If a supplier hasn't given you a written specification, ask for it before you compare prices.`,
      },
      { type: "h2", text: `The frame and the walls` },
      {
        type: "p",
        text: `The frame disappears behind the finishes, so get it in writing. Our [expandable homes](/expandable-homes) have a galvanised steel frame. The [X-Fold](/folding-homes) is steel-framed too, and the nature cabin puts a timber-look exterior over a steel frame.`,
      },
      {
        type: "p",
        text: `For the walls, "insulated" isn't an answer. Ask what the panels are insulated with. Ours differ by range. The X-Fold and the expandable home come with EPS-insulated panels as standard, EPS being [expanded polystyrene](/blog/what-is-included-in-a-prefab-house-price). The expandable home can be upgraded to polyurethane metal carved board, which insulates better than the standard panel and resists salt-air corrosion, so it's required on coastal sites. The nature cabin has polyurethane-insulated walls as standard, and every [glamping capsule](/glamping-capsules) has multi-layer insulation.`,
      },
      {
        type: "p",
        text: `Then tell the supplier where the units will stand. Our nature cabins and capsules are specified for salt air on quotation when they go to the coast, and our guide to [prefab homes on the coast](/blog/prefab-homes-coast-salt-air) covers what to ask for there.`,
      },
      { type: "h2", text: `The glass is the look, so ask what keeps the room comfortable` },
      {
        type: "p",
        text: `Glass is what makes a unit look modern. Every capsule room is wrapped in floor-to-ceiling glazing. [Apple Cabins](/apple-cabins) lead with floor-to-ceiling panoramic glass. Nature cabins have glass windows and doors in aluminium frames. The expandable home has aluminium-framed windows with fly screens and a sliding glass entry door. The X-Fold, our plainest unit, has PVC windows, with aluminium frames as an upgrade. Each product page names the type of glazing in its specification.`,
      },
      {
        type: "p",
        text: `Ask what glazing is written on the quote and check it against that specification, then ask whether air conditioning is in the price. On some of our ranges it isn't: the nature cabin's price doesn't include air conditioning, a kitchen or a water heater, and on the capsules the kitchen and air conditioning are optional extras. If you're fitting out guest suites or staff rooms, find that line before you set a budget, not after.`,
      },
      { type: "h2", text: `What arrives fitted, and what you still arrange` },
      {
        type: "p",
        text: `This is where units that look alike can differ the most. Here's ours, range by range:`,
      },
      {
        type: "ul",
        items: [
          `Expandable homes: plumbing and electrics installed in the factory, a fitted bathroom, and a kitchen of basic stainless-steel cabinetry and a sink, with no appliances.`,
          `X-Fold: wired for electricity, with no plumbing. A bathroom or wet room is added by a local installer.`,
          `Nature cabins: a fully fitted bathroom. No kitchen, air conditioning or water heater.`,
          `Glamping capsules: a bathroom with premium fittings, a geyser, plumbing, electrics, interior and exterior lighting, and what we call intelligent front-door access.`,
          `Apple Cabins: bathroom fittings in every size, a kitchenette in the larger sizes, integrated lighting and plumbing, and smart-lock entry.`,
        ],
      },
      {
        type: "p",
        text: `Words like "smart" and "intelligent" need a question of their own. Ask the supplier how guests or staff will actually get in, who manages access, and what the feature needs on site to work.`,
      },
      {
        type: "p",
        text: `Everything around the unit is a separate question. Treat the base it stands on, the connections to water, sewerage and power, council approval, transport to your site and VAT as outside the price until a quote says otherwise. Our guide to [what a prefab house price includes](/blog/what-is-included-in-a-prefab-house-price) goes through it item by item.`,
      },
      { type: "h2", text: `A modern unit needs the same paperwork as any building` },
      {
        type: "p",
        text: `How a unit looks doesn't change the law. Under the [National Building Regulations and Building Standards Act](https://www.gov.za/sites/default/files/gcis_document/201504/act-103-1977.pdf), a building includes any structure used to accommodate people, whether it's temporary or permanent and whatever it's made of. Nobody may put up a building that needs plans without the local authority's prior written approval.`,
      },
      {
        type: "p",
        text: `The wiring has its own rule. The Department of Labour's [notes on the Electrical Installation Regulations](https://www.gov.za/sites/default/files/gcis_document/201409/35180gen258.pdf) say an electrical installation may not be connected to the supply unless a registered person has inspected and tested it and a certificate of compliance has been issued, and only a registered person may issue that certificate. That holds even for a unit that arrives wired.`,
      },
      {
        type: "p",
        text: `Our [building approval guide](/blog/building-approval-south-africa-what-you-need) sets out the routes. This is general information: your municipality decides what your site needs, and the legal questions belong with your own town planner or attorney.`,
      },
      { type: "h2", text: `Put the specification on every unit you order` },
      {
        type: "p",
        text: `When you're buying for staff housing, a lodge or an estate, ask for the quotation to set out the specification of each unit, so what arrives matches what you approved. Our guide to [buying prefab buildings for a business](/blog/buying-prefab-buildings-for-a-business) covers the site questions to settle before you ask for that quote.`,
      },
      {
        type: "p",
        text: `If you'd like to check the finishes with your own eyes, [come and stand inside the units at our showroom](/contact#viewing) in Sunderland Ridge, Centurion. Walk in on a weekday; there's no appointment to book.`,
      },
      {
        type: "p",
        text: `When you're ready, email a [business enquiry](/contact#business) with your company name, what the units will be used for, where they'll go, how many you need and which ranges you're comparing, and we'll come back to you with a formal quotation.`,
      },
    ],
  },
];

/* ------------------------------------------------------------- accessors */

export const blogSlugs = blogPosts.map((post) => post.slug);

export function getBlogPost(slug: string): BlogPost | undefined {
  return blogPosts.find((post) => post.slug === slug);
}

/**
 * Newest first, then by slug so the order is total and stable — two posts
 * sharing a date would otherwise sort differently between builds and churn
 * the sitemap.
 */
export const blogPostsByDate: BlogPost[] = [...blogPosts].sort((a, b) =>
  b.datePublished === a.datePublished
    ? a.slug.localeCompare(b.slug)
    : b.datePublished.localeCompare(a.datePublished),
);

/**
 * The "read next" pair at the foot of a post.
 *
 * Rotates through the list from the current post rather than always returning
 * the two newest. With ten posts sharing one publish date, "newest first"
 * meant every post pointed at the same two — which concentrates internal link
 * equity on two URLs and leaves the other seven reachable only from the index.
 * Walking forward cyclically gives every post inbound links from its
 * neighbours, and the order is deterministic, so the static build is stable.
 */
export function relatedPosts(slug: string, limit = 2): BlogPost[] {
  const index = blogPostsByDate.findIndex((post) => post.slug === slug);
  if (index === -1) return blogPostsByDate.slice(0, limit);
  const total = blogPostsByDate.length;
  return Array.from({ length: Math.min(limit, total - 1) }, (_, i) =>
    blogPostsByDate[(index + 1 + i) % total],
  );
}
