import {Await, useLoaderData, useRouteLoaderData, Link} from 'react-router';
import type {Route} from './+types/_index';
import type {RootLoader} from '~/root';
import {Suspense, useEffect, useRef, useState} from 'react';
import type {RecommendedProductsQuery} from 'storefrontapi.generated';
import {ProductItem} from '~/components/ProductItem';
import {siteOrigin} from '~/lib/seo';

// Hero photo on the Shopify CDN (1672×941). Rendered responsively via Hydrogen
// Homepage social-share image (og:image / twitter:image) — the homeware hero,
// so shared links preview with furniture, not the old streetwear photo.
const HERO_IMAGE = 'https://berlinhousewares.com/hero-bg.webp';

export const meta: Route.MetaFunction = ({matches}) => {
  const title =
    'Berlin Housewares — Shop Online, Experience Berlin in Person';
  const description =
    'The charm of Etsy. The speed of Amazon. The energy of Berlin. Shop custom crafts, everyday housewares, and trusted local services from makers at the Berlin Farmers Market and within 1 mile of 41 Clementon Rd. Pick up directly from the seller, or get your order delivered locally or shipped nationwide.';
  const origin = siteOrigin(matches);
  const url = `${origin}/`;
  return [
    {title},
    {name: 'description', content: description},
    {tagName: 'link', rel: 'canonical', href: url},
    {property: 'og:type', content: 'website'},
    {property: 'og:site_name', content: 'Berlin Housewares'},
    {property: 'og:title', content: title},
    {property: 'og:description', content: description},
    {property: 'og:url', content: url},
    {property: 'og:image', content: HERO_IMAGE},
    {name: 'twitter:card', content: 'summary_large_image'},
    {name: 'twitter:title', content: title},
    {name: 'twitter:description', content: description},
    {name: 'twitter:image', content: HERO_IMAGE},
    {
      'script:ld+json': {
        '@context': 'https://schema.org',
        '@type': 'OnlineStore',
        name: 'Berlin Housewares',
        url,
        description,
      },
    },
    {
      'script:ld+json': {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'Berlin Housewares',
        url,
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${origin}/search?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
    },
  ];
};

export async function loader(args: Route.LoaderArgs) {
  // The "Shop by category" tiles reuse the live departments already resolved by
  // the root loader (same real-time verticals as the nav) — no extra query here.
  return {...loadDeferredData(args)};
}

/** Filename-safe slug for a department, e.g. "Home & Garden" → "home-garden".
 *  Used to look up the department's art in CATEGORY_IMAGES below. */
function categorySlug(label: string): string {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// Department art for the "Shop by category" bento, keyed by slug. Hosted on the
// store's Shopify CDN (same origin as the hero). A slug with no entry here falls
// back to the branded gradient tile.
const CDN = 'https://cdn.shopify.com/s/files/1/0716/2609/6792/files';
const CATEGORY_IMAGES: Record<string, string> = {
  'home-garden': `${CDN}/home_and_decor.png?v=1792446975`,
  electronics: `${CDN}/electronics.png?v=1792446974`,
  'sporting-goods': `${CDN}/sporting_goods.png?v=1792446974`,
  'health-beauty': `${CDN}/health_and_beauty.png?v=1792446974`,
  'luggage-bags': `${CDN}/luggage_and_bags.png?v=1792446974`,
  'arts-entertainment': `${CDN}/art.png?v=1792446974`,
  hardware: `${CDN}/hardware.png?v=1792446974`,
  'apparel-accessories': `${CDN}/apparell.png?v=1792446974`,
};

function loadDeferredData({context}: Route.LoaderArgs) {
  const recommendedProducts = context.storefront
    .query(RECOMMENDED_PRODUCTS_QUERY)
    .catch((error: Error) => {
      console.error(error);
      return null;
    });

  return {recommendedProducts};
}

export default function Homepage() {
  const data = useLoaderData<typeof loader>();
  const rootData = useRouteLoaderData<RootLoader>('root');
  const departments = rootData?.departments ?? [];
  return (
    <div className="bg-paper">
      <Hero />
      <Pillars />
      <FeaturedOfferings />
      <CategoryTiles departments={departments} />
      <TrendingProducts products={data.recommendedProducts} />
      <Mission />
      <SellerCallout />
      <NewsletterBand />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Shared layout primitives — one consistent section rhythm everywhere         */
/* -------------------------------------------------------------------------- */
function Section({
  children,
  className = '',
  bleed = false,
}: {
  children: React.ReactNode;
  className?: string;
  bleed?: boolean;
}) {
  return (
    <section className={className}>
      <div className={bleed ? '' : 'ui-container py-16 md:py-24'}>
        {children}
      </div>
    </section>
  );
}

function SectionHead({
  eyebrow,
  title,
  cta,
  tone = 'default',
}: {
  eyebrow: string;
  title: string;
  cta?: {label: string; to: string};
  tone?: 'default' | 'invert';
}) {
  return (
    <div className="mb-10 flex items-end justify-between gap-4">
      <div>
        <span
          className={`eyebrow ${
            tone === 'invert' ? 'text-brand-400' : 'text-brand-700'
          }`}
        >
          {eyebrow}
        </span>
        <h2
          className={`mt-2 text-3xl font-extrabold uppercase tracking-tight md:text-4xl ${
            tone === 'invert' ? 'text-white' : 'text-ink'
          }`}
        >
          {title}
        </h2>
      </div>
      {cta && (
        <Link
          to={cta.to}
          className="hidden shrink-0 text-sm font-semibold text-brand-700 hover:underline sm:inline"
        >
          {cta.label} →
        </Link>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Hero                                                                        */
/* -------------------------------------------------------------------------- */
function Hero() {
  // The Shop CTA always opens the full catalog, not a featured collection.
  const shopTo = '/collections/all';
  return (
    <section className="relative isolate w-full overflow-hidden">
      {/* Flat-lay backdrop (shared with the myResale portal) + dark gradient so
          white copy stays readable — darker on the left (text) than the right. */}
      <img
        src="/hero-bg.webp"
        srcSet="/hero-bg-1024.webp 1024w, /hero-bg.webp 1920w"
        sizes="100vw"
        alt=""
        aria-hidden="true"
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 -z-10 h-full w-full object-cover"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-r from-black/85 via-black/60 to-black/35"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-t from-black/60 via-transparent to-black/20"
      />

      <div className="ui-container grid items-center gap-8 pt-12 sm:gap-10 sm:pt-14 md:min-h-[85vh] md:grid-cols-2 md:gap-8 md:py-0">
        {/* Copy */}
        <div className="max-w-xl">
          <span className="eyebrow text-brand-300">
            Berlin Farmers Market · 41 Clementon Rd
          </span>
          <h1 className="mt-4 text-5xl font-extrabold uppercase leading-[0.95] tracking-tight text-white md:text-7xl">
            Shop Online.
            <br />
            Experience <span className="text-brand-400">Berlin</span>
            <br />
            in Person.
          </h1>
          <p className="mt-4 text-lg font-semibold text-brand-300 md:text-xl">
            The charm of Etsy. The speed of Amazon.
          </p>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-white/75 md:text-lg">
            Discover handmade crafts, custom products, everyday housewares, and
            trusted local home services from independent makers at the Berlin
            Farmers Market (41 Clementon Rd) and throughout Berlin, NJ and Camden
            County. Pick up directly from the seller and make a day of it — or
            get your order delivered or shipped to your door.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              to={shopTo}
              className="btn bg-coral text-white hover:bg-coral-dark"
            >
              Shop Local &amp; Custom
            </Link>
            <Link
              to="/consign"
              className="btn border-white/60 text-white hover:bg-white/10"
            >
              Become a Local Seller
            </Link>
          </div>
        </div>

        {/* Hand holding phone — the screen runs a live product slider. The PNG's
            screen is opaque white and nothing overlaps the screen front, so the
            slider sits ON TOP of it, clipped to the screen rect (measured from
            the asset: left 10.4% / top 2.3% / 45.8% × 73.9%). */}
        <div className="self-end">
          <div
            className="relative mx-auto w-full max-w-[460px] md:ml-auto md:max-w-[560px]"
            style={{aspectRatio: '1162 / 1500'}}
          >
            <div
              className="absolute z-20 overflow-hidden bg-white"
              style={{
                left: '10.4%',
                top: '2.3%',
                width: '45.8%',
                height: '73.9%',
                borderRadius: '16px',
              }}
            >
              <PhoneProductCards cards={HERO_CARDS} />
            </div>

            <img
              src="/hero-phone.webp"
              srcSet="/hero-phone-680.webp 680w, /hero-phone.webp 1162w"
              sizes="(min-width: 768px) 560px, 460px"
              alt="Shop Berlin Housewares from your phone"
              decoding="async"
              className="pointer-events-none absolute inset-0 z-10 h-full w-full select-none object-contain"
              draggable={false}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

type HeroCard = {
  category: string;
  title: string;
  img: string;
};

/** Broad, recognizable category product photos (stock imagery, bundled in
 *  `public/hero-slides/` — 480px WebP) for the decorative phone mock-up —
 *  deliberately NOT the real catalog, so the hero reads as a generic
 *  storefront. Clean white-ground shots across the headline categories;
 *  cohesive regardless of the live inventory. */
const heroImg = (name: string) => `/hero-slides/${name}.webp`;

const HERO_CARDS: HeroCard[] = [
  {
    category: 'Footwear',
    title: 'Sneakers',
    img: heroImg('sneakers'),
  },
  {
    category: 'Accessories',
    title: 'Baseball Cap',
    img: heroImg('baseball-cap'),
  },
  {
    category: 'Apparel',
    title: 'T‑Shirt',
    img: heroImg('t-shirt'),
  },
  {
    category: 'Footwear',
    title: 'Running Shoes',
    img: heroImg('running-shoes'),
  },
  {
    category: 'Accessories',
    title: 'Dad Cap',
    img: heroImg('dad-cap'),
  },
  {
    category: 'Footwear',
    title: 'Court Sneakers',
    img: heroImg('court-sneakers'),
  },
];

/** A mini mobile product page inside the phone screen (mirrors a real PDP):
 *  header, a product image + option rows, and the brand's two actions. Slides
 *  horizontally through the products (seamless forward loop). Illustrative. */
// Fixed design canvas for the mock; scaled to the real phone-screen size so it
// renders identically at every viewport (the screen rect's aspect is ≈0.48).
const PHONE_DESIGN_W = 240;
const PHONE_DESIGN_H = 500;

function PhoneProductCards({cards}: {cards: HeroCard[]}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [i, setI] = useState(0);
  const [animate, setAnimate] = useState(true);

  // Auto-advance. The index runs one PAST the end onto a duplicate of the first
  // slide, so the motion is always forward — never a reverse snap-back.
  useEffect(() => {
    if (cards.length <= 1) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const id = setInterval(() => setI((a) => a + 1), 3200);
    return () => clearInterval(id);
  }, [cards.length]);

  // Seamless loop: once the duplicate (index === cards.length) has slid in, jump
  // back to the real first slide with the transition OFF, then re-enable it.
  useEffect(() => {
    if (i === cards.length) {
      const t = setTimeout(() => {
        setAnimate(false);
        setI(0);
      }, 700);
      return () => clearTimeout(t);
    }
    if (!animate) {
      const r = requestAnimationFrame(() => setAnimate(true));
      return () => cancelAnimationFrame(r);
    }
  }, [i, animate, cards.length]);

  // Scale the design canvas to the measured screen width (keeps the mock legible
  // and overflow-free from desktop down to the smallest phone viewport).
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const update = () => setScale(el.clientWidth / PHONE_DESIGN_W);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (!cards.length) return null;
  // Duplicate the first slide at the end for the always-forward seamless loop.
  // Carry explicit stable keys so the clone has its own identity (no index key).
  const slides = [
    ...cards.map((card) => ({card, key: card.title})),
    {card: cards[0], key: `${cards[0].title}__loop`},
  ];
  const activeDot = i % cards.length;
  return (
    <div
      ref={rootRef}
      className="absolute inset-0 overflow-hidden bg-paper"
      aria-hidden="true"
    >
      <div
        className="flex flex-col bg-paper"
        style={{
          width: PHONE_DESIGN_W,
          height: PHONE_DESIGN_H,
          transform: `scale(${scale || 1})`,
          transformOrigin: 'top left',
          visibility: scale ? 'visible' : 'hidden',
        }}
      >
        {/* Header — menu · wordmark · bag */}
        <div className="flex shrink-0 items-center justify-between border-b border-black/10 px-2.5 py-2">
          <div className="flex items-center gap-1.5">
            <svg
              viewBox="0 0 24 24"
              className="h-3 w-3 text-ink"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
            <span className="text-[10px] font-bold lowercase leading-none text-ink">
              berlin<span className="text-brand-700">housewares</span>
            </span>
          </div>
          <svg
            viewBox="0 0 24 24"
            className="h-3.5 w-3.5 text-ink"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="9" cy="20" r="1.2" />
            <circle cx="17.5" cy="20" r="1.2" />
            <path d="M2.5 3.5h2.2l2.1 11a1.6 1.6 0 0 0 1.6 1.3h7.9a1.6 1.6 0 0 0 1.6-1.25L20.8 7H6" />
          </svg>
        </div>

        {/* Product slider — the phone swipes through products with a smooth,
          always-forward slide (cubic-bezier ease, seamless loop). */}
        <div className="relative min-h-0 flex-1 overflow-hidden">
          <div
            className={`flex h-full ${
              animate
                ? 'transition-transform duration-[700ms] ease-[cubic-bezier(0.76,0,0.24,1)]'
                : ''
            }`}
            style={{transform: `translateX(-${i * 100}%)`}}
          >
            {slides.map(({card: c, key}) => (
              <div
                key={key}
                className="flex h-full w-full shrink-0 flex-col px-3 pb-3 pt-2"
              >
                {/* Product image — a 1:1 tile, full content width so its edges
                  line up with the text column below (balanced) */}
                <div className="relative aspect-square w-full shrink-0 overflow-hidden rounded-md bg-white">
                  <img
                    src={c.img}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    fetchPriority="low"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-1.5 flex justify-center gap-1">
                    {cards.map((dotCard, d) => (
                      <span
                        key={dotCard.title}
                        className={`h-1 w-1 rounded-full ${d === activeDot ? 'bg-white shadow' : 'bg-white/50'}`}
                      />
                    ))}
                  </div>
                </div>

                {/* Title block — directly under the image */}
                <div className="mt-2 shrink-0">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted">
                    Shop › {c.category}
                  </p>
                  <p className="mt-0.5 truncate text-[18px] font-extrabold leading-tight tracking-tight text-ink">
                    {c.title}
                  </p>
                </div>

                {/* Options — grouped right under the title */}
                <div className="mt-2 shrink-0 space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <span className="w-10 text-[10px] font-bold uppercase tracking-wide text-ink">
                      Color
                    </span>
                    <span className="h-4 w-4 rounded-full bg-ink ring-1 ring-black/10" />
                    <span className="h-4 w-4 rounded-full bg-brand-500 ring-1 ring-black/10" />
                    <span className="h-4 w-4 rounded-full bg-[#c9b8a8] ring-1 ring-black/10" />
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="w-10 text-[10px] font-bold uppercase tracking-wide text-ink">
                      Size
                    </span>
                    <span className="inline-flex h-6 items-center gap-1.5 rounded-md border border-black/15 px-2.5 text-[11px] font-semibold text-ink">
                      M
                      <svg
                        viewBox="0 0 24 24"
                        className="h-2.5 w-2.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="w-10 text-[10px] font-bold uppercase tracking-wide text-ink">
                      Qty
                    </span>
                    <span className="inline-flex h-6 items-center overflow-hidden rounded-md border border-black/15 text-[11px] font-semibold text-ink">
                      <span className="grid h-full w-6 place-items-center">
                        −
                      </span>
                      <span className="grid h-full w-7 place-items-center border-x border-black/10 tabular-nums">
                        1
                      </span>
                      <span className="grid h-full w-6 place-items-center">
                        +
                      </span>
                    </span>
                  </div>
                </div>

                {/* CTAs — the brand's two actions: Shop now (primary) over Consign */}
                <div className="mt-auto shrink-0 space-y-1.5 pt-2">
                  <div className="flex h-7 w-full items-center justify-center rounded-md bg-ink text-[11px] font-semibold text-paper">
                    Shop now
                  </div>
                  <div className="flex h-7 w-full items-center justify-center rounded-md border border-ink/30 text-[11px] font-semibold text-ink">
                    Consign
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Value props                                                                 */
/* -------------------------------------------------------------------------- */
function ValueProps() {
  const svg = 'h-9 w-9 md:h-10 md:w-10';
  const items = [
    {
      t: 'Free shipping',
      d: 'On orders over $75',
      icon: (
        <svg
          viewBox="0 0 24 24"
          className={svg}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 6.5h10v9H3z" />
          <path d="M13 9.5h4l3 3v3h-7z" />
          <circle cx="7" cy="17.5" r="1.6" />
          <circle cx="17" cy="17.5" r="1.6" />
        </svg>
      ),
    },
    {
      t: 'Verified quality',
      d: 'Every consignment inspected',
      icon: (
        <svg
          viewBox="0 0 24 24"
          className={svg}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 3l7 2.5v5.5c0 4-3 6.8-7 8-4-1.2-7-4-7-8V5.5L12 3z" />
          <path d="m9 11.5 2 2 4-4" />
        </svg>
      ),
    },
    {
      t: 'Easy 30-day returns',
      d: 'On unworn items',
      icon: (
        <svg
          viewBox="0 0 24 24"
          className={svg}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4.5 9A8 8 0 1 1 3.2 13.2" />
          <path d="M3 4.5V9h4.5" />
        </svg>
      ),
    },
    {
      t: 'Earn as you sell',
      d: 'Up to 80% payout',
      icon: (
        <svg
          viewBox="0 0 24 24"
          className={svg}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 13 11 6l8 1 1 8-7 7-9-9z" />
          <circle cx="14.5" cy="9.5" r="1.4" />
        </svg>
      ),
    },
  ];
  return (
    <section className="border-y border-black/10 bg-paper">
      <div className="ui-container grid grid-cols-2 gap-x-6 gap-y-8 py-8 md:grid-cols-4 md:gap-0 md:divide-x md:divide-black/10 md:py-9">
        {items.map((i) => (
          <div
            key={i.t}
            className="group flex items-center gap-4 md:px-7 md:first:pl-0 md:last:pr-0"
          >
            <span className="shrink-0 text-brand-700 transition-transform duration-300 ease-out group-hover:scale-110">
              {i.icon}
            </span>
            <div>
              <p className="text-sm font-bold uppercase tracking-tight text-ink">
                {i.t}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted">{i.d}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Category tiles                                                              */
/* -------------------------------------------------------------------------- */
function CategoryTiles({
  departments,
}: {
  departments: Array<{label: string; to: string}>;
}) {
  const tiles = departments.slice(0, 8);

  return (
    <Section className="bg-paper">
      <SectionHead
        eyebrow="Browse"
        title="Shop by category"
        cta={{label: 'View all', to: '/collections/all'}}
      />

      {tiles.length ? (
        // Editorial bento: one large hero department + smaller tiles. Labels and
        // links are live from the nav's real-time departments; the tile art is
        // yours — drop a file at public/categories/<slug>.jpg (slug = the label,
        // e.g. "Home & Garden" → home-garden.jpg). A branded gradient shows until
        // that file exists, so the section never looks broken.
        <div className="grid auto-rows-[9.5rem] grid-cols-2 gap-3 sm:auto-rows-[11rem] sm:grid-cols-3 lg:auto-rows-[12.5rem] lg:grid-cols-4">
          {tiles.map((d, i) => {
            const hero = i === 0;
            const art = CATEGORY_IMAGES[categorySlug(d.label)];
            return (
              <Link
                key={d.label}
                to={d.to}
                prefetch="intent"
                className={`group relative overflow-hidden rounded-3xl bg-ink ${
                  hero ? 'col-span-2 row-span-2' : ''
                }`}
              >
                {/* Branded gradient fallback — shown for any unmapped department. */}
                <div className="absolute inset-0 bg-gradient-to-br from-brand-700 via-brand-800 to-ink" />
                {/* Department art (Shopify CDN). */}
                {art && (
                  <div
                    className="absolute inset-0 bg-cover bg-center transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                    style={{backgroundImage: `url(${art})`}}
                  />
                )}
                {/* Legibility scrim for the label. */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

                {hero && (
                  <span className="eyebrow absolute left-5 top-5 text-brand-300">
                    Shop the department
                  </span>
                )}

                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4 md:p-5">
                  <h3
                    className={`font-semibold uppercase leading-tight tracking-[0.02em] text-white ${
                      hero ? 'text-xl md:text-3xl' : 'text-sm md:text-base'
                    }`}
                  >
                    {d.label}
                  </h3>
                  <span
                    aria-hidden="true"
                    className="grid h-8 w-8 shrink-0 translate-y-1 place-items-center rounded-full text-white opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:bg-white/15 group-hover:opacity-100"
                  >
                    →
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        // Fallback: branded category tiles (shown until Shopify collections
        // exist — real ones replace these automatically). Photo-first: drop
        // images in public/categories/<slug>.jpg; a branded gradient shows
        // until then (no placeholder icons).
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {SHOP_CATEGORIES.map((cat) => (
            <Link
              key={cat.name}
              to="/collections/all"
              className="group relative aspect-square overflow-hidden rounded-3xl bg-mint-deep"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-mint-deep via-brand-100 to-brand-200" />
              <div
                className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
                style={{
                  backgroundImage: `url(/categories/${cat.slug}.jpg?v=2)`,
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
              <h3 className="absolute bottom-0 left-0 p-3 text-sm font-extrabold uppercase leading-tight text-white sm:text-base">
                {cat.name}
              </h3>
            </Link>
          ))}
        </div>
      )}
    </Section>
  );
}

const SHOP_CATEGORIES = [
  {name: 'Caps', slug: 'caps'},
  {name: 'Bandanas', slug: 'bandanas'},
  {name: 'Tees', slug: 'tees'},
  {name: 'Hoodies', slug: 'hoodies'},
  {name: 'Accessories', slug: 'accessories'},
  {name: 'Pre-Loved', slug: 'pre-loved'},
];

/* -------------------------------------------------------------------------- */
/* Trending products                                                           */
/* -------------------------------------------------------------------------- */
function TrendingProducts({
  products,
}: {
  products: Promise<RecommendedProductsQuery | null>;
}) {
  return (
    <Section className="bg-mint">
      <SectionHead
        eyebrow="Trending now"
        title="Fresh on the shelf"
        cta={{label: 'Shop all', to: '/collections/all'}}
      />
      <Suspense fallback={<ProductGridSkeleton />}>
        <Await resolve={products}>
          {(response) => (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
              {response
                ? response.products.nodes.map((product, i) => (
                    <ProductItem
                      key={product.id}
                      product={product}
                      loading={i < 4 ? 'eager' : 'lazy'}
                    />
                  ))
                : null}
            </div>
          )}
        </Await>
      </Suspense>
    </Section>
  );
}

function ProductGridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
      {Array.from({length: 8}).map((_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-square rounded-2xl bg-mint-deep" />
          <div className="mt-3 h-3 w-2/3 rounded bg-mint-deep" />
          <div className="mt-2 h-3 w-1/3 rounded bg-mint-deep" />
        </div>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Consignment band                                                            */
/* -------------------------------------------------------------------------- */
type HiwStat = {big: string; label: string};
type HiwStep = {n: string; t: string; d: string};
type HiwPanel = {
  id: 'consign' | 'new';
  tab: string;
  eyebrow: string;
  titleTop: string;
  titleAccent: string;
  body: string;
  stats: [HiwStat, HiwStat];
  cta: {label: string; to: string};
  steps: HiwStep[];
};

// Two sides of the marketplace, one tabbed section: consign (sell) + shop new
// (buy). Both panels render in the DOM (crawlable, instant switch); only the
// active one is shown. Stats mirror the site's real policies (payout, free
// shipping over $75, 30-day returns) — no invented promises.
const HIW_PANELS: HiwPanel[] = [
  {
    id: 'consign',
    tab: 'Consign',
    eyebrow: 'Consignment',
    titleTop: 'Your clutter is',
    titleAccent: "someone's find.",
    body: 'Sell the things you no longer use — across every category. We handle the photos, pricing, listing, and shipping, and you keep up to 80%.',
    stats: [
      {big: 'up to 80%', label: 'You keep'},
      {big: 'zero', label: 'Hassle — we do it all'},
    ],
    cta: {label: 'Start selling', to: '/consign'},
    steps: [
      {n: '01', t: 'Snap it', d: 'Send a few photos of the items you no longer use.'},
      {n: '02', t: 'We sell it', d: 'We inspect, price, list, and ship it for you.'},
      {n: '03', t: 'You get paid', d: 'Earn up to 80% — cash out or store credit.'},
    ],
  },
  {
    id: 'new',
    tab: 'Shop New',
    eyebrow: 'New arrivals',
    titleTop: 'Brand-new finds,',
    titleAccent: 'delivered.',
    body: 'Shop brand-new items across every category — fresh arrivals added all the time, with simple, secure checkout and shipping to your door.',
    stats: [
      {big: 'free', label: 'Shipping over $75'},
      {big: '30-day', label: 'Easy returns'},
    ],
    cta: {label: 'Shop new', to: '/collections/all'},
    steps: [
      {n: '01', t: 'Browse', d: 'Explore new drops across every category.'},
      {n: '02', t: 'Order', d: 'Secure checkout — buy with confidence.'},
      {n: '03', t: 'Delivered', d: 'Fast, reliable shipping to your door.'},
    ],
  },
];

function ConsignBand() {
  const [active, setActive] = useState<HiwPanel['id']>('consign');
  return (
    <Section className="bg-mint">
      <div className="overflow-hidden rounded-3xl border border-black/5 bg-paper shadow-[0_26px_60px_-30px_rgba(16,20,16,0.28)]">
        {/* Tab header — inside the card */}
        <div className="border-b border-black/5 p-4 md:px-8 md:py-5">
          <div
            role="tablist"
            aria-label="Buy or sell on Berlin Housewares"
            className="inline-flex rounded-2xl bg-mint p-1"
          >
            {HIW_PANELS.map((p) => {
              const selected = active === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  id={`hiw-tab-${p.id}`}
                  aria-selected={selected}
                  aria-controls={`hiw-panel-${p.id}`}
                  onClick={() => setActive(p.id)}
                  className={`rounded-xl px-6 py-2 text-sm font-semibold transition-colors ${
                    selected ? 'bg-ink text-white' : 'text-muted hover:text-ink'
                  }`}
                >
                  {p.tab}
                </button>
              );
            })}
          </div>
        </div>

        {/* Panels (both in the DOM; inactive is hidden) */}
        {HIW_PANELS.map((p) => (
          <HowItWorksPanel key={p.id} panel={p} hidden={active !== p.id} />
        ))}
      </div>
    </Section>
  );
}

function HowItWorksPanel({panel, hidden}: {panel: HiwPanel; hidden: boolean}) {
  return (
    <div
      role="tabpanel"
      id={`hiw-panel-${panel.id}`}
      aria-labelledby={`hiw-tab-${panel.id}`}
      hidden={hidden}
    >
      <div className="grid md:grid-cols-2">
        {/* Pitch */}
        <div className="p-8 md:p-14">
          <span className="eyebrow text-brand-700">{panel.eyebrow}</span>
          <h2 className="mt-3 text-4xl font-extrabold uppercase leading-[1.05] tracking-tight text-ink md:text-5xl">
            {panel.titleTop}
            <br />
            <span className="text-brand-700">{panel.titleAccent}</span>
          </h2>
          <p className="mt-5 max-w-md leading-relaxed text-muted">{panel.body}</p>

          {/* Stat row — real policies, no invented promises */}
          <dl className="mt-8 flex gap-8">
            {panel.stats.map((s, i) => (
              <div key={s.label} className={i > 0 ? 'border-l border-black/10 pl-8' : ''}>
                <dt className="sr-only">{s.label}</dt>
                <dd className="text-3xl font-extrabold tracking-tight text-ink">
                  {s.big}
                </dd>
                <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-muted">
                  {s.label}
                </p>
              </div>
            ))}
          </dl>

          <div className="mt-9">
            <Link to={panel.cta.to} className="btn btn-dark">
              {panel.cta.label}
            </Link>
          </div>
        </div>

        {/* Process timeline */}
        <div className="border-t border-black/5 p-8 md:border-l md:border-t-0 md:p-14">
          <span className="eyebrow text-brand-700">How it works</span>
          <ol className="relative mt-7 space-y-8">
            {/* Connecting rail behind the step badges. */}
            <span
              aria-hidden="true"
              className="absolute left-[1.375rem] top-5 bottom-5 w-px bg-brand-300"
            />
            {panel.steps.map((s) => (
              <li key={s.n} className="relative flex items-start gap-5">
                <span className="relative z-10 grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-700 text-sm font-extrabold text-white ring-4 ring-paper">
                  {s.n}
                </span>
                <div className="pt-1.5">
                  <p className="text-lg font-bold text-ink">{s.t}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">
                    {s.d}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Newsletter                                                                   */
/* -------------------------------------------------------------------------- */
function NewsletterBand() {
  return (
    <section className="bg-brand-700">
      <div className="ui-container flex flex-col items-center gap-5 py-16 text-center text-white md:py-24">
        <span className="eyebrow text-white/75">Buy · Sell · Consign</span>
        <h2 className="max-w-2xl text-3xl font-extrabold uppercase tracking-tight md:text-4xl">
          First dibs on new arrivals &amp; pre-loved finds.
        </h2>
        <p className="max-w-xl text-sm text-white/85 md:text-base">
          Join the list for early access to fresh drops, newly verified
          pre-loved pieces, and restock alerts — plus tips for consigning your
          own.
        </p>
        <form
          className="flex w-full max-w-xl flex-col gap-3 sm:flex-row"
          onSubmit={(e) => e.preventDefault()}
        >
          <input
            type="email"
            required
            placeholder="Enter your email"
            aria-label="Email address"
            className="!mt-0 !mb-0 w-full flex-1 rounded-pill !border-white/25 bg-white px-5 py-3 text-ink"
          />
          <button type="submit" className="btn btn-dark">
            Join the list
          </button>
        </form>
        <p className="text-xs text-white/80">
          By signing up you agree to our Terms &amp; Privacy Policy.
        </p>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Pillars — why Berlin Housewares                                              */
/* -------------------------------------------------------------------------- */
function Pillars() {
  const pillars = [
    {
      k: 'The experience',
      t: 'Social, Food & Fun',
      d: 'Browse crafts, custom goods, housewares, and local services online, then visit 41 Clementon Rd to enjoy the food, entertainment, and atmosphere of the Berlin Farmers Market.',
    },
    {
      k: 'The people',
      t: 'Meet Local Makers',
      d: 'Vendors and shops within 1 mile keep their own inventory. Choose local pickup to visit their booth or shop directly, meet the maker, and build real community relationships.',
    },
    {
      k: 'The logistics',
      t: 'Pickup, Delivery, or Ship',
      d: 'Can’t make the trip? Sellers simply drop sold items at our Berlin Housewares hub for fast local delivery or nationwide shipping.',
    },
  ];
  return (
    <section className="bg-paper">
      <div className="ui-container py-16 md:py-24">
        <span className="eyebrow text-brand-700">Why Berlin Housewares?</span>
        <h2 className="mt-3 max-w-4xl text-3xl font-extrabold uppercase leading-[1.03] tracking-tight text-ink md:text-5xl">
          The charm of Etsy. The speed of Amazon.{' '}
          <span className="text-brand-700">The energy of Berlin.</span>
        </h2>
        <div className="mt-12 grid gap-10 md:grid-cols-3 md:gap-0 md:divide-x md:divide-black/10">
          {pillars.map((p, i) => (
            <div key={p.t} className="md:px-10 md:first:pl-0 md:last:pr-0">
              <div className="flex items-baseline gap-3">
                <span className="text-sm font-extrabold tabular-nums text-brand-700">
                  0{i + 1}
                </span>
                <span className="eyebrow text-muted">{p.k}</span>
              </div>
              <h3 className="mt-5 text-2xl font-extrabold uppercase leading-[1.05] tracking-tight text-ink">
                {p.t}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">{p.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Featured offerings — four ways to shop                                       */
/* -------------------------------------------------------------------------- */
// Tile photos are bundled in `public/offerings/` (800px WebP stock imagery).
const OFFERINGS: Array<{name: string; blurb: string; to: string; img: string}> =
  [
    {
      name: 'Everyday Housewares',
      blurb:
        'Kitchen essentials, home decor, and practical finds from Berlin vendors — ready for same-day market pickup or fast shipping.',
      to: '/collections/all',
      img: '/offerings/everyday-housewares.webp',
    },
    {
      name: 'Handmade & Crafts',
      blurb:
        'Handmade gifts, custom woodwork, and artisan decor — one-of-a-kind pieces made by local creators right here in Berlin, NJ.',
      to: '/handmade-crafts',
      img: '/offerings/handmade-crafts.webp',
    },
    {
      name: 'Custom & Made-to-Order',
      blurb:
        'Work directly with local makers for personalized gifts, custom sizes, and bespoke builds — without big-box markups.',
      to: '/custom-made-to-order',
      img: '/offerings/custom-made-to-order.webp',
    },
    {
      name: 'Local Home Services',
      blurb:
        'Hire vetted local pros in Berlin, Voorhees, Clementon, and Atco for custom installs, furniture assembly, repairs, and home projects.',
      to: '/local-home-services',
      img: '/offerings/local-home-services.webp',
    },
  ];

function FeaturedOfferings() {
  return (
    <Section className="bg-mint">
      <SectionHead eyebrow="What you can shop" title="Four ways to shop local" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {OFFERINGS.map((o) => (
          <Link
            key={o.name}
            to={o.to}
            prefetch="intent"
            className="group relative flex min-h-[12rem] flex-col justify-end overflow-hidden rounded-3xl bg-ink p-5 lg:min-h-[14rem]"
          >
            {/* Branded gradient stays underneath as the fallback if the photo
                fails to load; the scrim keeps the white copy readable. */}
            <div className="absolute inset-0 bg-gradient-to-br from-brand-700 via-brand-800 to-ink" />
            <img
              src={o.img}
              alt=""
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/60 to-black/35" />
            <div className="relative">
              <h3 className="text-base font-semibold uppercase leading-tight tracking-[0.02em] text-white md:text-lg">
                {o.name}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-white/80">
                {o.blurb}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </Section>
  );
}

/* -------------------------------------------------------------------------- */
/* Mission — grassroots / about                                                 */
/* -------------------------------------------------------------------------- */
function Mission() {
  return (
    <Section className="bg-paper">
      <div className="grid gap-8 md:grid-cols-12 md:gap-12">
        <div className="md:col-span-5">
          <span className="eyebrow text-brand-700">About Berlin Housewares</span>
          <h2 className="mt-3 text-3xl font-extrabold uppercase leading-[1.03] tracking-tight text-ink md:text-5xl">
            Built by community,{' '}
            <span className="text-brand-700">not ad algorithms.</span>
          </h2>
        </div>
        <div className="md:col-span-6 md:col-start-7">
          <p className="text-lg leading-relaxed text-ink/80 md:text-xl">
            Berlin Housewares isn’t a giant tech company spending millions on ads
            to push mass-produced goods. We’re a grassroots marketplace rooted at
            41 Clementon Rd inside the Berlin Farmers Market, built to help South
            Jersey makers, crafters, houseware vendors, and local service pros get
            discovered naturally.
          </p>
          <p className="mt-5 text-lg leading-relaxed text-ink/80 md:text-xl">
            Every purchase supports a real neighbor within 1 mile of our hub.
          </p>
        </div>
      </div>
    </Section>
  );
}

/* -------------------------------------------------------------------------- */
/* Seller callout — bottom banner                                               */
/* -------------------------------------------------------------------------- */
function SellerCallout() {
  const mapQuery = '41 Clementon Rd, Berlin, NJ 08009';
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    mapQuery,
  )}`;
  const embedUrl = `https://www.google.com/maps?q=${encodeURIComponent(
    mapQuery,
  )}&z=15&output=embed`;
  return (
    <Section className="bg-mint">
      <div className="grid items-stretch gap-8 lg:grid-cols-2 lg:gap-12">
        {/* Seller recruitment pitch */}
        <div className="flex flex-col justify-center">
          <span className="eyebrow text-brand-700">For local sellers</span>
          <h2 className="mt-3 text-3xl font-extrabold uppercase leading-[1.05] tracking-tight text-ink md:text-4xl">
            Have a booth at the market or a shop within 1 mile?
          </h2>
          <p className="mt-4 max-w-md leading-relaxed text-muted">
            Keep your inventory right where it is — and skip expensive ad fees. We
            spotlight your business in local South Jersey search results, send
            online pickup customers straight to your door, and handle packing and
            shipping when an order needs delivery.
          </p>
          <address className="mt-6 not-italic text-sm font-semibold text-ink">
            41 Clementon Rd, Berlin, NJ 08009
          </address>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/consign" className="btn btn-dark">
              Partner With Berlin Housewares
            </Link>
            <a
              href={directionsUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-outline"
            >
              Get directions
            </a>
          </div>
        </div>

        {/* Google Maps embed of the pickup hub */}
        <div className="overflow-hidden rounded-3xl border border-black/10 bg-mint-deep">
          <iframe
            title="Berlin Housewares — 41 Clementon Rd, Berlin, NJ"
            src={embedUrl}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-full min-h-[340px] w-full"
            style={{border: 0}}
          />
        </div>
      </div>
    </Section>
  );
}

/* -------------------------------------------------------------------------- */
/* Queries                                                                      */
/* -------------------------------------------------------------------------- */
const RECOMMENDED_PRODUCTS_QUERY = `#graphql
  fragment RecommendedProduct on Product {
    id
    title
    handle
    vendor
    priceRange {
      minVariantPrice {
        amount
        currencyCode
      }
    }
    featuredImage {
      id
      url
      altText
      width
      height
    }
  }
  query RecommendedProducts ($country: CountryCode, $language: LanguageCode)
    @inContext(country: $country, language: $language) {
    products(first: 8, sortKey: UPDATED_AT, reverse: true) {
      nodes {
        ...RecommendedProduct
      }
    }
  }
` as const;
