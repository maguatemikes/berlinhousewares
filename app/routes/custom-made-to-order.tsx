import type {Route} from './+types/custom-made-to-order';
import {useLoaderData} from 'react-router';
import {siteOrigin} from '~/lib/seo';
import {loadCategoryProducts} from '~/lib/local-categories.server';
import {CategoryLanding} from '~/components/CategoryLanding';

export const meta: Route.MetaFunction = ({matches}) => {
  const title = 'Custom & Made-to-Order Products | Berlin Housewares';
  const description =
    'Work directly with local Berlin, NJ makers for personalized gifts, custom sizes, and bespoke builds — without big-box markups. Order online and pick up at the Berlin Farmers Market or have it shipped.';
  const url = `${siteOrigin(matches)}/custom-made-to-order`;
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
    'custom OR personalized OR made-to-order',
  );
}

export default function CustomMadeToOrder() {
  const {products, fallback} = useLoaderData<typeof loader>();
  return (
    <CategoryLanding
      eyebrow="Custom & Made-to-Order · Berlin, NJ"
      title={
        <>
          Custom &amp;{' '}
          <span className="text-brand-700">made-to-order.</span>
        </>
      }
      intro="Work directly with local makers for personalized gifts, custom sizes, and bespoke builds — without big-box markups. Message the seller before ordering to discuss your project, then pick up at the Berlin Farmers Market or have it shipped."
      image={{
        src: '/offerings/custom-made-to-order.webp',
        alt: 'A woodworker sawing a piece of timber by hand',
      }}
      products={products}
      fallback={fallback}
      fallbackNote="Showing recent arrivals while local makers add their custom work."
      secondary={[
        {label: 'Handmade & Crafts', to: '/handmade-crafts'},
        {label: 'Meet the Makers', to: '/sellers'},
      ]}
    />
  );
}
