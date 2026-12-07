import {useEffect, useRef, useSyncExternalStore} from 'react';
import {useFetcher} from 'react-router';
import {CartForm} from '@shopify/hydrogen';

/**
 * Pickup / Ship choice shared by the cart drawer and the product page.
 *
 * The tiles used to be two separate `CartForm`s. Every tap saved to Shopify and
 * then re-ran every loader on the page, and two quick taps raced each other so
 * the slower (older) save could win. This module replaces that with:
 *
 *  - a tiny external store, so the tapped tile highlights at once (no router
 *    transition, no waiting on Shopify) and both sets of tiles stay in step;
 *  - ONE save at a time — a short pause after the last tap, then only the final
 *    choice is sent; a tap made during a save is sent when that save returns;
 *  - no revalidation — the choice changes nothing any loader renders.
 *
 * The save still goes through the standard `/cart` action (`CartForm` input
 * format), so the checkout preference is persisted exactly as before.
 *
 * All writes happen in event handlers / effects, i.e. client-only, so the
 * module-level state is never written during SSR (no cross-request leak).
 */

export type DeliveryMethod = 'PICK_UP' | 'SHIPPING';

export const DELIVERY_METHOD_ACTION = 'CustomSetDeliveryMethod';
export const DELIVERY_METHOD_ATTRIBUTE = 'delivery_method';

const FETCHER_KEY = 'delivery-method';
/** Pause after the last tap before saving, so a quick switch sends one save. */
const SEND_DELAY_MS = 300;

/** `choice` = what the shopper last tapped; `confirmed` = what Shopify saved. */
type Snapshot = {
  choice: DeliveryMethod | null;
  confirmed: DeliveryMethod | null;
};

const EMPTY: Snapshot = {choice: null, confirmed: null};
let snapshot: Snapshot = EMPTY;
const listeners = new Set<() => void>();

let timer: ReturnType<typeof setTimeout> | undefined;
/** The method of the save currently in flight, if any. */
let sending: DeliveryMethod | null = null;
/** Provided by the mounted <DeliveryMethodSync />. */
let submit: ((method: DeliveryMethod) => void) | null = null;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function update(next: Partial<Snapshot>) {
  snapshot = {...snapshot, ...next};
  for (const l of listeners) l();
}

/** Send the current choice, unless a save is running or it's already saved. */
function flush() {
  clearTimeout(timer);
  timer = undefined;
  if (sending || !submit) return;
  const wanted = snapshot.choice;
  if (!wanted || wanted === snapshot.confirmed) return;
  sending = wanted;
  submit(wanted);
}

/** Called when the in-flight save returns with what Shopify actually stored. */
function settle(saved: string | null | undefined) {
  const sent = sending;
  if (!sent) return;
  sending = null;

  if (saved === sent) {
    update({confirmed: sent});
  } else if (snapshot.choice === sent) {
    // The save failed and the shopper hasn't tapped anything else: fall back to
    // the last choice that really was saved (null → the cart's own value).
    update({choice: snapshot.confirmed});
    return;
  }
  // A different tile was tapped while this save was running — send it now.
  flush();
}

/** Tile click handler: highlight immediately, save shortly after. */
export function pickDeliveryMethod(method: DeliveryMethod) {
  update({choice: method});
  clearTimeout(timer);
  timer = setTimeout(flush, SEND_DELAY_MS);
}

/**
 * The method to highlight. `savedInCart` is the `delivery_method` attribute from
 * the loaded cart; a tap made on this page visit wins over it.
 */
export function useDeliveryMethod(savedInCart: string | null | undefined) {
  const {choice} = useSyncExternalStore(subscribe, getSnapshot, getEmpty);
  return choice ?? savedInCart ?? null;
}

function getSnapshot() {
  return snapshot;
}
function getEmpty() {
  return EMPTY;
}

/**
 * Mount once in the layout. Owns the single fetcher that saves the choice, so
 * saves are strictly one-at-a-time no matter how many tile sets are on screen.
 */
export function DeliveryMethodSync() {
  const fetcher = useFetcher<{deliveryMethod?: string | null}>({
    key: FETCHER_KEY,
  });
  const submitRef = useRef(fetcher.submit);
  submitRef.current = fetcher.submit;

  useEffect(() => {
    submit = (method) => {
      void submitRef.current(
        {
          [CartForm.INPUT_NAME]: JSON.stringify({
            action: DELIVERY_METHOD_ACTION,
            inputs: {method},
          }),
        },
        {
          method: 'POST',
          action: '/cart',
          // Nothing any loader renders depends on this choice — don't re-run
          // them. (root.tsx opts out explicitly for the same submission.)
          defaultShouldRevalidate: false,
        },
      );
    };
    return () => {
      submit = null;
      sending = null;
    };
  }, []);

  // A save is finished when the fetcher goes busy → idle.
  const busy = fetcher.state !== 'idle';
  const wasBusy = useRef(false);
  const saved = fetcher.data?.deliveryMethod;
  useEffect(() => {
    if (busy) {
      wasBusy.current = true;
      return;
    }
    if (!wasBusy.current) return;
    wasBusy.current = false;
    settle(saved);
  }, [busy, saved]);

  return null;
}

/** True when a form submission is the Pickup / Ship save (for shouldRevalidate). */
export function isDeliveryMethodSubmission(formData?: FormData | null) {
  const input = formData?.get(CartForm.INPUT_NAME);
  return (
    typeof input === 'string' && input.includes(`"${DELIVERY_METHOD_ACTION}"`)
  );
}
