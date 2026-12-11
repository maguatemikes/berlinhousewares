import type {Route} from './+types/sitemap.$type.$page[.xml]';
import {getSitemap} from '@shopify/hydrogen';

export async function loader({
  request,
  params,
  context: {storefront},
}: Route.LoaderArgs) {
  // Shopify's sitemap API returns only the article handle, but our article URLs
  // are /blogs/{blog}/{article} — so build that sitemap ourselves.
  if (params.type === 'articles') {
    return articlesSitemap(request, storefront);
  }

  // No `locales`: the site is single-language, and listing locales made every
  // entry advertise /EN-US/…, /EN-CA/… and /FR-CA/… alternates that 404.
  const response = await getSitemap({
    storefront,
    request,
    params,
    getLink: ({type, baseUrl, handle}) => `${baseUrl}/${type}/${handle}`,
  });

  response.headers.set('Cache-Control', `max-age=${60 * 60 * 24}`);

  return response;
}

async function articlesSitemap(
  request: Request,
  storefront: Route.LoaderArgs['context']['storefront'],
) {
  const origin = new URL(request.url).origin;
  const {articles} = await storefront.query(SITEMAP_ARTICLES_QUERY);

  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    articles.nodes
      .map(
        (a) =>
          `  <url><loc>${origin}/blogs/${a.blog.handle}/${a.handle}</loc>` +
          `<lastmod>${a.publishedAt}</lastmod></url>`,
      )
      .join('\n') +
    `\n</urlset>`;

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': `max-age=${60 * 60 * 24}`,
    },
  });
}

const SITEMAP_ARTICLES_QUERY = `#graphql
  query SitemapArticleLinks {
    articles(first: 250, sortKey: PUBLISHED_AT, reverse: true) {
      nodes {
        handle
        publishedAt
        blog {
          handle
        }
      }
    }
  }
` as const;
