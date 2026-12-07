import {Link} from 'react-router';
import type {Route} from './+types/pages.berlin-farmers-market-online-directory';
import {siteOrigin} from '~/lib/seo';

/**
 * Local-SEO master guide for the Berlin Farmers Market online directory.
 * Explains how online booth pickup works, market info (address, hours, food &
 * entertainment), and routes shoppers to the live vendor directory at /sellers
 * ("Meet the Makers"). Static + designed (not a Shopify CMS page); this explicit
 * route takes precedence over the generic `pages.$handle` route.
 *
 * ⚠️ HOURS BELOW ARE PLACEHOLDERS — confirm the real market operating hours.
 */

const ADDRESS = '41 Clementon Rd, Berlin, NJ 08009';
const mapsDir = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
  ADDRESS,
)}`;
const mapEmbed = `https://www.google.com/maps?q=${encodeURIComponent(
  ADDRESS,
)}&z=15&output=embed`;

// TODO: confirm real market operating hours before relying on this publicly.
const HOURS = [
  {days: 'Thursday', time: '11:00 AM – 8:00 PM'},
  {days: 'Friday', time: '11:00 AM – 8:00 PM'},
  {days: 'Saturday', time: '10:00 AM – 8:00 PM'},
  {days: 'Sunday', time: '10:00 AM – 5:00 PM'},
];

const STEPS = [
  {
    n: '01',
    t: 'Shop online',
    d: 'Browse housewares, handmade crafts, custom work, and local services from Berlin-area makers — all in one catalog.',
  },
  {
    n: '02',
    t: 'Choose local pickup',
    d: 'At checkout, select Local Pickup. You’ll get the exact booth number inside the market (or the shop address within 1 mile) where the seller holds your order.',
  },
  {
    n: '03',
    t: 'Meet the maker',
    d: 'Come out to 41 Clementon Rd, pick up your order, and enjoy the food, entertainment, and atmosphere of the Berlin Farmers Market.',
  },
];

export const meta: Route.MetaFunction = ({matches}) => {
  const title =
    'Berlin Farmers Market Online Directory | Shops, Booths & Pickup';
  const description =
    'Your guide to shopping the Berlin Farmers Market online — browse participating booths and local shops at 41 Clementon Rd, Berlin, NJ, see market hours and food highlights, and learn how online booth pickup works.';
  const url = `${siteOrigin(matches)}/pages/berlin-farmers-market-online-directory`;
  return [
    {title},
    {name: 'description', content: description},
    {tagName: 'link', rel: 'canonical', href: url},
    {property: 'og:type', content: 'website'},
    {property: 'og:title', content: title},
    {property: 'og:description', content: description},
    {property: 'og:url', content: url},
    {name: 'twitter:card', content: 'summary'},
    {
      'script:ld+json': {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Berlin Farmers Market Online Directory',
        url,
        about: {
          '@type': 'Place',
          name: 'Berlin Farmers Market',
          address: {
            '@type': 'PostalAddress',
            streetAddress: '41 Clementon Rd',
            addressLocality: 'Berlin',
            addressRegion: 'NJ',
            postalCode: '08009',
            addressCountry: 'US',
          },
        },
      },
    },
  ];
};

export default function BerlinFarmersMarketDirectory() {
  return (
    <div className="bg-paper">
      {/* Hero */}
      <section className="bg-mint">
        <div className="ui-container py-16 md:py-24">
          <span className="eyebrow text-brand-700">
            Berlin Farmers Market · 41 Clementon Rd
          </span>
          <h1 className="mt-3 max-w-4xl text-4xl font-extrabold uppercase leading-[0.95] tracking-tight text-ink md:text-6xl">
            The Berlin Farmers Market, <span className="text-brand-700">online.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
            Shop participating booths and local shops at the Berlin Farmers
            Market from anywhere — then pick up directly from the seller, or have
            it delivered or shipped. Here’s how it works, when we’re open, and
            where to find the makers.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/sellers" className="btn btn-dark">
              Browse the vendor directory
            </Link>
            <Link to="/collections/all" className="btn btn-outline">
              Shop all products
            </Link>
          </div>
        </div>
      </section>

      {/* How online booth pickup works */}
      <section className="bg-paper">
        <div className="ui-container py-16 md:py-24">
          <span className="eyebrow text-brand-700">How it works</span>
          <h2 className="mt-2 text-3xl font-extrabold uppercase tracking-tight text-ink md:text-4xl">
            How online booth pickup works
          </h2>
          <div className="mt-12 grid gap-10 md:grid-cols-3 md:gap-0 md:divide-x md:divide-black/10">
            {STEPS.map((s) => (
              <div key={s.n} className="md:px-10 md:first:pl-0 md:last:pr-0">
                <span className="text-sm font-extrabold tabular-nums text-brand-700">
                  {s.n}
                </span>
                <h3 className="mt-5 text-2xl font-extrabold uppercase leading-[1.05] tracking-tight text-ink">
                  {s.t}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Market info — hours + map */}
      <section className="bg-mint">
        <div className="ui-container grid items-stretch gap-8 py-16 md:py-24 lg:grid-cols-2 lg:gap-12">
          <div className="flex flex-col justify-center">
            <span className="eyebrow text-brand-700">Visit the market</span>
            <h2 className="mt-3 text-3xl font-extrabold uppercase leading-[1.05] tracking-tight text-ink md:text-4xl">
              Hours, food &amp; entertainment
            </h2>
            <p className="mt-4 max-w-md leading-relaxed text-muted">
              Make a day of it — the Berlin Farmers Market pairs local shopping
              with food vendors, entertainment, and a true neighborhood
              atmosphere. Come pick up your online order and stay a while.
            </p>

            <dl className="mt-6 divide-y divide-black/10 border-y border-black/10">
              {HOURS.map((h) => (
                <div
                  key={h.days}
                  className="flex items-center justify-between py-3"
                >
                  <dt className="text-sm font-semibold text-ink">{h.days}</dt>
                  <dd className="text-sm tabular-nums text-muted">{h.time}</dd>
                </div>
              ))}
            </dl>

            <address className="mt-6 not-italic text-sm font-semibold text-ink">
              {ADDRESS}
            </address>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={mapsDir}
                target="_blank"
                rel="noreferrer"
                className="btn btn-dark"
              >
                Get directions
              </a>
              <Link to="/sellers" className="btn btn-outline">
                Meet the makers
              </Link>
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl border border-black/10 bg-mint-deep">
            <iframe
              title="Berlin Farmers Market — 41 Clementon Rd, Berlin, NJ"
              src={mapEmbed}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-full min-h-[360px] w-full"
              style={{border: 0}}
            />
          </div>
        </div>
      </section>

      {/* Vendor directory CTA */}
      <section className="bg-paper">
        <div className="ui-container pb-16 md:pb-24">
          <div className="flex flex-col items-start gap-5 rounded-3xl bg-brand-700 p-8 md:flex-row md:items-center md:justify-between md:p-12">
            <div className="max-w-xl">
              <h2 className="text-2xl font-extrabold uppercase tracking-tight text-white md:text-3xl">
                Meet the makers
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/85 md:text-base">
                See every participating seller, their booth or shop, and shop
                their listings online — the full Berlin Housewares vendor
                directory.
              </p>
            </div>
            <Link
              to="/sellers"
              className="btn shrink-0 bg-white text-ink hover:bg-mint"
            >
              Browse the directory
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
