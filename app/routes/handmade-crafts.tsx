import type {Route} from './+types/handmade-crafts';
import {useLoaderData} from 'react-router';
import {siteOrigin} from '~/lib/seo';
import {loadCategoryProducts} from '~/lib/local-categories.server';
import {CategoryLanding} from '~/components/CategoryLanding';

export const meta: Route.MetaFunction = ({matches}) => {
  const title = 'Handmade Crafts & Artisan Goods | Berlin Housewares';
  const description =
    'Looking for handmade gifts, custom woodwork, or artisan decor in South Jersey? Browse one-of-a-kind pieces made by local creators at the Berlin Farmers Market and within 1 mile of 41 Clementon Rd, Berlin, NJ.';
  const url = `${siteOrigin(matches)}/handmade-crafts`;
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
  // 5 guide finds + 8 for the grid below them.
  return await loadCategoryProducts(
    context.storefront,
    'handmade OR artisan',
    13,
    {fill: true},
  );
}

export default function HandmadeCrafts() {
  const {products, fallback} = useLoaderData<typeof loader>();
  return (
    <CategoryLanding
      eyebrow="Handmade & Crafts · Berlin, NJ"
      title={
        <>
          Handmade crafts &amp;{' '}
          <span className="text-brand-700">artisan goods.</span>
        </>
      }
      intro="Looking for handmade gifts, custom woodwork, or artisan decor in South Jersey? Browse one-of-a-kind pieces made by local creators right here in Berlin, NJ — pick up directly from the maker at the Berlin Farmers Market, or have it shipped."
      image={{
        src: '/offerings/handmade-crafts.webp',
        alt: 'A potter shaping a clay cup on a wheel',
      }}
      products={products}
      fallback={fallback}
      fallbackNote="Showing recent arrivals while local makers add their handmade listings."
      guide={{
        eyebrow: 'The local guide',
        title: '5 Hidden-Gem Makers & Houseware Finds',
        subtitle:
          'at the Berlin Farmers Market you can order online for same-day pickup',
      }}
      secondary={[
        {label: 'Custom & Made-to-Order', to: '/custom-made-to-order'},
        {label: 'Meet the Makers', to: '/sellers'},
      ]}
    />
  );
}
