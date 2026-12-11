import {Suspense, useEffect, useRef, useState} from 'react';
import {
  Await,
  Form,
  NavLink,
  Link,
  useAsyncValue,
  useFetcher,
  useNavigate,
  useNavigation,
} from 'react-router';
import {
  type CartViewPayload,
  useAnalytics,
  useOptimisticCart,
} from '@shopify/hydrogen';
import type {HeaderQuery, CartApiQueryFragment} from 'storefrontapi.generated';
import {useAside} from '~/components/Aside';
import {SEARCH_ENDPOINT} from '~/components/SearchFormPredictive';
import {PredictiveResults} from '~/components/PredictiveResults';
import {MicButton, useVoiceSearch} from '~/components/VoiceSearch';
import {
  getEmptyPredictiveSearchResult,
  type PredictiveSearchReturn,
} from '~/lib/search';

type HeaderCustomer = {firstName?: string | null; lastName?: string | null};

interface HeaderProps {
  header: HeaderQuery;
  departments: NavDepartment[];
  cart: Promise<CartApiQueryFragment | null>;
  isLoggedIn: Promise<boolean>;
  customer: Promise<HeaderCustomer | null>;
  publicStoreDomain: string;
}

type Viewport = 'desktop' | 'mobile';

/* -------------------------------------------------------------------------- */
/* Nike-style navigation model                                                 */
/* -------------------------------------------------------------------------- */
type NavItem = {
  title: string;
  to: string;
  accent?: boolean;
  departments?: NavDepartment[];
};

/** A real-time leaf category (links to the Shop page with that filter applied). */
export type NavCategory = {label: string; to: string};
/** An eBay-style department (top-level taxonomy vertical) + its live leaves,
 *  built in the root loader from the Storefront category facet. */
export type NavDepartment = {label: string; to: string; items: NavCategory[]};

// Real-time, product-driven nav: "Shop" auto-lists live categories grouped into
// departments (from the Storefront category facet — no manual collections to
// curate). New products in new categories self-populate the menu.
function buildNav(departments: ReadonlyArray<NavDepartment>): NavItem[] {
  return [
    {
      title: 'Shop',
      to: '/collections/all',
      departments: departments.length ? [...departments] : undefined,
    },
    {title: 'Custom & Handmade', to: '/handmade-crafts'},
    {title: 'Local Services', to: '/local-home-services'},
    {title: 'Meet the Makers', to: '/sellers'},
    {title: 'Become a Seller', to: '/consign', accent: true},
  ];
}

/* -------------------------------------------------------------------------- */
/* Header                                                                      */
/* -------------------------------------------------------------------------- */
export function Header({header, departments, customer, cart}: HeaderProps) {
  const {shop} = header;
  const nav = buildNav(departments ?? []);
  return (
    <div className="sticky top-0 z-50">
      <UtilityBar customer={customer} />

      <header className="relative z-20 border-b border-black/10 bg-paper">
        <div className="ui-container flex items-center justify-between gap-4 py-4">
          {/* Left: mobile toggle + logo */}
          <div className="flex items-center gap-2">
            <HeaderMenuMobileToggle />
            <NavLink
              prefetch="intent"
              to="/"
              end
              aria-label={`${shop.name || 'Berlin Housewares'} home`}
            >
              <Logo />
            </NavLink>
          </div>

          {/* Right: Menu dropdown + search + account + bag */}
          <div className="flex items-center gap-2">
            <PrimaryNavMenu nav={nav} />
            <SearchPill />
            <SearchToggle />
            <AccountToggle customer={customer} />
            <CartToggle cart={cart} />
          </div>
        </div>
      </header>

      <CategoryBar departments={departments ?? []} />

      <AnnouncementBar />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Utility bar                                                                 */
/* -------------------------------------------------------------------------- */
/* -------------------------------------------------------------------------- */
/* Announcement bar — sits under the nav, retracts on scroll down             */
/* -------------------------------------------------------------------------- */
function AnnouncementBar() {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    // Hysteresis: collapse only past 64px, and re-expand only below 8px.
    // A single threshold stutters because collapsing the bar shrinks the
    // sticky header and shifts content right around that point, re-crossing
    // it; the gap (wider than the bar's 32px height) stops the flip-flop.
    // Tracked in a closure var so we compare against the live state without
    // re-subscribing, and only call setState when it actually changes.
    let isCollapsed = window.scrollY > 64;
    setCollapsed(isCollapsed);
    const onScroll = () => {
      const y = window.scrollY;
      if (!isCollapsed && y > 64) {
        isCollapsed = true;
        setCollapsed(true);
      } else if (isCollapsed && y < 8) {
        isCollapsed = false;
        setCollapsed(false);
      }
    };
    window.addEventListener('scroll', onScroll, {passive: true});
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div
      aria-hidden={collapsed}
      className={`overflow-hidden border-b border-black/5 bg-brand-700 text-white transition-[max-height] duration-200 ease-out ${
        collapsed ? 'max-h-0' : 'max-h-9'
      }`}
    >
      <div className="ui-container flex h-8 items-center justify-center gap-2 text-center text-xs font-semibold tracking-wide">
        <span>Free local pickup at the Berlin Farmers Market · 41 Clementon Rd</span>
        <span aria-hidden className="hidden opacity-60 sm:inline">
          •
        </span>
        <span className="hidden sm:inline">
          Local delivery &amp; nationwide shipping available
        </span>
      </div>
    </div>
  );
}

const utilLinkClass = 'text-xs font-medium hover:text-brand-600';

function UtilItem({
  children,
  first,
}: {
  children: React.ReactNode;
  first?: boolean;
}) {
  return (
    <span className="flex items-center">
      {!first && <span className="mx-2 h-3 w-px bg-black/20" />}
      {children}
    </span>
  );
}

function UtilityBar({customer}: {customer: HeaderProps['customer']}) {
  return (
    <div className="hidden bg-[#f5f5f5] text-ink md:block">
      <div className="ui-container flex h-9 items-center justify-between">
        <span className="text-xs font-medium text-muted">
          Buy &amp; sell — new &amp; pre-loved streetwear
        </span>
        <nav className="flex items-center" aria-label="Utility">
          <UtilItem first>
            <NavLink to="/sellers" prefetch="intent" className={utilLinkClass}>
              Find a Seller
            </NavLink>
          </UtilItem>
          <UtilItem>
            <NavLink to="/policies" prefetch="intent" className={utilLinkClass}>
              Help
            </NavLink>
          </UtilItem>
          <Suspense fallback={<UtilSignedOut />}>
            <Await resolve={customer} errorElement={<UtilSignedOut />}>
              {(c) =>
                c ? <UtilSignedIn name={c.firstName ?? null} /> : <UtilSignedOut />
              }
            </Await>
          </Suspense>
        </nav>
      </div>
    </div>
  );
}

/** Signed-out utility links → native Customer Account API login. */
function UtilSignedOut() {
  return (
    <>
      <UtilItem>
        <NavLink to="/consign" prefetch="intent" className={utilLinkClass}>
          Join Consignment
        </NavLink>
      </UtilItem>
      <UtilItem>
        <NavLink to="/account/login" className={utilLinkClass}>
          Sign In
        </NavLink>
      </UtilItem>
    </>
  );
}

/** Signed-in greeting + logout (POST to the native /account/logout route). */
function UtilSignedIn({name}: {name: string | null}) {
  return (
    <>
      <UtilItem>
        <NavLink
          to="/account"
          prefetch="intent"
          className={`${utilLinkClass} font-semibold text-brand-700`}
        >
          {name ? `Hi, ${name}` : 'My Account'}
        </NavLink>
      </UtilItem>
      <UtilItem>
        <Form method="post" action="/account/logout">
          <button type="submit" className={utilLinkClass}>
            Sign Out
          </button>
        </Form>
      </UtilItem>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Category bar (eBay-style second row of top-level departments)                */
/* -------------------------------------------------------------------------- */
function CategoryBar({departments}: {departments: NavDepartment[]}) {
  if (!departments.length) return null;
  return (
    <div className="relative z-10 border-b border-black/10 bg-paper">
      <div className="ui-container flex items-center gap-1 overflow-x-auto py-2 no-scrollbar lg:overflow-visible">
        <Link
          to="/collections/all"
          prefetch="intent"
          className="shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-semibold text-ink transition-colors hover:bg-mint"
        >
          All
        </Link>
        {departments.map((d) => {
          // Dynamic layout: at most 5 per column; the row count follows the
          // actual items so the panel's height AND width hug the content. Capped
          // so the widest department (4 columns) still fits the panel's max-width.
          const shown = d.items.slice(0, 20);
          const rows = Math.max(1, Math.min(5, shown.length));
          return (
          <div
            key={d.label}
            className="group/cat static shrink-0 lg:relative"
          >
            <Link
              to={d.to}
              prefetch="intent"
              className="flex items-center gap-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium text-muted transition-colors hover:bg-mint hover:text-ink group-hover/cat:bg-mint group-hover/cat:text-ink"
            >
              {d.label}
              {d.items.length > 0 && (
                <svg
                  viewBox="0 0 24 24"
                  className="hidden h-3.5 w-3.5 lg:block"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              )}
            </Link>

            {/* Hover dropdown of the department's live sub-categories (desktop).
                Capped at 15 (3 columns of 5) so it stays compact; "View all"
                carries the rest. */}
            {d.items.length > 0 && (
              <div className="invisible absolute left-0 top-full z-20 hidden pt-2 opacity-0 transition-[opacity,visibility] duration-150 group-hover/cat:visible group-hover/cat:opacity-100 lg:block">
                <div className="w-max max-w-[min(92vw,56rem)] rounded-2xl border border-black/10 bg-paper p-5 shadow-xl">
                  <ul
                    className="grid grid-flow-col gap-x-12 gap-y-2.5"
                    style={{gridTemplateRows: `repeat(${rows}, auto)`}}
                  >
                    {shown.map((c) => (
                      <li key={c.label}>
                        <Link
                          to={c.to}
                          prefetch="intent"
                          className="block whitespace-nowrap text-sm font-normal text-ink transition-colors hover:text-brand-700"
                        >
                          {c.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Top nav item + mega menu                                                    */
/* -------------------------------------------------------------------------- */
function NavTop({item}: {item: NavItem}) {
  return (
    <div className="group flex items-stretch">
      <NavLink
        to={item.to}
        end
        prefetch="intent"
        className={({isActive}) =>
          `relative flex items-center whitespace-nowrap px-1 text-[15px] font-medium transition-colors ${
            item.accent ? 'text-brand-600' : 'text-ink'
          } after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:origin-center after:scale-x-0 after:bg-brand-500 after:transition-transform group-hover:after:scale-x-100 ${
            isActive ? 'after:scale-x-100' : ''
          }`
        }
      >
        {item.title}
      </NavLink>

      {item.departments && item.departments.length > 0 && (
        <div className="invisible absolute inset-x-0 top-full opacity-0 transition-[opacity,visibility] duration-150 group-hover:visible group-hover:opacity-100">
          <div className="border-t border-black/10 bg-paper shadow-xl">
            <div className="ui-container py-10">
              <div className="mb-6 flex items-baseline justify-between">
                <p className="eyebrow text-brand-700">Shop by category</p>
                <Link
                  to={item.to}
                  prefetch="intent"
                  className="text-sm font-semibold text-ink transition-colors hover:text-brand-700"
                >
                  View everything →
                </Link>
              </div>
              {/* eBay-style departments → live sub-categories */}
              <div className="grid grid-cols-2 gap-x-8 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
                {item.departments.map((dept) => (
                  <div key={dept.label}>
                    <Link
                      to={dept.to}
                      prefetch="intent"
                      className="block text-[15px] font-bold text-ink transition-colors hover:text-brand-700"
                    >
                      {dept.label}
                    </Link>
                    <ul className="mt-3 space-y-2">
                      {dept.items.slice(0, 6).map((c) => (
                        <li key={c.label}>
                          <Link
                            to={c.to}
                            prefetch="intent"
                            className="text-sm text-muted transition-colors hover:text-ink"
                          >
                            {c.label}
                          </Link>
                        </li>
                      ))}
                      {dept.items.length > 6 && (
                        <li>
                          <Link
                            to={dept.to}
                            prefetch="intent"
                            className="text-sm font-semibold text-brand-700 hover:underline"
                          >
                            See all {dept.items.length}
                          </Link>
                        </li>
                      )}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Mobile menu (used by PageLayout MobileMenuAside)                            */
/* -------------------------------------------------------------------------- */
export function HeaderMenu({
  viewport,
  departments,
}: {
  menu?: HeaderProps['header']['menu'];
  primaryDomainUrl?: string;
  viewport: Viewport;
  publicStoreDomain?: string;
  departments?: ReadonlyArray<NavDepartment>;
}) {
  const {close} = useAside();
  if (viewport !== 'mobile') return null;
  const nav = buildNav(departments ?? []);

  return (
    <nav className="flex flex-col gap-1 p-2" role="navigation">
      <NavLink
        to="/"
        end
        onClick={close}
        prefetch="intent"
        className={mobileLinkClass}
      >
        Home
      </NavLink>
      {nav.map((item) => (
        <div key={item.title}>
          <NavLink
            to={item.to}
            onClick={close}
            prefetch="intent"
            className={`${mobileLinkClass} ${
              item.accent ? '!text-brand-600' : ''
            }`}
          >
            {item.title}
          </NavLink>
          {item.departments && item.departments.length > 0 && (
            <div className="ml-3 flex flex-col border-l border-black/10 pl-2">
              {item.departments.map((dept) => (
                <details key={dept.label} className="group/d">
                  <summary className="flex cursor-pointer list-none items-center justify-between rounded-lg px-3 py-2 text-base font-semibold text-ink hover:bg-mint">
                    {dept.label}
                    <svg
                      viewBox="0 0 24 24"
                      className="h-4 w-4 shrink-0 text-muted transition-transform group-open/d:rotate-180"
                      aria-hidden="true"
                    >
                      <path
                        d="m6 9 6 6 6-6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </summary>
                  <div className="ml-2 flex flex-col border-l border-black/10 pl-2">
                    {dept.items.map((c) => (
                      <NavLink
                        key={c.label}
                        to={c.to}
                        onClick={close}
                        prefetch="intent"
                        className="block rounded-lg px-3 py-2 text-sm font-medium text-muted hover:bg-mint hover:text-ink"
                      >
                        {c.label}
                      </NavLink>
                    ))}
                  </div>
                </details>
              ))}
            </div>
          )}
        </div>
      ))}
    </nav>
  );
}

const mobileLinkClass =
  'block rounded-lg px-3 py-3 text-lg font-semibold text-ink hover:bg-mint';

/* -------------------------------------------------------------------------- */
/* Right-side controls                                                         */
/* -------------------------------------------------------------------------- */
/**
 * Primary nav collapsed into a single dropdown, sitting beside the search bar.
 * Lists the main site sections (Shop, Custom & Handmade, Local Services, Meet
 * the Makers, Become a Seller); the accent item (Become a Seller) stays green.
 */
function PrimaryNavMenu({nav}: {nav: NavItem[]}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onPointer(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <div ref={ref} className="relative hidden shrink-0 lg:block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex h-10 items-center gap-1.5 rounded-2xl border-[0.5px] border-black/20 px-4 text-[15px] font-medium text-ink transition-colors hover:bg-mint"
      >
        Browse
        <svg
          viewBox="0 0 24 24"
          className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute left-0 top-full z-50 mt-2 w-56 rounded-2xl border border-black/10 bg-paper p-2 shadow-xl"
        >
          {nav.map((item) => (
            <Link
              key={item.title}
              to={item.to}
              prefetch="intent"
              onClick={() => setOpen(false)}
              className={`block rounded-xl px-3 py-2 text-sm transition-colors hover:bg-mint ${
                item.accent ? 'font-semibold text-brand-700' : 'text-ink'
              }`}
            >
              {item.title}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Desktop header search — native Hydrogen predictive search (Storefront
 * `predictiveSearch`) with a branded flyout: suggested queries + live products
 * and collections with thumbnails. `autoComplete="off"` suppresses the browser's
 * own search-history dropdown so only our results show. Enter and the submit
 * button both go to the full `/search` results page.
 */
function SearchPill() {
  const fetcher = useFetcher<PredictiveSearchReturn>({key: 'predictive-header'});
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [term, setTerm] = useState('');
  const [open, setOpen] = useState(false);

  const items =
    fetcher.data?.result?.items ?? getEmptyPredictiveSearchResult().items;
  const total = fetcher.data?.result?.total ?? 0;
  const loading = fetcher.state !== 'idle';
  const hasTerm = term.trim().length > 0;

  const voice = useVoiceSearch({
    onResult: (text) => {
      setTerm(text);
      setOpen(true);
      runPredictive(text);
      inputRef.current?.focus();
    },
    onInterim: (text) => {
      setTerm(text);
      setOpen(true);
    },
  });

  function runPredictive(value: string) {
    void fetcher.submit(
      {q: value, limit: 6, predictive: true},
      {method: 'GET', action: SEARCH_ENDPOINT},
    );
  }

  function onChange(event: React.ChangeEvent<HTMLInputElement>) {
    const value = event.target.value;
    setTerm(value);
    if (value.trim()) {
      setOpen(true);
      runPredictive(value);
    } else {
      setOpen(false);
    }
  }

  function goToSearch(value?: string) {
    const q = (value ?? inputRef.current?.value ?? '').trim();
    if (!q) return;
    setOpen(false);
    inputRef.current?.blur();
    void navigate(`${SEARCH_ENDPOINT}?q=${encodeURIComponent(q)}`);
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    goToSearch();
  }

  // Close on outside click and Escape.
  useEffect(() => {
    function onPointer(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        inputRef.current?.blur();
      }
    }
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const showFlyout = open && hasTerm;

  return (
    <div
      ref={containerRef}
      className="relative hidden w-80 lg:block xl:w-[26rem]"
    >
      <form
        role="search"
        onSubmit={onSubmit}
        className="flex h-10 w-full items-center gap-2 rounded-2xl border-[0.5px] border-black/20 pl-4 pr-1 focus-within:border-brand-500 focus-within:ring-1 focus-within:ring-brand-400/60"
      >
        <input
          ref={inputRef}
          type="search"
          name="q"
          value={term}
          onChange={onChange}
          onFocus={() => hasTerm && setOpen(true)}
          placeholder="What can we help you find?"
          aria-label="Search"
          autoComplete="off"
          spellCheck={false}
          className="min-w-0 flex-1 !m-0 !border-0 !bg-transparent !p-0 !text-sm !leading-none text-ink placeholder:text-muted focus:!outline-none"
        />
        {voice.supported && (
          <MicButton
            listening={voice.listening}
            onToggle={voice.toggle}
            className="h-8 w-8"
          />
        )}
        <button
          type="submit"
          aria-label="Search"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-xl text-muted transition-colors hover:bg-mint hover:text-ink"
        >
          <SearchIcon className="h-4 w-4" />
        </button>
      </form>

      {showFlyout && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-black/10 bg-paper shadow-xl">
          <div className="max-h-[70vh] overflow-y-auto no-scrollbar">
            <PredictiveResults
              items={items}
              total={total}
              term={term}
              loading={loading}
              onClose={() => setOpen(false)}
              onSelectQuery={(t) => goToSearch(t)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function SearchToggle() {
  const {open} = useAside();
  return (
    <button
      className="grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-mint lg:hidden"
      onClick={() => open('search')}
      aria-label="Search"
    >
      <SearchIcon className="h-5 w-5" />
    </button>
  );
}

function HeaderMenuMobileToggle() {
  const {open} = useAside();
  return (
    <button
      className="grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-mint lg:hidden"
      onClick={() => open('mobile')}
      aria-label="Open menu"
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
        <path
          d="M3 6h18M3 12h18M3 18h18"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}

/** Account affordance in the main bar (visible on mobile, where the utility
 *  bar is hidden). Links to /account; shows a brand dot when signed in. */
function AccountToggle({customer}: {customer: HeaderProps['customer']}) {
  return (
    <Suspense fallback={<AccountLink loggedIn={false} />}>
      <Await resolve={customer} errorElement={<AccountLink loggedIn={false} />}>
        {(c) => <AccountLink loggedIn={Boolean(c)} />}
      </Await>
    </Suspense>
  );
}

function AccountLink({loggedIn}: {loggedIn: boolean}) {
  // The account data is uncacheable (personal), so navigating in always waits on
  // a fresh Customer Account API fetch. Show a spinner on the icon the instant
  // it's clicked so it doesn't feel like "nothing happened".
  const navigation = useNavigation();
  const pending =
    navigation.state !== 'idle' &&
    (navigation.location?.pathname?.startsWith('/account') ?? false);

  return (
    <NavLink
      to="/account"
      prefetch="intent"
      aria-label={loggedIn ? 'Your account' : 'Sign in'}
      aria-busy={pending}
      className="relative grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-mint"
    >
      {pending ? (
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5 animate-spin text-brand-700"
          aria-hidden="true"
        >
          <path
            d="M12 3a9 9 0 1 0 9 9"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      ) : (
        <PersonIcon />
      )}
      {loggedIn && !pending && (
        <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-brand-500 ring-2 ring-paper" />
      )}
    </NavLink>
  );
}

function CartBadge({count}: {count: number}) {
  const {open} = useAside();
  const {publish, shop, cart, prevCart} = useAnalytics();

  return (
    <a
      href="/cart"
      aria-label={`Bag, ${count} items`}
      className="relative grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-mint"
      onClick={(e) => {
        e.preventDefault();
        open('cart');
        publish('cart_viewed', {
          cart,
          prevCart,
          shop,
          url: window.location.href || '',
        } as CartViewPayload);
      }}
    >
      <BagIcon />
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-coral px-1 text-[11px] font-bold text-white">
          {count}
        </span>
      )}
    </a>
  );
}

function CartToggle({cart}: Pick<HeaderProps, 'cart'>) {
  return (
    <Suspense fallback={<CartBadge count={0} />}>
      <Await resolve={cart}>
        <CartBanner />
      </Await>
    </Suspense>
  );
}

function CartBanner() {
  const originalCart = useAsyncValue() as CartApiQueryFragment | null;
  const cart = useOptimisticCart(originalCart);
  return <CartBadge count={cart?.totalQuantity ?? 0} />;
}

/* -------------------------------------------------------------------------- */
/* Icons                                                                       */
/* -------------------------------------------------------------------------- */
function Logo() {
  return (
    <svg
      viewBox="0 0 384 82"
      className="h-8 w-auto md:h-9"
      role="img"
      aria-label="Berlin Housewares home"
    >
      {/* House roof spanning the "house" letters (x 123→251, aligned to Inter) */}
      <path
        d="M123 23 L187 5 L251 23"
        fill="none"
        stroke="#37ad57"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        id="bh-logo-text"
        x="6"
        y="70"
        fontFamily="Inter, system-ui, -apple-system, 'Segoe UI', sans-serif"
        fontWeight="800"
        fontSize="46"
        letterSpacing="-2.5"
      >
        <tspan fill="#101410">berlin</tspan><tspan fill="#37ad57">housewares</tspan>
      </text>
    </svg>
  );
}

function SearchIcon({className}: {className?: string}) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle
        cx="11"
        cy="11"
        r="7"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="m20 20-3.5-3.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PersonIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-4 3.6-6 8-6s8 2 8 6" />
    </svg>
  );
}

function BagIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="9" cy="20" r="1.4" />
      <circle cx="17.5" cy="20" r="1.4" />
      <path d="M3 4h2l2.2 11.3a1.5 1.5 0 0 0 1.5 1.2h8a1.5 1.5 0 0 0 1.5-1.2L20 7.5H6" />
    </svg>
  );
}
