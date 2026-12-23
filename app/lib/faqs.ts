/**
 * FAQ copy shared by the /faq page and the local landing pages, so the answers
 * stay identical wherever they appear.
 */
export type Faq = {q: string; a: string};

/** Buyer-facing FAQ — the Farmers-Market / local-hub model. */
export const SHOPPER_FAQS: Faq[] = [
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
export const SELLER_FAQS: Faq[] = [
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
