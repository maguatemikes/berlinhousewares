import {Link} from 'react-router';
import type {Route} from './+types/pages.berlin-nj';
import {siteOrigin} from '~/lib/seo';
import {ProductItem} from '~/components/ProductItem';

/**
 * Berlin, NJ location page — a designed, static brand/local-SEO page (not a
 * Shopify CMS page). Lives at /pages/berlin-nj, which takes precedence over the
 * generic pages.$handle route.
 *
 * Purpose: local discovery + in-store pickup. Carries the store's NAP (name,
 * address, phone), hours, pickup instructions, areas served, and a live grid of
 * top in-stock products — plus LocalBusiness structured data (see `meta`) so
 * Google can connect the 08009 storefront to nearby "near me" searches.
 *
 * ⚠️ STORE DETAILS BELOW ARE PLACEHOLDERS — replace HOURS and PHONE with the
 * real values before this is relied on publicly (they also feed the schema).
 */

// --- Single source of truth for the store's details (edit here) -------------
const STORE = {
  name: 'Berlin Housewares',
  streetAddress: '41 Clementon Rd',
  locality: 'Berlin',
  region: 'NJ',
  postalCode: '08009',
  country: 'US',
  // Same number as the Google Business Profile — keep the two in sync.
  phoneDisplay: '(856) 767-3070',
  phoneE164: '+1-856-767-3070',
  pickupReady: 'Usually ready in 24 hours',
  // Regular hours as listed on the Google Business Profile (read 2026-12-22) —
  // keep the two in sync.
  hours: [
    {days: 'Mon–Wed', time: '10:00 AM – 6:00 PM'},
    {days: 'Thu–Sat', time: '9:00 AM – 6:30 PM'},
    {days: 'Sunday', time: '9:00 AM – 5:30 PM'},
  ],
  // schema.org openingHoursSpecification form
  hoursSpec: [
    {days: ['Monday', 'Tuesday', 'Wednesday'], open: '10:00', close: '18:00'},
    {days: ['Thursday', 'Friday', 'Saturday'], open: '09:00', close: '18:30'},
    {days: ['Sunday'], open: '09:00', close: '17:30'},
  ],
  areasServed: [
    'Berlin',
    'Hainesport',
    'Atco',
    'Sicklerville',
    'Clementon',
    'Marlton',
    'Voorhees',
    'Williamstown',
  ],
} as const;

const mapsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `${STORE.streetAddress} ${STORE.locality} ${STORE.region} ${STORE.postalCode}`,
)}`;

export async function loader({context}: Route.LoaderArgs) {
  const {storefront} = context;
  // Top in-stock products to feature as "local picks" for pickup.
  const data = await storefront
    .query(LOCAL_PICKS_QUERY, {variables: {first: 4}})
    .catch(() => null);
  return {products: data?.products?.nodes ?? []};
}

export const meta: Route.MetaFunction = ({matches}) => {
  const origin = siteOrigin(matches);
  const url = `${origin}/pages/berlin-nj`;
  const title = 'Berlin, NJ Store — Pickup & Hours | Berlin Housewares';
  const description = `Visit Berlin Housewares at ${STORE.streetAddress}, ${STORE.locality}, ${STORE.region} ${STORE.postalCode}. Free in-store pickup (${STORE.pickupReady.toLowerCase()}) on new and pre-loved homeware, serving Berlin, Hainesport and the surrounding Burlington & Camden County area.`;

  return [
    {title},
    {name: 'description', content: description},
    {tagName: 'link', rel: 'canonical', href: url},
    {property: 'og:type', content: 'website'},
    {property: 'og:title', content: title},
    {property: 'og:description', content: description},
    {property: 'og:url', content: url},
    {name: 'twitter:card', content: 'summary_large_image'},
    {name: 'twitter:title', content: title},
    {name: 'twitter:description', content: description},
    {
      'script:ld+json': {
        '@context': 'https://schema.org',
        '@type': 'HomeGoodsStore',
        '@id': url,
        name: STORE.name,
        url,
        telephone: STORE.phoneE164,
        priceRange: '$$',
        address: {
          '@type': 'PostalAddress',
          streetAddress: STORE.streetAddress,
          addressLocality: STORE.locality,
          addressRegion: STORE.region,
          postalCode: STORE.postalCode,
          addressCountry: STORE.country,
        },
        areaServed: STORE.areasServed.map((a) => ({
          '@type': 'City',
          name: `${a}, NJ`,
        })),
        openingHoursSpecification: STORE.hoursSpec.map((h) => ({
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: h.days,
          opens: h.open,
          closes: h.close,
        })),
      },
    },
  ];
};

export default function BerlinNjLocation({loaderData}: Route.ComponentProps) {
  const {products} = loaderData;
  return (
    <div className="bg-paper">
      <LocationHero />
      <StoreInfo />
      <PickupSteps />
      <AreasServed />
      <LocalPicks products={products} />
      <LocationCta />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
function LocationHero() {
  return (
    <section className="relative overflow-hidden bg-ink text-white">
      <div
        className="pointer-events-none absolute -right-20 top-1/2 h-96 w-96 -translate-y-1/2 rounded-full bg-brand-600/40 blur-3xl"
        aria-hidden="true"
      />
      <div className="ui-container relative py-20 md:py-28">
        <span className="mb-5 inline-flex items-center gap-2 rounded-full bg-brand-700 px-3 py-1.5 text-xs font-semibold text-white">
          <svg
            viewBox="0 0 24 24"
            className="h-3.5 w-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m5 13 4 4L19 7" />
          </svg>
          Free in-store pickup · {STORE.pickupReady.toLowerCase()}
        </span>
        <span className="eyebrow block text-brand-400">
          Visit us · {STORE.locality}, New Jersey
        </span>
        <h1 className="mt-4 max-w-3xl text-5xl font-extrabold uppercase leading-[0.95] tracking-tight md:text-7xl">
          Pick up at <span className="text-brand-400">Berlin Housewares</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg text-white/70">
          New &amp; verified pre-loved homeware — order online and collect it in
          person at our {STORE.locality}, {STORE.region} store, or we&apos;ll
          ship it to you.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/collections/all" className="btn btn-brand">
            Shop local picks
          </Link>
          <a
            href={mapsHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost"
          >
            Get directions →
          </a>
        </div>
      </div>
    </section>
  );
}

function StoreInfo() {
  return (
    <section className="bg-paper">
      <div className="ui-container py-16 md:py-24">
        <span className="eyebrow text-brand-700">Our store</span>
        <h2 className="mt-3 text-3xl font-extrabold uppercase tracking-tight md:text-4xl">
          Where to find us
        </h2>
        <p className="mt-3 max-w-xl text-muted">
          One location, serving {STORE.locality} and the surrounding Burlington
          &amp; Camden County towns.
        </p>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {/* Info card */}
          <div className="flex flex-col gap-6 rounded-3xl border border-black/10 bg-paper p-7">
            <InfoRow
              icon={
                <>
                  <path d="M12 21s-6-5.686-6-10a6 6 0 1 1 12 0c0 4.314-6 10-6 10z" />
                  <circle cx="12" cy="11" r="2.5" />
                </>
              }
              label="Address"
            >
              {STORE.streetAddress}
              <br />
              {STORE.locality}, {STORE.region} {STORE.postalCode}
            </InfoRow>

            <InfoRow
              icon={
                <>
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </>
              }
              label="Hours"
            >
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-0.5 text-sm">
                {STORE.hours.map((h) => (
                  <Fragmentish key={h.days} dt={h.days} dd={h.time} />
                ))}
              </dl>
            </InfoRow>

            <InfoRow
              icon={
                <path d="M4 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L14 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 3 5a1 1 0 0 1 1-1z" />
              }
              label="Phone"
            >
              <a
                href={`tel:${STORE.phoneE164}`}
                className="text-brand-700 hover:underline"
              >
                {STORE.phoneDisplay}
              </a>
            </InfoRow>
          </div>

          {/* Map tile (links out — live embed can be added once CSP allows it) */}
          <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-black/10 bg-mint-deep p-8 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-brand-700 text-white shadow-lg">
              <svg
                viewBox="0 0 24 24"
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 21s-6-5.686-6-10a6 6 0 1 1 12 0c0 4.314-6 10-6 10z" />
                <circle cx="12" cy="11" r="2.5" />
              </svg>
            </span>
            <p className="font-bold text-ink">
              {STORE.streetAddress}, {STORE.locality}, {STORE.region}{' '}
              {STORE.postalCode}
            </p>
            <a
              href={mapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline"
            >
              Open in Google Maps
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Small helper: an icon + label block with free-form value children. */
function InfoRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-4">
      <svg
        viewBox="0 0 24 24"
        className="mt-0.5 h-6 w-6 shrink-0 text-brand-700"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {icon}
      </svg>
      <div className="min-w-0 flex-1">
        <div className="font-bold">{label}</div>
        <div className="mt-0.5 text-sm text-muted">{children}</div>
      </div>
    </div>
  );
}

/** dt/dd pair (kept as a tiny component to satisfy the dl grid children). */
function Fragmentish({dt, dd}: {dt: string; dd: string}) {
  return (
    <>
      <dt className="text-muted">{dt}</dt>
      <dd className="m-0 tabular-nums text-ink">{dd}</dd>
    </>
  );
}

function PickupSteps() {
  const steps = [
    {
      t: 'Order online',
      d: 'Add items to your cart and choose Pickup at checkout. You’ll only see it for items in stock in Berlin.',
    },
    {
      t: 'We prep it',
      d: `We pick and pack your order — ${STORE.pickupReady.toLowerCase()}. You’ll get an email when it’s ready.`,
    },
    {
      t: 'Pick it up',
      d: `Come to ${STORE.streetAddress} with your confirmation. No shipping fees, no waiting on delivery.`,
    },
  ];
  return (
    <section className="bg-mint">
      <div className="ui-container py-16 md:py-24">
        <span className="eyebrow text-brand-700">In-store pickup</span>
        <h2 className="mt-3 text-3xl font-extrabold uppercase tracking-tight md:text-4xl">
          How pickup works
        </h2>
        <p className="mt-3 max-w-xl text-muted">
          Order online, skip the shipping wait, and grab it at the counter —
          free.
        </p>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {steps.map((s, i) => (
            <div
              key={s.t}
              className="rounded-3xl bg-paper p-6 transition-colors hover:bg-white"
            >
              <span className="grid h-10 w-10 place-items-center rounded-full bg-brand-700 text-lg font-extrabold text-white">
                {i + 1}
              </span>
              <h3 className="mt-4 text-xl font-bold uppercase leading-tight">
                {s.t}
              </h3>
              <p className="mt-2 text-sm text-muted">{s.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function AreasServed() {
  return (
    <section className="bg-paper">
      <div className="ui-container py-16 md:py-24">
        <span className="eyebrow text-brand-700">Serving your area</span>
        <h2 className="mt-3 text-3xl font-extrabold uppercase tracking-tight md:text-4xl">
          Pickup near you
        </h2>
        <p className="mt-3 max-w-2xl text-muted">
          Close to Berlin? You’re likely a short drive away — about 15 minutes
          from Hainesport and central to Burlington &amp; Camden County.
        </p>
        <div className="mt-6 flex flex-wrap gap-2.5">
          {STORE.areasServed.map((a, i) => (
            <span
              key={a}
              className={
                i === 0
                  ? 'rounded-full border border-brand-700 bg-brand-700 px-4 py-2 text-sm font-semibold text-white'
                  : 'rounded-full border border-black/20 px-4 py-2 text-sm font-medium text-ink'
              }
            >
              {a}
              {i === 0 ? ` ${STORE.postalCode}` : ''}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

function LocalPicks({
  products,
}: {
  products: Route.ComponentProps['loaderData']['products'];
}) {
  if (!products?.length) return null;
  return (
    <section className="bg-mint">
      <div className="ui-container py-16 md:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow text-brand-700">Available for pickup</span>
            <h2 className="mt-3 text-3xl font-extrabold uppercase tracking-tight md:text-4xl">
              Top local picks
            </h2>
          </div>
          <Link
            to="/collections/all"
            prefetch="intent"
            className="text-sm font-semibold text-brand-700 hover:underline"
          >
            Shop all →
          </Link>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((product, i) => (
            <ProductItem
              key={product.id}
              product={product}
              loading={i < 4 ? 'eager' : 'lazy'}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function LocationCta() {
  return (
    <section className="bg-ink text-white">
      <div className="ui-container flex flex-col items-center gap-6 py-16 text-center md:py-24">
        <span className="eyebrow text-brand-400">Ready when you are</span>
        <h2 className="max-w-2xl text-3xl font-extrabold uppercase leading-tight tracking-tight md:text-5xl">
          Shop now, pick up in Berlin
        </h2>
        <p className="max-w-xl text-white/70">
          Browse new and pre-loved homeware and choose pickup at checkout.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link to="/collections/all" className="btn btn-dark">
            Start shopping
          </Link>
          <a
            href={mapsHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost"
          >
            Get directions →
          </a>
        </div>
      </div>
    </section>
  );
}

const LOCAL_PICKS_QUERY = `#graphql
  fragment BerlinNjMoney on MoneyV2 {
    amount
    currencyCode
  }
  fragment BerlinNjProduct on Product {
    id
    handle
    title
    vendor
    featuredImage {
      id
      altText
      url
      width
      height
    }
    priceRange {
      minVariantPrice {
        ...BerlinNjMoney
      }
      maxVariantPrice {
        ...BerlinNjMoney
      }
    }
    selectedOrFirstAvailableVariant {
      id
      availableForSale
    }
    seller: metafield(namespace: "custom", key: "seller") {
      reference {
        ... on Metaobject {
          handle
          slug: field(key: "slug") {
            value
          }
        }
      }
    }
  }
  query BerlinNjLocalPicks($first: Int) {
    products(first: $first, sortKey: BEST_SELLING) {
      nodes {
        ...BerlinNjProduct
      }
    }
  }
` as const;
