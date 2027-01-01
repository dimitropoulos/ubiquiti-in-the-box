import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { flushSync } from 'react-dom';
import { countPages, DEFAULT_PAPER, PAPER_SIZES, type Paper } from '../../scripts/pdf-shared';
import { HeaderMenu } from './HeaderMenu';
import { Help, HelpDialog } from './HelpDialog';
import { BackIcon, CloseIcon, DownloadIcon, GitHubIcon, HelpIcon, MoonIcon, SearchIcon, SettingsIcon, SunIcon } from './icons';
import { downloadBytes, generatePdf } from './pdf';
import { PhotoViewer } from './PhotoViewer';
import { ProductRow } from './ProductRow';
import { buildIndex, queryTerms, search } from './search';
import { SettingsDialog } from './SettingsDialog';
import type { Product } from './types';

const FULL_PDF_URL = 'https://raw.githubusercontent.com/dimitropoulos/ubiquiti-in-the-box/refs/heads/main/in-the-box.pdf';
const AUTHOR_URL = 'https://github.com/dimitropoulos';
const REPO_URL = `${AUTHOR_URL}/ubiquiti-in-the-box`;
const SELECTION_KEY = 'selection';

// With a finger there are no arrow keys, and Enter is the keyboard's search button.
const isTouch = () => window.matchMedia('(pointer: coarse)').matches;

// A search starts on its best result. Without one, nothing is highlighted, so
// that a stray Enter doesn't select anything.
const startPosition = (query: string) => (queryTerms(query).length > 0 && !isTouch() ? 0 : -1);

const plural = (count: number, noun: string) => `${count.toLocaleString('en-US')} ${noun}${count === 1 ? '' : 's'}`;

// The browser can refuse, for example when it's set to block all site data.
function store(storage: () => Storage, key: string, value: string): void {
  try {
    storage().setItem(key, value);
  } catch {
    // Then it's only remembered until the page is closed.
  }
}

function load(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function useTheme(): [string, () => void] {
  // index.html has already set it.
  const [theme, setTheme] = useState(() => document.documentElement.getAttribute('data-theme') ?? 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#131416' : '#ffffff');
  }, [theme]);

  function toggle() {
    const next = theme === 'dark' ? 'light' : 'dark';
    store(() => localStorage, 'theme', next);
    setTheme(next);
  }

  return [theme, toggle];
}

// Survives a reload, but not closing the tab.
function useSelection() {
  const [selected, setSelected] = useState<Set<string>>(() => {
    try {
      return new Set(JSON.parse(sessionStorage.getItem(SELECTION_KEY) ?? '[]') as string[]);
    } catch {
      return new Set();
    }
  });

  useEffect(() => {
    store(() => sessionStorage, SELECTION_KEY, JSON.stringify([...selected]));
  }, [selected]);

  return [selected, setSelected] as const;
}

export function App() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [selected, setSelected] = useSelection();
  const [theme, toggleTheme] = useTheme();
  const [query, setQuery] = useState('');
  // The product that the arrow keys are on, as a position in `selectable`.
  const [active, setActive] = useState(-1);
  const [includeNoImage, setIncludeNoImage] = useState(() => load('include-no-photo') === 'true');
  // A search that also shows the products without a photo, whatever the setting is.
  const [revealedQuery, setRevealedQuery] = useState<string | null>(null);
  const [contents, setContents] = useState(() => load('contents') !== 'false');
  const [paper, setPaper] = useState<Paper>(() => {
    const saved = load('paper');
    return saved !== null && Object.hasOwn(PAPER_SIZES, saved) ? (saved as Paper) : DEFAULT_PAPER;
  });
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Only matters on small screens, where there's room for one of the two.
  const [view, setView] = useState<'list' | 'review'>('list');
  const [viewed, setViewed] = useState<Product | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    fetch('products.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(setProducts)
      .catch((error) => setStatus(`Couldn't load the products (${error.message}). Reload to try again.`));
  }, []);

  useEffect(() => {
    if (viewed || helpOpen || settingsOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof HTMLElement && event.target.matches('input[type="search"], textarea')) return;
      event.preventDefault();
      // It can't get the focus while it's hidden, and waiting would lose what's typed next.
      flushSync(() => setView('list'));
      searchRef.current?.focus();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewed, helpOpen, settingsOpen]);

  const index = useMemo(
    () => buildIndex([...(products ?? [])].sort((a, b) => a.name.localeCompare(b.name) || a.model.localeCompare(b.model))),
    [products]
  );

  const deferredQuery = useDeferredValue(query);
  const terms = useMemo(() => queryTerms(deferredQuery), [deferredQuery]);
  const matches = useMemo(() => search(index, deferredQuery), [index, deferredQuery]);
  const showNoImage = includeNoImage || revealedQuery === deferredQuery;
  const visible = useMemo(
    () => (showNoImage ? matches : matches.filter(({ product }) => !product.noImage)),
    [matches, showNoImage]
  );
  const hiddenCount = matches.length - visible.length;

  const selectable = useMemo(() => visible.filter(({ product }) => !product.noImage), [visible]);
  const allSelected = selectable.length > 0 && selectable.every(({ product }) => selected.has(product.model));

  const activeProduct = selectable[active]?.product;

  const selectedProducts = useMemo(
    () => index.map(({ product }) => product).filter((product) => selected.has(product.model) && !product.noImage),
    [index, selected]
  );
  const count = selectedProducts.length;

  const [pageCount, setPageCount] = useState<number | null>(null);
  useEffect(() => {
    let current = true;
    countPages(selectedProducts, { paper, contents }).then((pages) => current && setPageCount(pages));
    return () => {
      current = false;
    };
  }, [selectedProducts, paper, contents]);

  // Before the effect in ProductRow that scrolls to the highlighted row.
  useLayoutEffect(() => {
    listRef.current?.scrollTo({ top: 0 });
  }, [deferredQuery]);

  const toggle = useCallback(
    (model: string) =>
      setSelected((current) => {
        const next = new Set(current);
        if (!next.delete(model)) next.add(model);
        return next;
      }),
    [setSelected]
  );

  function changeQuery(next: string) {
    setQuery(next);
    setActive(startPosition(next));
  }

  // Type, Enter, and the search is ready for the next product.
  function handleSearchKey(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    // The list can be a moment behind what's been typed.
    const current = query === deferredQuery ? selectable : search(index, query).filter(({ product }) => !product.noImage);

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((position) => Math.min(position + 1, current.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((position) => Math.max(position - 1, startPosition(query)));
    } else if (event.key === 'Enter') {
      const product = current[active]?.product;
      if (!product) {
        if (isTouch()) event.currentTarget.blur();
        return;
      }
      event.preventDefault();
      setSelected((selection) => new Set(selection).add(product.model));
      if (query) changeQuery('');
    } else if (event.key === 'Escape') {
      if (query) changeQuery('');
      else event.currentTarget.blur();
    }
  }

  function changeIncludeNoImage(next: boolean) {
    store(() => localStorage, 'include-no-photo', String(next));
    setIncludeNoImage(next);
    setRevealedQuery(null);
  }

  function changeContents(next: boolean) {
    store(() => localStorage, 'contents', String(next));
    setContents(next);
  }

  function changePaper(next: Paper) {
    store(() => localStorage, 'paper', next);
    setPaper(next);
  }

  function toggleResults() {
    setSelected((current) => {
      const next = new Set(current);
      for (const { product } of selectable) {
        if (allSelected) next.delete(product.model);
        else next.add(product.model);
      }
      return next;
    });
  }

  function clearSearch() {
    changeQuery('');
    searchRef.current?.focus();
  }

  async function handleGeneratePdf() {
    if (count === 0) return;

    setBusy(true);
    setStatus(`Making a PDF of ${plural(count, 'product')}…`);

    try {
      const bytes = await generatePdf(selectedProducts, {
        paper,
        contents,
        onProgress: (position, total) => {
          setStatus(`Adding ${position} of ${total}: ${selectedProducts[position - 1]?.name ?? ''}`);
        }
      });
      downloadBytes(bytes, 'in-the-box.pdf', 'application/pdf');
      const done = `Downloaded a PDF of ${plural(count, 'product')}.`;
      setStatus(done);
      window.setTimeout(() => setStatus((current) => (current === done ? null : current)), 4000);
    } catch (error) {
      setStatus(`Couldn't make the PDF: ${(error as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  const generateButton = (
    <button type="button" className="button primary" disabled={count === 0 || busy} onClick={handleGeneratePdf}>
      <DownloadIcon />
      {busy ? (
        'Making PDF…'
      ) : (
        <span>
          Download PDF{count > 0 && pageCount !== null && <span className="page-count"> ({plural(pageCount, 'page')})</span>}
        </span>
      )}
    </button>
  );

  return (
    <div className="app" data-view={view}>
      <header className="header">
        <h1 className="brand">
          <img src="/favicon.svg" alt="" width="28" height="28" />
          <span>
            <span className="brand-prefix">Ubiquiti </span>In The Box
          </span>
        </h1>
        <nav className="header-actions">
          <a
            className="button quiet"
            href={FULL_PDF_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Full catalog PDF"
            title="One big PDF with every product"
          >
            <DownloadIcon />
            <span className="wide-only">Full catalog PDF</span>
          </a>
          <button type="button" className="button quiet icon" onClick={() => setHelpOpen(true)} aria-label="How it works" title="How it works">
            <HelpIcon />
          </button>
          <button type="button" className="button quiet icon" onClick={() => setSettingsOpen(true)} aria-label="Settings" title="Settings">
            <SettingsIcon />
          </button>
          <button
            type="button"
            className="button quiet icon"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Use the light theme' : 'Use the dark theme'}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
          <a className="button quiet icon" href={REPO_URL} target="_blank" rel="noopener noreferrer" aria-label="Source on GitHub">
            <GitHubIcon />
          </a>
        </nav>
        <HeaderMenu onHelp={() => setHelpOpen(true)} onSettings={() => setSettingsOpen(true)} fullPdfUrl={FULL_PDF_URL} repoUrl={REPO_URL} />
      </header>

      <aside className="sidebar" aria-label="Products">
        <div className="filters">
          <div className="search">
            <SearchIcon />
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(event) => changeQuery(event.target.value)}
              onKeyDown={handleSearchKey}
              onFocus={() => setActive(startPosition(query))}
              onBlur={() => setActive(-1)}
              placeholder="Search name, model or description"
              aria-label="Search products"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="search"
            />
            {query ? (
              <button type="button" className="search-clear" onClick={clearSearch} aria-label="Clear the search">
                <CloseIcon size={18} />
              </button>
            ) : (
              <kbd>/</kbd>
            )}
          </div>

          <div className="results">
            <span role="status">{products ? plural(visible.length, terms.length > 0 ? 'result' : 'product') : 'Loading…'}</span>
            {terms.length > 0 && selectable.length > 0 && (
              <button type="button" className="link" onClick={toggleResults}>
                {allSelected ? 'Deselect' : 'Select'} {selectable.length === 1 ? 'it' : `all ${selectable.length}`}
              </button>
            )}
            {terms.length === 0 && count === 0 && (
              <button type="button" className="link" onClick={() => setHelpOpen(true)}>
                How it works
              </button>
            )}
          </div>
        </div>

        <div className="visually-hidden" role="status">
          {activeProduct && `${activeProduct.name}, ${activeProduct.model}${selected.has(activeProduct.model) ? ', selected' : ''}`}
        </div>

        <ul className="list" ref={listRef}>
          {visible.map(({ product, inDetails }) => (
            <ProductRow
              key={product.model}
              product={product}
              terms={terms}
              showDescription={inDetails}
              selected={selected.has(product.model)}
              active={product === activeProduct}
              onToggle={toggle}
            />
          ))}
          {products && terms.length > 0 && (visible.length === 0 || hiddenCount > 0) && (
            <li className="list-note">
              {visible.length === 0 && <p>Nothing{hiddenCount > 0 ? ' with a photo' : ''} matches “{deferredQuery.trim()}”.</p>}
              {hiddenCount > 0 && (
                <button type="button" className="link" onClick={() => setRevealedQuery(deferredQuery)}>
                  Show {plural(hiddenCount, 'match').replace('matchs', 'matches')} without a photo
                </button>
              )}
            </li>
          )}
        </ul>
      </aside>

      <main className="content">
        <div className="toolbar">
          <h2>{count === 0 ? 'Nothing selected' : `${count.toLocaleString('en-US')} selected`}</h2>
          {count > 0 && (
            <button type="button" className="link" onClick={() => setSelected(new Set())}>
              Clear
            </button>
          )}
          <div className="wide-only toolbar-action">{generateButton}</div>
        </div>

        {/* Not while a saved selection is still loading. */}
        {count === 0 && (products || selected.size === 0) && (
          <>
            <div className="empty">
              <img src="/favicon.svg" alt="" width="56" height="56" />
              <h3>What’s in the box?</h3>
              <p>Select your products to see everything that comes with them, then save it as a PDF.</p>
            </div>
            <section className="welcome" aria-labelledby="welcome-title">
              <h2 id="welcome-title">How it works</h2>
              <Help />
            </section>
          </>
        )}

        {count > 0 && (
          <ul className="cards">
            {selectedProducts.map((product) => (
              <li key={product.model} className="card">
                <button
                  type="button"
                  className="card-image"
                  onClick={() => setViewed(product)}
                  aria-label={`Show what comes with ${product.name} full screen`}
                >
                  <img src={product.image ?? undefined} alt="" loading="lazy" />
                </button>
                <h3 className="card-name">
                  <a href={product.url} target="_blank" rel="noopener noreferrer" title="Open in the Ubiquiti store">
                    {product.name}
                  </a>
                </h3>
                <p className="card-model">{product.model}</p>
                <p className="card-description">{product.description}</p>
                <button type="button" className="card-remove" onClick={() => toggle(product.model)} aria-label={`Remove ${product.name}`}>
                  <CloseIcon size={18} />
                </button>
              </li>
            ))}
          </ul>
        )}

        <footer className="footer">
          <a className="author" href={AUTHOR_URL} target="_blank" rel="noopener noreferrer">
            <img src="/dimitropoulos.jpg" alt="" width="20" height="20" />
            by dimitropoulos
          </a>
          <p>Unofficial. Not made or endorsed by Ubiquiti. Photos and names are theirs.</p>
        </footer>
      </main>

      <div className="bottom-bar">
        {view === 'list' ? (
          <button type="button" className="button" onClick={() => setView('review')}>
            Review{count > 0 ? ` ${count}` : ''}
          </button>
        ) : (
          <button type="button" className="button" onClick={() => setView('list')}>
            <BackIcon />
            Products
          </button>
        )}
        {generateButton}
      </div>

      <HelpDialog open={helpOpen} onOpenChange={setHelpOpen} />
      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        includeNoImage={includeNoImage}
        onIncludeNoImageChange={changeIncludeNoImage}
        contents={contents}
        onContentsChange={changeContents}
        paper={paper}
        onPaperChange={changePaper}
        theme={theme}
        onThemeToggle={toggleTheme}
      />
      <PhotoViewer product={viewed} onClose={() => setViewed(null)} />

      <div className="toast" role="status" data-open={status !== null || undefined}>
        {status}
      </div>
    </div>
  );
}
