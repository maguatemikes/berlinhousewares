import type {Route} from './+types/faq';
import {Link} from 'react-router';
import {siteOrigin} from '~/lib/seo';

type Faq = {q: string; a: string};

/** Buyer-facing FAQ — the Farmers-Market / local-hub model. */
const SHOPPER_FAQS: Faq[] = [
  {
    q: 'How does local pickup work?',
    a: 'When you choose Local Pickup at checkout, you’ll get the exact booth number inside the Berlin Farmers Market (41 Clementon Rd) or the local storefront address — all within 1 mile of the market — where the seller holds your item. Come out, meet the maker, grab your order, and enjoy the food and entertainment at the market.',
  },
  {
    q: 'What if I can’t make it to Berlin in person?',
    a: 'No problem — choose Local Delivery or Shipping at checkout. The seller brings your purchased item to our Berlin Housewares hub at 41 Clementon Rd, where our team packs it and sends it straight to your door.',
  },
  {
    q: 'Can I request a custom item or book a local service?',
    a: 'Yes. Many local makers accept custom orders — personalized engravings, custom sizes, specific finishes — and offer local home services. Check the listing details or message the seller through the site before placing your order.',
  },
];

/** Seller-facing FAQ — eligibility, keeping your own stock, drop-off, pickup. */
const SELLER_FAQS: Faq[] = [
  {
    q: 'Who is eligible to sell on Berlin Housewares?',
    a: 'We partner with Berlin Farmers Market vendors and independent businesses, crafters, and service providers located within a 1-mile radius of 41 Clementon Rd, Berlin, NJ.',
  },
  {
    q: 'Do I have to hand over my inventory upfront?',
    a: 'No. You keep 100% of your inventory at your own booth, shop, or workspace. You only bring an item to Berlin Housewares after it sells online and needs shipping or local delivery.',
  },
  {
    q: 'How fast do I need to drop off an item for shipping?',
    a: 'When an order comes in for shipping or local delivery, bring the item to our Berlin Housewares storefront at the market within the agreed window — typically 24–48 hours or during market operating days — and we handle the rest.',
  },
  {
    q: 'What happens when a buyer chooses Local Pickup?',
    a: 'We notify you of the sale and send the buyer straight to your booth or local shop during your open hours — a chance to meet your customer, build a lasting relationship, and show off your other products or services.',
  },
];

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
        <div className="mt-8 divide-y divide-black/10 border-y border-black/10">
          {faqs.map((f) => (
            <details key={f.q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-bold text-ink [&::-webkit-details-marker]:hidden">
                {f.q}
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5 shrink-0 text-brand-700 transition-transform duration-200 group-open:rotate-45"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </summary>
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
                {f.a}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
