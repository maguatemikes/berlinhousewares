import type {Storefront} from '@shopify/hydrogen';
import type {Route} from './+types/feeds.google-products[.xml]';
import {numericId} from '~/lib/analytics/dataLayer';

/**
 * Google Merchant Center product feed — `/feeds/google-products.xml`.
 *
 * RSS 2.0 + Google's `g:` namespace, one <item> per product VARIANT, built live
 * from the Storefront API so new/changed Shopify products appear on their own.
 * Registered in Merchant Center as a scheduled-fetch data source (this replaces
 * the Shopify "Google & YouTube" app, which we deliberately don't install).
 *
 * `g:id` is the numeric variant id — the same id the GTM dataLayer sends as
 * `item_id` (see `app/lib/analytics/dataLayer.ts`), so Google Ads / Meta can
 * match feed products to tracked events. Don't change one without the other.
 *
 * Shipping and tax are configured once in Merchant Center, not per item.
 */

// The whole feed is rebuilt at most once per hour per server process. Google
// fetches about once a day, so this only guards against repeated hits.
const CACHE_TTL_MS = 60 * 60 * 1000;

// Google's documented limits.
const MAX_TITLE = 150;
const MAX_DESCRIPTION = 5000;
const MAX_ADDITIONAL_IMAGES = 10;

const CONDITIONS = new Set(['new', 'used', 'refurbished']);

// Add this tag to a product in Shopify to keep it out of the feed.
const EXCLUDE_TAG = 'exclude-google-feed';

type Money = {amount: string; currencyCode: string};

type FeedVariant = {
  id: string;
  sku: string | null;
  barcode: string | null;
  availableForSale: boolean;
  price: Money;
  compareAtPrice: Money | null;
  image: {url: string} | null;
  selectedOptions: Array<{name: string; value: string}>;
};

type VariantConnection = {
  pageInfo: {hasNextPage: boolean; endCursor: string | null};
  nodes: FeedVariant[];
};

type FeedProduct = {
  id: string;
  handle: string;
  title: string;
  description: string;
  vendor: string;
  productType: string;
  tags: string[];
  isGiftCard: boolean;
  category: {name: string} | null;
  condition: {value: string} | null;
  featuredImage: {url: string} | null;
  images: {nodes: Array<{url: string}>};
  variants: VariantConnection;
};

let memo: {origin: string; at: number; body: string} | null = null;
let inFlight: {origin: string; promise: Promise<string>} | null = null;

export async function loader({
  request,
  context: {storefront},
}: Route.LoaderArgs) {
  const origin = new URL(request.url).origin;

  if (memo && memo.origin === origin && Date.now() - memo.at < CACHE_TTL_MS) {
    return xmlResponse(memo.body);
  }

  // Share one rebuild between concurrent requests.
  if (!inFlight || inFlight.origin !== origin) {
    const promise = loadCatalog(storefront)
      .then((products) => buildFeed(origin, products))
      .finally(() => {
        if (inFlight?.promise === promise) inFlight = null;
      });
    inFlight = {origin, promise};
  }

  try {
    const body = await inFlight.promise;
    memo = {origin, at: Date.now(), body};
    return xmlResponse(body);
  } catch (error) {
    // Shopify hiccup: a slightly old feed beats an error for Google's fetcher.
    if (memo && memo.origin === origin) return xmlResponse(memo.body);
    throw error;
  }
}

function xmlResponse(body: string) {
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': `public, max-age=${CACHE_TTL_MS / 1000}`,
      // A data file for Merchant Center, not a page for search results.
      'X-Robots-Tag': 'noindex',
    },
  });
}

/** Every product with every variant (both levels paginated). */
async function loadCatalog(storefront: Storefront): Promise<FeedProduct[]> {
  const all: FeedProduct[] = [];
  let cursor: string | null = null;

  do {
    const {products} = (await storefront.query(FEED_PRODUCTS_QUERY, {
      variables: {cursor},
      cache: storefront.CacheNone(),
    })) as unknown as {
      products: {
        pageInfo: {hasNextPage: boolean; endCursor: string | null};
        nodes: FeedProduct[];
      };
    };
    all.push(...products.nodes);
    cursor = products.pageInfo.hasNextPage ? products.pageInfo.endCursor : null;
  } while (cursor);

  // A few products have more variants than one page holds — fetch the rest.
  for (const product of all) {
    let variantCursor = product.variants.pageInfo.hasNextPage
      ? product.variants.pageInfo.endCursor
      : null;
    while (variantCursor) {
      const data = (await storefront.query(FEED_MORE_VARIANTS_QUERY, {
        variables: {id: product.id, cursor: variantCursor},
        cache: storefront.CacheNone(),
      })) as unknown as {product: {variants: VariantConnection} | null};
      const more = data.product?.variants;
      if (!more) break;
      product.variants.nodes.push(...more.nodes);
      variantCursor = more.pageInfo.hasNextPage ? more.pageInfo.endCursor : null;
    }
  }

  return all;
}

function buildFeed(origin: string, products: FeedProduct[]): string {
  const items: string[] = [];

  for (const product of products) {
    if (product.isGiftCard) continue;
    if (product.tags.some((t) => t.toLowerCase() === EXCLUDE_TAG)) continue;

    // Google rejects a $0 price, so unpriced variants stay out of the feed.
    const variants = product.variants.nodes.filter(
      (v) => Number(v.price.amount) > 0,
    );
    const grouped = variants.length > 1;

    for (const variant of variants) {
      const item = buildItem(origin, product, variant, grouped);
      if (item) items.push(item);
    }
  }

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">\n` +
    `  <channel>\n` +
    `    <title>Berlin Housewares</title>\n` +
    `    <link>${esc(origin)}</link>\n` +
    `    <description>Berlin Housewares product feed</description>\n` +
    items.join('\n') +
    `\n  </channel>\n</rss>\n`
  );
}

function buildItem(
  origin: string,
  product: FeedProduct,
  variant: FeedVariant,
  grouped: boolean,
): string | null {
  const productImages = product.images.nodes.map((i) => i.url);
  const mainImage =
    variant.image?.url ?? product.featuredImage?.url ?? productImages[0];
  // image_link is required — a product with no photo can't be listed.
  if (!mainImage) return null;

  // Shopify's placeholder option on single-variant products is not a real choice.
  const options = variant.selectedOptions.filter(
    (o) => !(o.name === 'Title' && /^default/i.test(o.value)),
  );
  const option = (name: string) =>
    options.find((o) => o.name.toLowerCase() === name)?.value;

  const title = options.length
    ? `${product.title} - ${options.map((o) => o.value).join(' / ')}`
    : product.title;

  // Variant selection on the PDP is URL-driven (?Color=…&Size=…).
  const query = new URLSearchParams(options.map((o) => [o.name, o.value]));
  const link =
    `${origin}/products/${product.handle}` +
    (options.length ? `?${query.toString()}` : '');

  const price = Number(variant.price.amount);
  const compareAt = variant.compareAtPrice
    ? Number(variant.compareAtPrice.amount)
    : 0;
  const onSale = compareAt > price;

  const condition = product.condition?.value?.trim().toLowerCase() ?? '';
  const gtin = validGtin(variant.barcode, variant.sku);
  const productType = product.productType || product.category?.name || '';
  const color = option('color');
  // Baby clothing is sized by age ("12 Months") — that is a size to Google.
  const size = option('size') ?? option('age');
  const multipack = packCount(option('packaging'));

  const lines = [
    tag('g:id', numericId(variant.id)),
    grouped ? tag('g:item_group_id', numericId(product.id)) : '',
    tag('g:title', truncate(title, MAX_TITLE)),
    // Google requires a description; fall back to the title when Shopify's is empty.
    tag(
      'g:description',
      truncate(product.description.trim() || product.title, MAX_DESCRIPTION),
    ),
    tag('g:link', link),
    tag('g:image_link', mainImage),
    ...productImages
      .filter((url) => url !== mainImage)
      .slice(0, MAX_ADDITIONAL_IMAGES)
      .map((url) => tag('g:additional_image_link', url)),
    tag(
      'g:availability',
      variant.availableForSale ? 'in_stock' : 'out_of_stock',
    ),
    tag('g:price', money(onSale ? compareAt : price, variant.price.currencyCode)),
    onSale ? tag('g:sale_price', money(price, variant.price.currencyCode)) : '',
    tag('g:condition', CONDITIONS.has(condition) ? condition : 'new'),
    product.vendor ? tag('g:brand', product.vendor) : '',
    gtin ? tag('g:gtin', gtin) : tag('g:identifier_exists', 'no'),
    productType ? tag('g:product_type', productType) : '',
    color ? tag('g:color', color) : '',
    size ? tag('g:size', size) : '',
    multipack ? tag('g:multipack', String(multipack)) : '',
  ].filter(Boolean);

  return `    <item>\n${lines.map((l) => `      ${l}`).join('\n')}\n    </item>`;
}

/**
 * Most barcodes in the catalog are just a copy of the SKU, which is not a GTIN —
 * sending those would get the items rejected. Only pass real ones through.
 */
function validGtin(barcode: string | null, sku: string | null): string | null {
  const value = barcode?.trim();
  if (!value || value === sku?.trim()) return null;
  return /^(\d{8}|\d{12}|\d{13}|\d{14})$/.test(value) ? value : null;
}

/**
 * "Packaging" option → units per pack ("12 pieces", "144pcs/Case", "0012-V").
 * Returns a number only for a recognised shape with more than one unit.
 */
function packCount(packaging?: string): number | null {
  if (!packaging) return null;
  const m = /^0*(\d+)\s*(?:pieces?|pcs\/case|-v)$/i.exec(packaging.trim());
  const count = m ? Number(m[1]) : 0;
  return count > 1 ? count : null;
}

function money(amount: number, currencyCode: string): string {
  return `${amount.toFixed(2)} ${currencyCode}`;
}

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value;
}

function tag(name: string, value: string): string {
  return `<${name}>${esc(value)}</${name}>`;
}

/** XML-escape, and drop control characters that are illegal in XML 1.0. */
function esc(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const FEED_VARIANT_FRAGMENT = `#graphql
  fragment GoogleFeedVariant on ProductVariant {
    id
    sku
    barcode
    availableForSale
    price {
      amount
      currencyCode
    }
    compareAtPrice {
      amount
      currencyCode
    }
    image {
      url
    }
    selectedOptions {
      name
      value
    }
  }
` as const;

const FEED_PRODUCTS_QUERY = `#graphql
  query GoogleFeedProducts(
    $country: CountryCode
    $language: LanguageCode
    $cursor: String
  ) @inContext(country: $country, language: $language) {
    products(first: 250, after: $cursor) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        id
        handle
        title
        description
        vendor
        productType
        tags
        isGiftCard
        category {
          name
        }
        condition: metafield(namespace: "custom", key: "condition") {
          value
        }
        featuredImage {
          url
        }
        images(first: 10) {
          nodes {
            url
          }
        }
        variants(first: 250) {
          pageInfo {
            hasNextPage
            endCursor
          }
          nodes {
            ...GoogleFeedVariant
          }
        }
      }
    }
  }
  ${FEED_VARIANT_FRAGMENT}
` as const;

const FEED_MORE_VARIANTS_QUERY = `#graphql
  query GoogleFeedMoreVariants(
    $country: CountryCode
    $language: LanguageCode
    $id: ID!
    $cursor: String
  ) @inContext(country: $country, language: $language) {
    product(id: $id) {
      variants(first: 250, after: $cursor) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          ...GoogleFeedVariant
        }
      }
    }
  }
  ${FEED_VARIANT_FRAGMENT}
` as const;
