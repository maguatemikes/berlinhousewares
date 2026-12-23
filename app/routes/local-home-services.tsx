import type {Route} from './+types/local-home-services';
import {useLoaderData} from 'react-router';
import {siteOrigin} from '~/lib/seo';
import {loadCategoryProducts} from '~/lib/local-categories.server';
import {CategoryLanding} from '~/components/CategoryLanding';

export const meta: Route.MetaFunction = ({matches}) => {
  const title = 'Local Home Services & Installations | Berlin Housewares';
  const description =
    'Hire vetted local professionals in Berlin, Voorhees, Clementon, and Atco NJ for custom installations, furniture assembly, repairs, and home projects — booked through Berlin Housewares at the Berlin Farmers Market.';
  const url = `${siteOrigin(matches)}/local-home-services`;
  return [
    {title},
    {name: 'description', content: description},
    {tagName: 'link', rel: 'canonical', href: url},
    {property: 'og:type', content: 'website'},
    {property: 'og:title', content: title},
    {property: 'og:description', content: description},
    {property: 'og:url', content: url},
    {name: 'twitter:card', content: 'summary'},
  ];
};

export async function loader({context}: Route.LoaderArgs) {
  return await loadCategoryProducts(
    context.storefront,
    'service OR installation OR repair',
  );
}

export default function LocalHomeServices() {
  const {products, fallback} = useLoaderData<typeof loader>();
  return (
    <CategoryLanding
      eyebrow="Local Home Services · South Jersey"
      title={
        <>
          Local home{' '}
          <span className="text-brand-700">services.</span>
        </>
      }
      intro="Hire vetted local professionals in Berlin, Voorhees, Clementon, and Atco for custom installations, furniture assembly, repairs, and home projects. Book directly with trusted neighbors — no big-box middleman."
      image={{
        src: '/offerings/local-home-services.webp',
        alt: 'A tradesperson drilling a fitting into the wall of a house',
      }}
      products={products}
      fallback={fallback}
      fallbackNote="Showing recent listings while local service pros come online."
      // Services have no price to add to a cart, so the main action is a call.
      // Same number as the store page (pages.berlin-nj) — keep them in sync.
      primaryAction={{
        label: 'Call for a local quote · (856) 767-3070',
        href: 'tel:+18567673070',
      }}
      secondary={[
        {label: 'Custom & Made-to-Order', to: '/custom-made-to-order'},
        {label: 'Meet the Makers', to: '/sellers'},
      ]}
    />
  );
}
