import type {Faq} from '~/lib/faqs';

/** Accordion list of questions — the same markup wherever FAQs are shown. */
export function FaqList({
  faqs,
  className = '',
}: {
  faqs: Faq[];
  /** Extra classes, e.g. to drop the top margin in a two-column layout. */
  className?: string;
}) {
  return (
    <div
      className={`mt-8 divide-y divide-black/10 border-y border-black/10 ${className}`}
    >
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
  );
}
