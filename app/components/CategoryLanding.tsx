import {Link} from 'react-router';
import type {ProductItemFragment} from 'storefrontapi.generated';
import {ProductItem} from '~/components/ProductItem';
import type {CategoryGridProduct} from '~/lib/local-categories.server';

/**
 * Shared shell for the local-SEO category landing pages. Full-width intro band
 * (eyebrow + H1 + SEO copy) over a product grid, then a seller cross-sell CTA.
 * Mirrors the site's Section rhythm, radii, buttons, and ProductItem card so new
 * category pages read identically to the rest of the storefront.
 */
export function CategoryLanding({
  eyebrow,
  title,
  intro,
  products,
  fallback,
  fallbackNote,
  secondary,
}: {
  eyebrow: string;
  title: React.ReactNode;
  intro: string;
  products: CategoryGridProduct[];
  fallback: boolean;
  /** Line shown above the grid when we're showing recent arrivals, not matches. */
  fallbackNote: string;
  /** Optional related-link row rendered under the intro (e.g. sibling category). */
  secondary?: {label: string; to: string}[];
}) {
  return (
    <div className="bg-paper">
      {/* Intro / SEO band */}
      <section className="bg-mint">
        <div className="ui-container py-16 md:py-24">
          <span className="eyebrow text-brand-700">{eyebrow}</span>
          <h1 className="mt-3 max-w-4xl text-4xl font-extrabold uppercase leading-[0.95] tracking-tight text-ink md:text-6xl">
            {title}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
            {intro}
          </p>
          {secondary && secondary.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-3">
              {secondary.map((s) => (
                <Link key={s.to} to={s.to} className="btn btn-outline !py-2.5">
                  {s.label}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Product grid */}
      <section className="bg-paper">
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

          {fallback && (
            <p className="mb-6 text-sm text-muted">{fallbackNote}</p>
          )}

          {products.length ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
              {products.map((product, i) => (
                <ProductItem
                  key={product.id}
                  product={product as unknown as ProductItemFragment}
                  loading={i < 8 ? 'eager' : 'lazy'}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl bg-mint px-6 py-16 text-center">
              <p className="text-lg font-bold text-ink">Listings coming soon</p>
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

      {/* Seller cross-sell */}
      <section className="bg-mint">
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
