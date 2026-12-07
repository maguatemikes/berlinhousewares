/**
 * Shopify Admin API client (server-only) — the WRITE side of the seller
 * automation. The Storefront API can only read; creating metaobject entries and
 * setting product metafields require the Admin API.
 *
 * Needs a custom-app Admin token with scopes: write_metaobjects, write_products,
 * read_products — provided as the `PRIVATE_ADMIN_API_TOKEN` secret (never commit).
 *
 * Used by app/routes/admin.sync-sellers.tsx (Phase 2, docs/seller-storefront-plan.md).
 */

declare global {
  // Augment the Hydrogen Env with the Admin credentials (all optional so builds
  // pass without them — the sync route degrades to a "not configured" message).
  interface Env {
    PRIVATE_ADMIN_API_TOKEN?: string;
    PRIVATE_ADMIN_CLIENT_ID?: string;
    PRIVATE_ADMIN_CLIENT_SECRET?: string;
    /** Gate for /admin/sync-sellers — without a matching ?key= the route 404s. */
    PRIVATE_SYNC_SECRET?: string;
  }
}

const ADMIN_API_VERSION = '2025-01';

export type AdminEnv = {
  PUBLIC_STORE_DOMAIN: string;
  /** Classic custom-app token (`shpat_…`) — used directly if present. */
  PRIVATE_ADMIN_API_TOKEN?: string;
  /** New Dev-Dashboard app credentials — exchanged for a token at runtime. */
  PRIVATE_ADMIN_CLIENT_ID?: string;
  PRIVATE_ADMIN_CLIENT_SECRET?: string;
  /** ResaleOS API key — lets the automation resolve SKU → consignor.accountId. */
  PRIVATE_RESALEOS_API_KEY?: string;
  /** Gate for /admin/sync-sellers. */
  PRIVATE_SYNC_SECRET?: string;
};

export function hasAdminToken(env: AdminEnv): boolean {
  return Boolean(
    env.PRIVATE_ADMIN_API_TOKEN ||
      (env.PRIVATE_ADMIN_CLIENT_ID && env.PRIVATE_ADMIN_CLIENT_SECRET),
  );
}

// Client-credentials tokens are short-lived — cache per worker instance and
// refresh a minute before expiry.
let cachedToken: {token: string; expiresAt: number} | null = null;

async function getAdminToken(env: AdminEnv): Promise<string> {
  if (env.PRIVATE_ADMIN_API_TOKEN) return env.PRIVATE_ADMIN_API_TOKEN;

  const id = env.PRIVATE_ADMIN_CLIENT_ID;
  const secret = env.PRIVATE_ADMIN_CLIENT_SECRET;
  if (!id || !secret) throw new Error('Admin API credentials are not set');

  if (cachedToken && Date.now() < cachedToken.expiresAt - 60_000) {
    return cachedToken.token;
  }

  const res = await fetch(
    `https://${env.PUBLIC_STORE_DOMAIN}/admin/oauth/access_token`,
    {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        client_id: id,
        client_secret: secret,
        grant_type: 'client_credentials',
      }),
    },
  );
  if (!res.ok) {
    throw new Error(
      `Admin token exchange failed (${res.status}): ${await res.text()}`,
    );
  }
  const json = (await res.json()) as {access_token: string; expires_in?: number};
  cachedToken = {
    token: json.access_token,
    expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000,
  };
  return cachedToken.token;
}

async function adminGraphQL<T = Record<string, unknown>>(
  env: AdminEnv,
  query: string,
  variables: Record<string, unknown>,
): Promise<T> {
  const token = await getAdminToken(env);

  const res = await fetch(
    `https://${env.PUBLIC_STORE_DOMAIN}/admin/api/${ADMIN_API_VERSION}/graphql.json`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Access-Token': token,
      },
      body: JSON.stringify({query, variables}),
    },
  );

  const json = (await res.json()) as {data?: T; errors?: unknown};
  if (json.errors) {
    throw new Error(`Admin API error: ${JSON.stringify(json.errors)}`);
  }
  return json.data as T;
}

/**
 * Get a seller metaobject by its stable handle, or create it if missing.
 * On an existing seller we only REFRESH an auto-placeholder name ("" or
 * "Seller A-…") with the real name once ResaleOS provides it — a name you (or
 * the seller) edited by hand is never clobbered. New sellers are seeded with the
 * given name and set ACTIVE so the Storefront can read them.
 */
export async function ensureSeller(
  env: AdminEnv,
  {slug, displayName}: {slug: string; displayName: string},
): Promise<{id: string; created: boolean}> {
  const existing = await adminGraphQL<{
    metaobjectByHandle:
      | {id: string; displayName?: {value: string | null} | null}
      | null;
  }>(env, METAOBJECT_BY_HANDLE, {
    handle: {type: 'seller', handle: slug},
  });

  if (existing.metaobjectByHandle?.id) {
    const id = existing.metaobjectByHandle.id;
    const current = existing.metaobjectByHandle.displayName?.value?.trim() ?? '';
    // Refresh ONLY an auto-placeholder ("" or "Seller A-…"); leave edits alone.
    const isPlaceholder = current === '' || /^seller\s/i.test(current);
    if (isPlaceholder && displayName && displayName !== current) {
      await adminGraphQL(env, METAOBJECT_UPDATE, {
        id,
        metaobject: {fields: [{key: 'display_name', value: displayName}]},
      });
    }
    return {id, created: false};
  }

  const created = await adminGraphQL<{
    metaobjectCreate: {
      metaobject: {id: string} | null;
      userErrors: Array<{field: string[]; message: string}>;
    };
  }>(env, METAOBJECT_CREATE, {
    metaobject: {
      type: 'seller',
      handle: slug,
      capabilities: {publishable: {status: 'ACTIVE'}},
      fields: [
        {key: 'slug', value: slug},
        {key: 'display_name', value: displayName},
      ],
    },
  });

  const errs = created.metaobjectCreate.userErrors;
  if (errs?.length) throw new Error(JSON.stringify(errs));
  const id = created.metaobjectCreate.metaobject?.id;
  if (!id) throw new Error('metaobjectCreate returned no id');
  return {id, created: true};
}

/**
 * Add a tag to a product (additive — `tagsAdd` never replaces existing tags).
 * Used by the sweep to stamp a filterable `seller-<slug>` key, so the storefront
 * can paginate one seller's products natively (the `custom.seller` metaobject
 * reference isn't filterable in the Storefront API).
 */
export async function addProductTag(
  env: AdminEnv,
  productId: string,
  tag: string,
): Promise<void> {
  const data = await adminGraphQL<{
    tagsAdd: {userErrors: Array<{field: string[]; message: string}>};
  }>(env, TAGS_ADD, {id: productId, tags: [tag]});

  const errs = data.tagsAdd.userErrors;
  if (errs?.length) throw new Error(JSON.stringify(errs));
}

/** Set a product's custom.seller metafield → a seller metaobject. */
export async function setProductSeller(
  env: AdminEnv,
  productId: string,
  metaobjectId: string,
): Promise<void> {
  const data = await adminGraphQL<{
    metafieldsSet: {
      userErrors: Array<{field: string[]; message: string}>;
    };
  }>(env, METAFIELDS_SET, {
    metafields: [
      {
        ownerId: productId,
        namespace: 'custom',
        key: 'seller',
        type: 'metaobject_reference',
        value: metaobjectId,
      },
    ],
  });

  const errs = data.metafieldsSet.userErrors;
  if (errs?.length) throw new Error(JSON.stringify(errs));
}

/**
 * Link a DoorDash delivery onto a Shopify order: writes a `custom.doordash_delivery`
 * JSON metafield (id, tracking URL, status, fee) and appends an order note. This is
 * the outbound half of the local-delivery flow — the saved delivery id is what later
 * lets a DoorDash status webhook find the right order to mark fulfilled.
 */
export async function setOrderDoorDashDelivery(
  env: AdminEnv,
  orderId: string,
  delivery: {
    deliveryId: string;
    trackingUrl: string;
    status: string;
    fee?: number;
    supportReference?: string;
  },
): Promise<void> {
  const value = JSON.stringify({
    delivery_id: delivery.deliveryId,
    tracking_url: delivery.trackingUrl,
    status: delivery.status,
    ...(delivery.fee != null ? {fee: delivery.fee} : {}),
    ...(delivery.supportReference ? {support_reference: delivery.supportReference} : {}),
    updated_at: new Date().toISOString(),
  });

  const data = await adminGraphQL<{
    metafieldsSet: {userErrors: Array<{field: string[]; message: string}>};
  }>(env, METAFIELDS_SET_ORDER, {
    metafields: [
      {
        ownerId: orderId,
        namespace: 'custom',
        key: 'doordash_delivery',
        type: 'json',
        value,
      },
    ],
  });
  const errs = data.metafieldsSet.userErrors;
  if (errs?.length) throw new Error(JSON.stringify(errs));
}

/**
 * Mark an order fulfilled with a DoorDash tracking link — the standard, customer-
 * facing way to surface the delivery. Fulfils every open fulfillment order on the
 * order and attaches the tracking URL (company "DoorDash"). Set notifyCustomer to
 * email the buyer the tracking link. This is the return-flow action, run when the
 * DoorDash delivery reaches "delivered" (or at dispatch, if you prefer).
 */
export async function createFulfillmentWithTracking(
  env: AdminEnv,
  orderId: string,
  tracking: {
    trackingUrl: string;
    trackingNumber?: string;
    company?: string;
    notifyCustomer?: boolean;
  },
): Promise<{fulfillmentId: string; status: string}> {
  // 1. Find the order's open fulfillment orders (what we actually fulfil against).
  const fo = await adminGraphQL<{
    order: {
      fulfillmentOrders: {
        nodes: Array<{id: string; status: string}>;
      };
    } | null;
  }>(env, FULFILLMENT_ORDERS_QUERY, {id: orderId});

  const open = (fo.order?.fulfillmentOrders.nodes ?? []).filter(
    (n) => n.status === 'OPEN' || n.status === 'IN_PROGRESS',
  );
  if (!open.length) {
    throw new Error('No open fulfillment orders on this order (already fulfilled?)');
  }

  // 2. Create the fulfillment with the tracking info.
  const data = await adminGraphQL<{
    fulfillmentCreateV2: {
      fulfillment: {id: string; status: string} | null;
      userErrors: Array<{field: string[]; message: string}>;
    };
  }>(env, FULFILLMENT_CREATE, {
    fulfillment: {
      lineItemsByFulfillmentOrder: open.map((n) => ({fulfillmentOrderId: n.id})),
      trackingInfo: {
        company: tracking.company ?? 'DoorDash',
        url: tracking.trackingUrl,
        ...(tracking.trackingNumber ? {number: tracking.trackingNumber} : {}),
      },
      notifyCustomer: tracking.notifyCustomer ?? false,
    },
  });

  const errs = data.fulfillmentCreateV2.userErrors;
  if (errs?.length) throw new Error(JSON.stringify(errs));
  const f = data.fulfillmentCreateV2.fulfillment;
  if (!f) throw new Error('fulfillmentCreateV2 returned no fulfillment');
  return {fulfillmentId: f.id, status: f.status};
}

// NOTE: these are Admin API operations — intentionally NOT tagged `#graphql`
// so Hydrogen's Storefront codegen skips them (they'd fail Storefront-schema
// validation). Responses are typed via the adminGraphQL<T> generic instead.
const FULFILLMENT_ORDERS_QUERY = `
  query OrderFulfillmentOrders($id: ID!) {
    order(id: $id) {
      fulfillmentOrders(first: 10) {
        nodes { id status }
      }
    }
  }
`;

const FULFILLMENT_CREATE = `
  mutation CreateFulfillment($fulfillment: FulfillmentV2Input!) {
    fulfillmentCreateV2(fulfillment: $fulfillment) {
      fulfillment { id status trackingInfo { company number url } }
      userErrors { field message }
    }
  }
`;

const METAFIELDS_SET_ORDER = `
  mutation SetOrderDelivery($metafields: [MetafieldsSetInput!]!) {
    metafieldsSet(metafields: $metafields) {
      userErrors { field message }
    }
  }
`;
const METAOBJECT_BY_HANDLE = `
  query SellerByHandle($handle: MetaobjectHandleInput!) {
    metaobjectByHandle(handle: $handle) {
      id
      displayName: field(key: "display_name") { value }
    }
  }
`;

const METAOBJECT_UPDATE = `
  mutation UpdateSeller($id: ID!, $metaobject: MetaobjectUpdateInput!) {
    metaobjectUpdate(id: $id, metaobject: $metaobject) {
      userErrors { field message }
    }
  }
`;

const METAOBJECT_CREATE = `
  mutation CreateSeller($metaobject: MetaobjectCreateInput!) {
    metaobjectCreate(metaobject: $metaobject) {
      metaobject { id handle }
      userErrors { field message }
    }
  }
`;

const METAFIELDS_SET = `
  mutation SetProductSeller($metafields: [MetafieldsSetInput!]!) {
    metafieldsSet(metafields: $metafields) {
      userErrors { field message }
    }
  }
`;

const TAGS_ADD = `
  mutation AddProductTag($id: ID!, $tags: [String!]!) {
    tagsAdd(id: $id, tags: $tags) {
      userErrors { field message }
    }
  }
`;
