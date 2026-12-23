import type {Route} from './+types/faq';
import {Link} from 'react-router';
import {siteOrigin} from '~/lib/seo';
import {SHOPPER_FAQS, SELLER_FAQS, type Faq} from '~/lib/faqs';
import {FaqList} from '~/components/FaqList';

export const meta: Route.MetaFunction = ({matches}) => {
  const title = 'FAQ — How Berlin Housewares Works';
  const description =
    'How Berlin Housewares works: local pickup directly from the seller, local delivery, nationwide shipping, custom orders, and how to sell as a Berlin Farmers Market vendor or nearby shop within 1 mile of 41 Clementon Rd.';
  const origin = siteOrigin(matches);
  const url = `${origin}/faq`;
  const all = [...SHOPPER_FAQS, ...SELLER_FAQS];
  return [
    {title},
    {name: 'description', content: description},
    {tagName: 'link', rel: 'canonical', href: url},
    {property: 'og:type', content: 'website'},
    {property: 'og:title', content: title},
    {property: 'og:description', content: description},
    {property: 'og:url', content: url},
    {name: 'twitter:card', content: 'summary'},
    {
      'script:ld+json': {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: all.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: {'@type': 'Answer', text: f.a},
        })),
      },
    },
  ];
};

export default function Faq() {
  return (
    <div className="bg-paper">
      {/* Header */}
      <section className="bg-mint">
        <div className="ui-container py-16 md:py-24">
          <span className="eyebrow text-brand-700">Help center</span>
          <h1 className="mt-3 text-4xl font-extrabold uppercase leading-[0.95] tracking-tight text-ink md:text-6xl">
            Frequently asked questions
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
            Everything about shopping, pickup, delivery, and selling at the
            Berlin Farmers Market and within 1 mile of 41 Clementon Rd.
          </p>
        </div>
      </section>

      <FaqGroup
        eyebrow="For shoppers"
        title="Buying & pickup"
        faqs={SHOPPER_FAQS}
        className="bg-paper"
      />
      <FaqGroup
        eyebrow="For local sellers"
        title="Selling & drop-off"
        faqs={SELLER_FAQS}
        className="bg-mint"
      />

      {/* CTA */}
      <section className="bg-paper">
        <div className="ui-container pb-16 md:pb-24">
          <div className="flex flex-col items-start gap-5 rounded-3xl bg-brand-700 p-8 md:flex-row md:items-center md:justify-between md:p-12">
            <div className="max-w-xl">
              <h2 className="text-2xl font-extrabold uppercase tracking-tight text-white md:text-3xl">
                Still have questions?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/85 md:text-base">
                Become a local seller, or come find us at the Berlin Farmers
                Market — 41 Clementon Rd, Berlin, NJ.
              </p>
            </div>
            <Link
              to="/consign"
              className="btn shrink-0 bg-white text-ink hover:bg-mint"
            >
              Become a Local Seller
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function FaqGroup({
  eyebrow,
  title,
  faqs,
  className,
}: {
  eyebrow: string;
  title: string;
  faqs: Faq[];
  className: string;
}) {
  return (
    <section className={className}>
      <div className="ui-container py-16 md:py-24">
        <span className="eyebrow text-brand-700">{eyebrow}</span>
        <h2 className="mt-2 text-3xl font-extrabold uppercase tracking-tight text-ink md:text-4xl">
          {title}
        </h2>
        <FaqList faqs={faqs} />
      </div>
    </section>
  );
}
