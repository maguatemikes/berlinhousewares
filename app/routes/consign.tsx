import type {Route} from './+types/consign';
import {siteOrigin, socialMeta} from '~/lib/seo';

/**
 * Consignor signup/management lives in the ResaleOS portal — we link out to it
 * rather than collecting submissions here, so there's a single source of truth.
 *
 * The QR at `public/consignor-portal-qr.svg` encodes this same URL. If it
 * changes, regenerate the QR too:
 *   npx qrcode -o public/consignor-portal-qr.svg "<new url>"
 */
const PORTAL_REGISTER_URL =
  'https://www.resaleos.co/s/powered-by/portal/register';

/** Single source of truth for the Seller FAQ — rendered on the page and emitted
 *  as FAQPage structured data (JSON-LD) for SEO rich results. */
const FAQS = [
  {
    q: 'Who can sell on Berlin Housewares?',
    a: 'We partner with Berlin Farmers Market vendors and independent businesses, crafters, and local service providers located within a 1-mile radius of 41 Clementon Rd, Berlin, NJ. If that’s you, you can list online with us.',
  },
  {
    q: 'Do I have to hand over my inventory upfront?',
    a: 'No. You keep 100% of your stock at your own booth, shop, or workspace. You only bring an item to Berlin Housewares after it sells online and needs shipping or local delivery — nothing is stored off-site.',
  },
  {
    q: 'What happens when a buyer chooses local pickup?',
    a: 'We notify you of the sale and send the buyer straight to your booth or shop during your open hours. It’s a chance to meet your customer face-to-face, build a relationship, and show off the rest of what you offer.',
  },
  {
    q: 'How does shipping and local delivery work?',
    a: 'When an online order needs shipping or local delivery, bring the sold item to our hub at 41 Clementon Rd within the agreed window — typically 24–48 hours or during market operating days. Our team inspects, packs, and sends it for you.',
  },
  {
    q: 'What can I sell?',
    a: 'Everyday housewares, handmade and custom pieces, surplus or new stock, and local home services — from installs and repairs to assembly and styling. New and pre-loved list side by side.',
  },
  {
    q: 'Are there any fees, and how do I get paid?',
    a: 'No upfront or listing fees — you only pay a share once an item actually sells online. Track every sale and cash out from your seller portal; see the payout tiers above for your share of each sale.',
  },
  {
    q: 'How do I get started?',
    a: 'Create a free seller account in the portal, add your items, and you’re live. Our team reviews every new seller within 48 hours — then online orders start routing to your booth, with shipping handled at our hub.',
  },
];

/** The 4-step consignment process — single source of truth for the on-page
 *  timeline AND the HowTo structured data (JSON-LD) emitted in `meta`. */
const HOW_STEPS = [
  {
    n: '01',
    t: 'Keep your inventory',
    d: 'List your housewares, crafts, custom work, or services — and keep every item right at your own booth or shop.',
  },
  {
    n: '02',
    t: 'We bring the buyer',
    d: 'An online order comes in. We run the storefront, the checkout, and the customer experience for you.',
  },
  {
    n: '03',
    t: 'Pickup or drop-off',
    d: 'Buyer chose pickup? They come straight to your booth. Needs shipping or delivery? Drop it at our hub.',
  },
  {
    n: '04',
    t: 'Get paid',
    d: 'Follow every sale in your seller portal and cash out — fast, with no post-office lines.',
  },
];

/**
 * Physical locations shown on the consignment page — inspired by the vendor
 * pages of multi-store consignors (e.g. staintons.com/become-a-vendor): sellers
 * see the real spaces (and foot traffic) their pieces reach, plus where they can
 * hand items over instead of shipping.
 *
 * ⚠️ PLACEHOLDER DATA — replace `address`, `hours`, and `mapsUrl` with the real
 * store details before this ships. Leave `mapsUrl` empty to hide the directions
 * link. Add/remove entries freely; the grid reflows.
 */
const LOCATIONS: Array<{
  name: string;
  address: string[];
  hours: string;
  dropOff?: boolean;
  mapsUrl?: string;
}> = [
  {
    name: 'Berlin Housewares',
    address: ['41 Clementon Rd', 'Berlin, NJ 08009'],
    // Regular hours as listed on the Google Business Profile (read 2026-12-22).
    hours: 'Mon–Wed 10 AM – 6 PM · Thu–Sat 9 AM – 6:30 PM · Sun 9 AM – 5:30 PM',
    dropOff: true,
    mapsUrl:
      'https://www.google.com/maps/search/?api=1&query=41+Clementon+Rd%2C+Berlin%2C+NJ+08009',
  },
];

/**
 * "Why sell with us" value props — the content adapted from a classic vendor
 * "Why Us?" grid, reworded for a new + pre-loved homeware marketplace. Rendered
 * with the site's consistent brand-check affordance (NOT a different decorative
 * icon per item — see docs/design-system.md: icons are functional-only).
 */
const WHY_US = [
  {
    t: 'Keep your inventory',
    d: 'No upfront transfers or off-site storage — your stock stays at your booth or shop until it sells.',
  },
  {
    t: 'Foot traffic to your door',
    d: 'Online pickup buyers are sent straight to you — meet them in person and upsell the rest of your range.',
  },
  {
    t: 'We handle shipping',
    d: 'When an order needs shipping or local delivery, just drop it at our hub — we pack and send it for you.',
  },
  {
    t: 'Reach beyond the market',
    d: 'Your local booth gets a digital storefront, reaching online and nationwide buyers you’d never meet otherwise.',
  },
  {
    t: 'One simple portal',
    d: 'List items, follow every sale, and cash out from a single seller dashboard.',
  },
  {
    t: 'Built for the neighborhood',
    d: 'Exclusively for Berlin Farmers Market vendors and shops within 1 mile of 41 Clementon Rd.',
  },
];

export const meta: Route.MetaFunction = ({matches}) => {
  const title = 'Sell at the Berlin Farmers Market | Berlin Housewares';
  const description =
    'Sell online and keep your inventory. Built for Berlin Farmers Market vendors and shops within 1 mile of 41 Clementon Rd — we send online buyers straight to your booth and handle the packing and shipping when an order needs it. No upfront transfers, no post-office lines.';
  const origin = siteOrigin(matches);
  const url = `${origin}/consign`;
  return [
    {title},
    {name: 'description', content: description},
    {tagName: 'link', rel: 'canonical', href: url},
    {
      name: 'keywords',
      content:
        'sell at Berlin Farmers Market, local sellers Berlin NJ, vendor booth online, sell crafts South Jersey, local pickup, drop-off shipping, Berlin Housewares',
    },
    ...socialMeta({title, description, url}),
    {
      'script:ld+json': {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          {'@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/`},
          {'@type': 'ListItem', position: 2, name: 'Sell', item: url},
        ],
      },
    },
    {
      'script:ld+json': {
        '@context': 'https://schema.org',
        '@type': 'HowTo',
        name: 'How selling works at Berlin Housewares',
        description:
          'Sell online while keeping your inventory at your Berlin Farmers Market booth — buyers pick up from you, or we handle shipping drop-offs. Four simple steps.',
        step: HOW_STEPS.map((s, i) => ({
          '@type': 'HowToStep',
          position: i + 1,
          name: s.t,
          text: s.d,
        })),
      },
    },
    {
      'script:ld+json': {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: FAQS.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: {'@type': 'Answer', text: f.a},
        })),
      },
    },
  ];
};

export default function Consign() {
  return (
    <div className="bg-paper">
      <ConsignHero />
      <WhySellWithUs />
      <HowItWorks />
      <PayoutTiers />
      <Locations />

      {/* Consignor portal CTA */}
      <section id="submit" className="bg-paper">
        <div className="ui-container grid gap-10 py-16 md:py-24 lg:grid-cols-[1fr_1fr]">
          <div>
            <span className="eyebrow text-brand-700">Start selling</span>
            <h2 className="mt-3 text-4xl font-extrabold uppercase leading-tight tracking-tight md:text-5xl">
              Create your seller account
            </h2>
            <p className="mt-4 max-w-md text-muted">
              List your items, keep your inventory, and let us bring you online
              buyers. Create an account to get started — our team reviews every
              new seller within 48 hours.
            </p>
            <ul className="mt-8 space-y-4">
              {[
                'Keep your inventory — no upfront transfers',
                'We send pickup buyers straight to your door',
                'We handle the packing & shipping drop-offs',
              ].map((t) => (
                <li key={t} className="flex items-center gap-3 text-sm">
                  <span className="shrink-0 text-brand-600">
                    <svg viewBox="0 0 24 24" className="h-5 w-5">
                      <path
                        d="m5 13 4 4L19 7"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <PortalCard />
        </div>
      </section>

      <Faq />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
function ConsignHero() {
  return (
    <section className="bg-mint">
      <div className="ui-container grid items-center gap-10 py-16 md:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:gap-16">
        {/* Left — copy */}
        <div className="max-w-xl">
          <span className="eyebrow text-brand-700">
            Berlin Farmers Market · Within 1 mile
          </span>
          <h1 className="mt-3 text-4xl font-extrabold uppercase leading-[0.95] tracking-tight text-ink md:text-5xl">
            Sell online. Keep your{' '}
            <span className="text-brand-700">booth.</span>
          </h1>
          <p className="mt-5 max-w-md text-base text-ink/70 md:text-lg">
            Built for Berlin Farmers Market vendors and shops within 1 mile of 41
            Clementon Rd. Keep your stock right where it is — we send online
            pickup buyers straight to your door and handle the packing and
            shipping when an order needs it.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#submit" className="btn btn-dark">
              Start selling
            </a>
          </div>
        </div>

        {/* Right — full photo, uncropped (3:2 frame matches the image) */}
        <div className="lg:justify-self-end">
          <img
            src="/consign-hero.jpg"
            alt="A local seller preparing items to sell online with Berlin Housewares"
            loading="eager"
            decoding="async"
            className="aspect-[3/2] w-full rounded-3xl object-cover shadow-sm ring-1 ring-black/5"
          />
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section id="how" className="bg-mint">
      <div className="ui-container py-16 md:py-24">
        <div className="mb-12 max-w-2xl">
          <span className="eyebrow text-brand-700">The process</span>
          <h2 className="mt-3 text-4xl font-extrabold uppercase tracking-tight md:text-5xl">
            How selling works
          </h2>
          <p className="mt-4 max-w-xl text-muted">
            Keep your inventory, we bring the buyers — pickup straight from your
            booth, or shipping handled at our hub. Four simple steps.
          </p>
        </div>

        {/* Numbered timeline — same badge + rail language as the homepage, for
            a consistent process visual across the site (repetition = cohesion). */}
        <ol className="relative grid gap-y-10 sm:grid-cols-2 md:grid-cols-4 md:gap-8">
          {/* Horizontal rail behind the badges (desktop only). */}
          <span
            aria-hidden="true"
            className="absolute left-[1.375rem] right-[1.375rem] top-[1.375rem] hidden h-px bg-brand-300 md:block"
          />
          {HOW_STEPS.map((s) => (
            <li key={s.n} className="relative">
              <span className="relative z-10 grid h-11 w-11 place-items-center rounded-full bg-brand-700 text-sm font-extrabold text-white ring-4 ring-mint">
                {s.n}
              </span>
              <h3 className="mt-5 text-lg font-bold uppercase tracking-tight text-ink">
                {s.t}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{s.d}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function WhySellWithUs() {
  return (
    <section className="bg-paper">
      <div className="ui-container py-16 md:py-24">
        <div className="mb-12 max-w-2xl">
          <span className="eyebrow text-brand-700">Why sell with us</span>
          <h2 className="mt-3 text-4xl font-extrabold uppercase tracking-tight md:text-5xl">
            Your booth, online.
          </h2>
          <p className="mt-4 max-w-xl text-muted">
            A digital storefront for local makers and shops — we drive online
            buyers to your door and handle the shipping, while you keep your
            inventory and your customer relationships.
          </p>
        </div>

        <div className="grid border-t border-black/10 sm:grid-cols-2">
          {WHY_US.map((b, i) => (
            <div
              key={b.t}
              className="group flex gap-5 border-b border-black/10 py-7 sm:[&:nth-last-child(-n+2)]:border-b-0 sm:odd:pr-10 sm:even:border-l sm:even:border-black/10 sm:even:pl-10"
            >
              <span className="w-8 shrink-0 text-2xl font-extrabold leading-none tabular-nums text-brand-600/25 transition-colors duration-200 group-hover:text-brand-600">
                {String(i + 1).padStart(2, '0')}
              </span>
              <div>
                <h3 className="text-[15px] font-bold uppercase tracking-tight text-ink">
                  {b.t}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{b.d}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Locations() {
  return (
    <section className="bg-mint">
      <div className="ui-container grid gap-10 py-16 md:py-24 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-16">
        <div className="max-w-xl">
          <span className="eyebrow text-brand-700">Your drop-off hub</span>
          <h2 className="mt-3 text-4xl font-extrabold uppercase tracking-tight md:text-5xl">
            Drop off here when it ships
          </h2>
          <p className="mt-4 text-muted">
            Keep your inventory at your booth or shop. When an online order needs
            shipping or local delivery, bring the sold item to our hub at 41
            Clementon Rd — we inspect, pack, and send it, so you never stand in a
            post-office line.
          </p>
          <p className="mt-6 text-sm text-muted">
            Open to Berlin Farmers Market vendors and shops within{' '}
            <span className="font-semibold text-brand-700">
              1 mile of 41 Clementon Rd
            </span>
            .
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          {LOCATIONS.map((loc) => (
            <div
              key={loc.name}
              className="flex flex-col rounded-3xl bg-paper p-6 shadow-sm ring-1 ring-black/5"
            >
              <div className="flex items-start justify-between gap-3">
                <span
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-mint text-brand-700"
                  aria-hidden="true"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 10c0 7-9 12-9 12s-9-5-9-12a9 9 0 0 1 18 0Z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                </span>
                {loc.dropOff ? (
                  <span className="rounded-full bg-brand-700 px-3 py-1 text-xs font-semibold text-white">
                    Drop-off
                  </span>
                ) : null}
              </div>

              <h3 className="mt-4 text-lg font-bold uppercase tracking-tight">
                {loc.name}
              </h3>

              <address className="mt-2 not-italic text-sm leading-relaxed text-muted">
                {loc.address.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </address>

              <p className="mt-3 flex items-center gap-2 text-sm text-ink">
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4 shrink-0 text-brand-600"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </svg>
                {loc.hours}
              </p>

              {loc.mapsUrl ? (
                <a
                  href={loc.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline mt-5 !py-2 text-sm"
                >
                  Get directions
                  <svg
                    viewBox="0 0 24 24"
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M14 5h5v5M19 5l-8 8M18 14v5H5V6h5" />
                  </svg>
                </a>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function PayoutTiers() {
  const tiers = [
    {price: 'Under $50', payout: '60%'},
    {price: '$50 – $150', payout: '70%'},
    {price: 'Over $150', payout: '80%'},
  ];
  return (
    <section className="bg-paper">
      <div className="ui-container py-12 md:py-16">
        <div className="grid gap-4 rounded-3xl bg-brand-700 p-8 text-white md:grid-cols-3 md:p-10">
          {tiers.map((t) => (
            <div key={t.price} className="text-center">
              <p className="text-sm font-semibold uppercase tracking-wide">
                {t.price}
              </p>
              <p className="mt-1 text-5xl font-extrabold">{t.payout}</p>
              <p className="text-sm">your payout</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section className="bg-mint">
      <div className="ui-container grid gap-10 py-16 md:py-24 lg:grid-cols-[0.85fr_1.65fr] lg:gap-16">
        {/* Left rail — heading + intro, balances the accordion column */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          <span className="eyebrow text-brand-700">Questions</span>
          <h2 className="mt-3 text-3xl font-extrabold uppercase tracking-tight md:text-4xl">
            Seller FAQ
          </h2>
          <p className="mt-4 max-w-sm text-muted">
            Everything about selling with Berlin Housewares — who can join, how
            pickup and drop-off shipping work, payouts, and getting set up. Keep
            your inventory; we bring the buyers.
          </p>
          <a href="#submit" className="btn btn-dark mt-6 !py-2 text-sm">
            Create a seller account
          </a>
        </div>

        {/* Accordion — fills the inner width */}
        <div className="divide-y divide-black/10 border-t border-black/10">
          {FAQS.map((f) => (
            <details key={f.q} className="accordion group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-bold text-ink">
                {f.q}
                <span className="shrink-0 text-brand-600 transition-transform duration-200 group-open:rotate-180">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-5 w-5"
                    aria-hidden="true"
                  >
                    <path
                      d="m6 9 6 6 6-6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </summary>
              <p className="max-w-2xl pb-5 text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function PortalCard() {
  return (
    <div className="flex flex-col justify-center rounded-3xl bg-mint p-8 text-center shadow-sm ring-1 ring-black/5 md:p-10">
      <span className="eyebrow text-brand-700">Consignor portal</span>
      <h3 className="mt-3 text-2xl font-extrabold uppercase tracking-tight">
        Register to sell
      </h3>
      <p className="mx-auto mt-3 max-w-sm text-sm text-muted">
        Create your seller account to list items, follow every sale, and cash
        out — all in one place.
      </p>

      <a
        href={PORTAL_REGISTER_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn-dark mx-auto mt-8"
      >
        Create seller account
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
          <path
            d="M14 5h5v5M19 5l-8 8M18 14v5H5V6h5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </a>

      <p className="mt-3 text-xs text-muted">
        Opens our seller portal in a new tab.
      </p>

      <div className="mt-8 border-t border-black/10 pt-6">
        <img
          src="/consignor-portal-qr.svg"
          alt="QR code that opens the Berlin Housewares consignor portal"
          width="144"
          height="144"
          className="mx-auto h-36 w-36 rounded-2xl ring-1 ring-black/5"
        />
        <p className="mt-3 text-xs text-muted">
          Or scan to sign up and log in from your phone
        </p>
      </div>
    </div>
  );
}

