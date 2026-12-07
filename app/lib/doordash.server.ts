/**
 * DoorDash Drive API client (server-only) — white-label local delivery.
 *
 * Powers the "Local delivery" fulfilment path: when a Berlin Housewares order
 * is placed with local delivery, we call DoorDash to dispatch a Dasher, then
 * link the returned delivery back to the Shopify order.
 *
 * Auth is a per-request JWT (HS256, DD-JWT-V1) signed with the access-key
 * signing secret — see https://developer.doordash.com (Credentials).
 * Sandbox and production share the host; the access key decides the environment.
 *
 * Needs these secrets (never commit — .env is git-ignored):
 *   DD_DEVELOPER_ID, DD_KEY_ID, DD_SIGNING_SECRET
 */

import crypto from 'node:crypto';

declare global {
  interface Env {
    DD_DEVELOPER_ID?: string;
    DD_KEY_ID?: string;
    DD_SIGNING_SECRET?: string;
  }
}

const BASE = 'https://openapi.doordash.com/drive/v2';

export type DoorDashEnv = {
  DD_DEVELOPER_ID?: string;
  DD_KEY_ID?: string;
  DD_SIGNING_SECRET?: string;
};

export function hasDoorDashCreds(env: DoorDashEnv): boolean {
  return Boolean(env.DD_DEVELOPER_ID && env.DD_KEY_ID && env.DD_SIGNING_SECRET);
}

/** A delivery as DoorDash returns it (the fields we actually use). */
export type DoorDashDelivery = {
  external_delivery_id: string;
  delivery_status: string;
  fee: number;
  currency: string;
  tracking_url: string;
  support_reference?: string;
  pickup_time_estimated?: string;
  dropoff_time_estimated?: string;
};

/** Minimal shape to request a delivery or quote. order_value is in cents. */
export type DeliveryRequest = {
  externalDeliveryId: string;
  pickupAddress: string;
  pickupBusinessName: string;
  pickupPhoneNumber: string;
  pickupInstructions?: string;
  dropoffAddress: string;
  dropoffPhoneNumber: string;
  dropoffContactGivenName?: string;
  dropoffContactFamilyName?: string;
  dropoffInstructions?: string;
  orderValue: number;
};

const b64url = (buf: crypto.BinaryLike | string): string =>
  Buffer.from(buf as any)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

function makeJwt(env: DoorDashEnv): string {
  const {DD_DEVELOPER_ID, DD_KEY_ID, DD_SIGNING_SECRET} = env;
  if (!DD_DEVELOPER_ID || !DD_KEY_ID || !DD_SIGNING_SECRET) {
    throw new Error('DoorDash credentials are not set');
  }
  const now = Math.floor(Date.now() / 1000);
  const header = {alg: 'HS256', 'dd-ver': 'DD-JWT-V1', typ: 'JWT'};
  const payload = {
    aud: 'doordash',
    iss: DD_DEVELOPER_ID,
    kid: DD_KEY_ID,
    exp: now + 300,
    iat: now,
  };
  const enc = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(payload))}`;
  // Signing secret is base64url-encoded — decode to raw bytes before HMAC.
  const key = Buffer.from(DD_SIGNING_SECRET, 'base64');
  const sig = crypto.createHmac('sha256', key).update(enc).digest();
  return `${enc}.${b64url(sig)}`;
}

async function ddFetch<T>(
  env: DoorDashEnv,
  method: 'GET' | 'POST',
  path: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${makeJwt(env)}`,
      'Content-Type': 'application/json',
    },
    ...(body ? {body: JSON.stringify(body)} : {}),
  });
  const text = await res.text();
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  if (!res.ok) {
    throw new Error(`DoorDash ${method} ${path} failed (${res.status}): ${text}`);
  }
  return json as T;
}

function toBody(req: DeliveryRequest): Record<string, unknown> {
  return {
    external_delivery_id: req.externalDeliveryId,
    pickup_address: req.pickupAddress,
    pickup_business_name: req.pickupBusinessName,
    pickup_phone_number: req.pickupPhoneNumber,
    ...(req.pickupInstructions ? {pickup_instructions: req.pickupInstructions} : {}),
    dropoff_address: req.dropoffAddress,
    dropoff_phone_number: req.dropoffPhoneNumber,
    ...(req.dropoffContactGivenName
      ? {dropoff_contact_given_name: req.dropoffContactGivenName}
      : {}),
    ...(req.dropoffContactFamilyName
      ? {dropoff_contact_family_name: req.dropoffContactFamilyName}
      : {}),
    ...(req.dropoffInstructions ? {dropoff_instructions: req.dropoffInstructions} : {}),
    order_value: req.orderValue,
  };
}

/** Price + ETA only — creates nothing, dispatches no Dasher. */
export function getQuote(
  env: DoorDashEnv,
  req: DeliveryRequest,
): Promise<DoorDashDelivery> {
  return ddFetch<DoorDashDelivery>(env, 'POST', '/quotes', toBody(req));
}

/** Create (dispatch) a delivery. In sandbox no real Dasher is sent. */
export function createDelivery(
  env: DoorDashEnv,
  req: DeliveryRequest,
): Promise<DoorDashDelivery> {
  return ddFetch<DoorDashDelivery>(env, 'POST', '/deliveries', toBody(req));
}

/** Read a delivery's current status by its external id. */
export function getDelivery(
  env: DoorDashEnv,
  externalDeliveryId: string,
): Promise<DoorDashDelivery> {
  return ddFetch<DoorDashDelivery>(
    env,
    'GET',
    `/deliveries/${encodeURIComponent(externalDeliveryId)}`,
  );
}
