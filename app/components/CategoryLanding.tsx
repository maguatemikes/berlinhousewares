import {Link} from 'react-router';
import {Image, Money} from '@shopify/hydrogen';
import type {MoneyV2} from '@shopify/hydrogen/storefront-api-types';
import type {ProductItemFragment} from 'storefrontapi.generated';
import {ProductItem} from '~/components/ProductItem';
import {FaqList} from '~/components/FaqList';
import {SHOPPER_FAQS} from '~/lib/faqs';
import {useVariantUrl} from '~/lib/variants';
import type {CategoryGridProduct} from '~/lib/local-categories.server';

/** The three ways an order reaches the buyer — chosen at checkout. */
const FULFILLMENT = [
  {
    t: 'Free local pickup',
    d: 'Collect from the seller’s booth inside the Berlin Farmers Market, or a shop within 1 mile of 41 Clementon Rd.',
  },
  {
    t: 'Local delivery',
    d: 'Can’t make the trip? Choose Local Delivery at checkout and we send it from our Berlin Housewares hub.',
  },
  {
    t: 'Nationwide shipping',
    d: 'Our team packs your order at 41 Clementon Rd and ships it straight to your door.',
  },
];

/**
 * Shared shell for the local-SEO category landing pages. Photo hero (eyebrow +
 * H1 + SEO copy) with the pickup / delivery / shipping strip, an optional
 * numbered "local guide" of in-stock finds (one lead find + cards), the product
 * grid, the shopper FAQ, then a seller cross-sell CTA. Mirrors the site's
 * Section rhythm, radii, buttons, and ProductItem card so new category pages
 * read identically to the rest of the storefront.
 */
export function CategoryLanding({
  eyebrow,
  title,
  intro,
  image,
  products,
  fallback,
  fallbackNote,
  secondary,
  primaryAction,
  guide,
}: {
  eyebrow: string;
  title: React.ReactNode;
  intro: string;
  /** Optional hero photo (a bundled asset in `public/`). */
  image?: {src: string; alt: string};
  products: CategoryGridProduct[];
  fallback: boolean;
  /** Line shown above the grid when we're showing recent arrivals, not matches. */
  fallbackNote: string;
  /** Optional related-link row rendered under the intro (e.g. sibling category). */
  secondary?: {label: string; to: string}[];
  /** Optional main button under the intro, e.g. a phone link for quotes. */
  primaryAction?: {label: string; href: string};
  /**
   * Optional numbered guide ("5 finds…") built from the first in-stock
   * products. Those products are then left out of the grid below it. `title`
   * is the headline's lead; `subtitle` is the rest of the same headline, set
   * smaller.
   */
  guide?: {eyebrow: string; title: string; subtitle?: string; count?: number};
}) {
  const finds = guide
    ? products
        .filter((p) => p.selectedOrFirstAvailableVariant?.availableForSale)
        .slice(0, guide.count ?? 5)
    : [];
  const showGuide = Boolean(guide) && finds.length > 0;
  const findIds = new Set(finds.map((p) => p.id));
  const gridProducts = products.filter((p) => !findIds.has(p.id));

  // Bands alternate paper / mint; the guide adds one band, so the ones after
  // it flip.
  const gridBg = showGuide ? 'bg-mint' : 'bg-paper';
  const emptyTileBg = showGuide ? 'bg-paper' : 'bg-mint';
  const faqBg = showGuide ? 'bg-paper' : 'bg-mint';

  return (
    <div className="bg-paper">
      {/* Hero / SEO band */}
      <section className="bg-mint">
        <div className="ui-container py-16 md:py-24">
          <div
            className={
              image
                ? 'grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16'
                : undefined
            }
          >
            <div>
              <span className="eyebrow text-brand-700">{eyebrow}</span>
              <h1 className="mt-3 max-w-4xl text-4xl font-extrabold uppercase leading-[0.95] tracking-tight text-ink md:text-6xl">
                {title}
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
                {intro}
              </p>
              {(primaryAction || (secondary && secondary.length > 0)) && (
                <div className="mt-8 flex flex-wrap gap-3">
                  {primaryAction && (
                    <a
                      href={primaryAction.href}
                      className="btn btn-dark py-2.5"
                    >
                      {primaryAction.label}
                    </a>
                  )}
                  {secondary?.map((s) => (
                    <Link
                      key={s.to}
                      to={s.to}
                      className="btn btn-outline !py-2.5"
                    >
                      {s.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {image && (
              <div className="relative aspect-[3/2] overflow-hidden rounded-3xl bg-mint-deep">
                <img
                  src={image.src}
                  alt={image.alt}
                  width={800}
                  height={533}
                  loading="eager"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/80 to-transparent p-5 pt-16 md:p-6 md:pt-20">
                  <span className="eyebrow text-brand-400">
                    Berlin Farmers Market
                  </span>
                  <p className="mt-1 text-lg font-extrabold uppercase leading-tight tracking-tight text-white md:text-xl">
                    41 Clementon Rd · Berlin, NJ
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Local action strip — how the order reaches the buyer */}
          <div className="mt-12 md:mt-16">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="eyebrow text-brand-700">Three ways to get it</span>
              <span className="text-xs font-semibold text-muted">
                You choose at checkout
              </span>
            </div>
            <ul className="mt-4 grid divide-y divide-black/10 overflow-hidden rounded-3xl border border-black/10 bg-paper md:grid-cols-3 md:divide-x md:divide-y-0">
              {FULFILLMENT.map((f, i) => (
                <li key={f.t} className="p-6 md:p-8">
                  <span className="text-sm font-extrabold tabular-nums text-brand-700">
                    0{i + 1}
                  </span>
                  <h2 className="mt-3 text-xl font-extrabold uppercase leading-[1.05] tracking-tight text-ink">
                    {f.t}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    {f.d}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Numbered local guide — one lead find, then cards */}
      {showGuide && guide && (
        <section className="bg-paper">
          <div className="ui-container py-16 md:py-24">
            <div className="flex flex-wrap items-center gap-3">
              <span className="eyebrow text-brand-700">{guide.eyebrow}</span>
              {fallback && (
                <span className="rounded-full bg-mint px-3 py-1 text-xs font-semibold text-ink">
                  {fallbackNote}
                </span>
              )}
            </div>
            <h2 className="mt-3 max-w-4xl text-3xl font-extrabold uppercase leading-[1.03] tracking-tight text-ink md:text-5xl">
              {guide.title}
              {guide.subtitle && (
                <span className="mt-3 block text-lg leading-snug text-brand-700 md:text-2xl">
                  {guide.subtitle}
                </span>
              )}
            </h2>

            <ol className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:mt-14 lg:grid-cols-4">
              {finds.map((product, i) =>
                i === 0 ? (
                  <LeadFind key={product.id} product={product} />
                ) : (
                  <FindCard key={product.id} product={product} />
                ),
              )}
            </ol>
          </div>
        </section>
      )}

      {/* Product grid */}
      {(!showGuide || gridProducts.length > 0) && (
        <section className={gridBg}>
          <div className="ui-container py-16 md:py-24">
            <div className="mb-8 flex items-end justify-between gap-4">
              <div>
                <span className="eyebrow text-brand-700">
                  {fallback ? 'Fresh on the shelf' : 'In stock now'}
                </span>
                <h2 className="mt-2 text-3xl font-extrabold uppercase tracking-tight text-ink md:text-4xl">
                  {fallback ? 'Recent arrivals' : 'Shop the collection'}
                </h2>
              </div>
              <Link
                to="/collections/all"
                className="hidden shrink-0 text-sm font-semibold text-brand-700 hover:underline sm:inline"
              >
                View all →
              </Link>
            </div>

            {fallback && !showGuide && (
              <p className="mb-6 text-sm text-muted">{fallbackNote}</p>
            )}

            {gridProducts.length ? (
              <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
                {gridProducts.map((product, i) => (
                  <ProductItem
                    key={product.id}
                    product={product as unknown as ProductItemFragment}
                    loading={!showGuide && i < 8 ? 'eager' : 'lazy'}
                  />
                ))}
              </div>
            ) : (
              <div
                className={`rounded-3xl px-6 py-16 text-center ${emptyTileBg}`}
              >
                <p className="text-lg font-bold text-ink">
                  Listings coming soon
                </p>
                <p className="mx-auto mt-1 max-w-md text-sm text-muted">
                  We’re adding local makers to this category. In the meantime,
                  browse the full catalog or become a seller.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <Link to="/collections/all" className="btn btn-dark">
                    Shop all products
                  </Link>
                  <Link to="/consign" className="btn btn-outline">
                    Become a Local Seller
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Shopper FAQ — same answers as /faq */}
      <section className={faqBg}>
        <div className="ui-container grid gap-8 py-16 md:py-24 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div>
            <span className="eyebrow text-brand-700">Good to know</span>
            <h2 className="mt-2 text-3xl font-extrabold uppercase leading-[1.05] tracking-tight text-ink md:text-4xl">
              Pickup, delivery &amp; custom orders
            </h2>
            <p className="mt-4 max-w-md leading-relaxed text-muted">
              How ordering works at the Berlin Farmers Market and within 1 mile
              of 41 Clementon Rd.
            </p>
            <Link to="/faq" className="btn btn-outline mt-6">
              See all questions
            </Link>
          </div>
          <FaqList faqs={SHOPPER_FAQS} className="self-start lg:mt-0" />
        </div>
      </section>

      {/* Seller cross-sell */}
      <section className={faqBg}>
        <div className="ui-container pb-16 md:pb-24">
          <div className="flex flex-col items-start gap-5 rounded-3xl bg-brand-700 p-8 md:flex-row md:items-center md:justify-between md:p-12">
            <div className="max-w-xl">
              <h2 className="text-2xl font-extrabold uppercase tracking-tight text-white md:text-3xl">
                Make or offer this locally?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/85 md:text-base">
                List your products or services on Berlin Housewares — keep your
                inventory, and we’ll send local customers straight to your booth
                or shop within 1 mile of 41 Clementon Rd.
              </p>
            </div>
            <Link
              to="/consign"
              className="btn shrink-0 bg-white text-ink hover:bg-mint"
            >
              Become a Local Seller
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

/** Photo tile shared by the guide's finds. */
function FindImage({
  product,
  sizes,
  loading,
}: {
  product: CategoryGridProduct;
  sizes: string;
  loading: 'eager' | 'lazy';
}) {
  const image = product.featuredImage;
  return image ? (
    <Image
      alt={image.altText || product.title}
      aspectRatio="1/1"
      data={image}
      loading={loading}
      sizes={sizes}
      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
    />
  ) : (
    <div className="grid h-full place-items-center text-brand-600">
      <span className="text-sm font-bold lowercase">berlinhousewares</span>
    </div>
  );
}

/** Find No. 01 — the lead entry: large photo beside an oversized numeral. */
function LeadFind({product}: {product: CategoryGridProduct}) {
  const url = useVariantUrl(product.handle);
  return (
    <li className="col-span-2 grid items-center gap-6 border-b border-black/10 pb-10 md:grid-cols-2 md:gap-12 md:pb-14 lg:col-span-4">
      <Link
        to={url}
        prefetch="intent"
        aria-label={product.title}
        className="group block aspect-square overflow-hidden rounded-3xl border border-black/10 bg-mint"
      >
        <FindImage
          product={product}
          loading="eager"
          sizes="(min-width: 48em) 50vw, 100vw"
        />
      </Link>

      <div>
        <div className="flex items-end gap-4">
          <span className="text-7xl font-extrabold leading-[0.8] tracking-tight tabular-nums text-brand-700 md:text-8xl">
            01
          </span>
          <span className="eyebrow pb-1 text-muted">Top find</span>
        </div>
        <h3 className="mt-6 text-3xl font-extrabold uppercase leading-[1.03] tracking-tight text-ink md:text-4xl">
          <Link to={url} prefetch="intent" className="hover:text-brand-700">
            {product.title}
          </Link>
        </h3>
        <p className="mt-2 text-sm text-muted">
          {product.vendor || 'Berlin Housewares'}
        </p>
        {product.description && (
          <p className="mt-4 line-clamp-4 max-w-xl leading-relaxed text-muted">
            {product.description}
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-5">
          <span className="text-2xl font-extrabold text-ink">
            <Money data={product.priceRange.minVariantPrice as MoneyV2} />
          </span>
          <Link to={url} prefetch="intent" className="btn btn-dark">
            View product
          </Link>
        </div>
      </div>
    </li>
  );
}

/** The finds after the lead one — a photo card. */
function FindCard({product}: {product: CategoryGridProduct}) {
  const url = useVariantUrl(product.handle);
  return (
    <li className="group relative">
      <div className="aspect-square overflow-hidden rounded-3xl border border-black/10 bg-mint">
        <FindImage
          product={product}
          loading="lazy"
          sizes="(min-width: 64em) 25vw, 50vw"
        />
      </div>
      <h3 className="mt-4 line-clamp-2 min-h-[2.2em] text-base font-extrabold uppercase leading-[1.1] tracking-tight text-ink md:text-lg">
        {product.title}
      </h3>
      <p className="mt-1 text-xs text-muted">
        {product.vendor || 'Berlin Housewares'}
      </p>
      <div className="mt-2 flex items-center justify-between gap-3">
        <span className="text-sm font-bold text-brand-700">
          <Money data={product.priceRange.minVariantPrice as MoneyV2} />
        </span>
        <span className="text-sm font-semibold text-ink group-hover:text-brand-700">
          View <span aria-hidden="true">→</span>
        </span>
      </div>
      {/* Whole card links to the product page. */}
      <Link
        to={url}
        prefetch="intent"
        aria-label={product.title}
        className="absolute inset-0"
      />
    </li>
  );
}
