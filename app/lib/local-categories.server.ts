import type {Storefront} from '@shopify/hydrogen';

/**
 * Shared data layer for the local-SEO category landing pages
 * (Handmade & Crafts, Custom & Made-to-Order, Local Home Services).
 *
 * Each page runs a Storefront product SEARCH for its theme (title/tag/type
 * match). When nothing matches yet — e.g. on Mock.shop locally, or before the
 * store has tagged its listings — it falls back to the most recent arrivals so
 * the grid never renders empty. Once real collections exist, these routes can
 * be repointed at them without touching the page shell.
 */

/** Card shape consumed by <ProductItem> (same fields as the search/shop grid). */
export type CategoryGridProduct = {
  id: string;
  handle: string;
  title: string;
  vendor: string;
  featuredImage: {
    id: string;
    altText: string | null;
    url: string;
    width: number | null;
    height: number | null;
  } | null;
  priceRange: {
    minVariantPrice: {amount: string; currencyCode: string};
    maxVariantPrice: {amount: string; currencyCode: string};
  };
  selectedOrFirstAvailableVariant: {
    id: string;
    availableForSale: boolean;
  } | null;
  seller: {
    reference: {
      handle: string | null;
      slug: {value: string | null} | null;
    } | null;
  } | null;
};

const CATEGORY_GRID_PRODUCT_FRAGMENT = `#graphql
  fragment CategoryGridProduct on Product {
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
        amount
        currencyCode
      }
      maxVariantPrice {
        amount
        currencyCode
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
` as const;

const CATEGORY_PRODUCTS_QUERY = `#graphql
  query CategoryProducts(
    $country: CountryCode
    $language: LanguageCode
    $query: String!
    $first: Int!
  ) @inContext(country: $country, language: $language) {
    products(first: $first, query: $query, sortKey: RELEVANCE) {
      nodes {
        ...CategoryGridProduct
      }
    }
  }
  ${CATEGORY_GRID_PRODUCT_FRAGMENT}
` as const;

const RECENT_PRODUCTS_QUERY = `#graphql
  query CategoryRecentProducts(
    $country: CountryCode
    $language: LanguageCode
    $first: Int!
  ) @inContext(country: $country, language: $language) {
    products(first: $first, sortKey: UPDATED_AT, reverse: true) {
      nodes {
        ...CategoryGridProduct
      }
    }
  }
  ${CATEGORY_GRID_PRODUCT_FRAGMENT}
` as const;

type ProductsResult = {products: {nodes: CategoryGridProduct[]} | null};

export async function loadCategoryProducts(
  storefront: Storefront,
  query: string,
  first = 12,
): Promise<{products: CategoryGridProduct[]; fallback: boolean}> {
  let nodes: CategoryGridProduct[] = [];
  try {
    const data = (await storefront.query(CATEGORY_PRODUCTS_QUERY, {
      variables: {query, first},
      cache: storefront.CacheShort(),
    })) as unknown as ProductsResult;
    nodes = data?.products?.nodes ?? [];
  } catch {
    nodes = [];
  }
  if (nodes.length) return {products: nodes, fallback: false};

  // Nothing matched (or no tagged listings yet) — show recent arrivals so the
  // page never looks empty.
  try {
    const data = (await storefront.query(RECENT_PRODUCTS_QUERY, {
      variables: {first},
      cache: storefront.CacheShort(),
    })) as unknown as ProductsResult;
    nodes = data?.products?.nodes ?? [];
  } catch {
    nodes = [];
  }
  return {products: nodes, fallback: true};
}
