import {redirect} from 'react-router';
import type {Route} from './+types/pages.sell-locally-berlin-nj';

/**
 * Local-SEO vanity URL for the seller landing page. Our `/consign` route already
 * IS the dedicated seller landing page, so this permanently redirects there
 * rather than duplicating the content (duplicate pages would compete in search —
 * see the South Jersey SEO blueprint). The shareable /pages/sell-locally-berlin-nj
 * link keeps working for flyers, booth signage, and inbound links.
 *
 * This explicit route takes precedence over the generic Shopify `pages.$handle`
 * CMS route.
 */
export async function loader(_args: Route.LoaderArgs) {
  return redirect('/consign', 301);
}

export default function SellLocallyBerlinNj() {
  return null;
}
