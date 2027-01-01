import { Dialog } from '@base-ui/react/dialog';
import { CloseIcon } from './icons';

// A list with two products checked, and the PDF that it turns into.
const Illustration = () => (
  <svg className="help-art" viewBox="0 0 400 132" fill="none" aria-hidden="true">
    <rect className="paper" x="20" y="14" width="116" height="104" rx="6" />
    {[32, 54, 76, 98].map((y, row) => {
      const checked = row === 0 || row === 2;
      return (
        <g key={y}>
          <rect className={checked ? 'accent' : 'box'} x="32" y={y - 6} width="12" height="12" rx="3" />
          {checked && <path className="check" d={`m35 ${y} 2.3 2.3 4-4.6`} />}
          <rect className="line" x="52" y={y - 2} width={[62, 48, 70, 54][row]} height="4" rx="2" />
        </g>
      );
    })}
    <path className="arrow" d="M152 66h30m0 0-8-8m8 8-8 8" />
    <g>
      <rect className="paper" x="296" y="30" width="84" height="72" rx="4" />
      <rect className="line" x="304" y="38" width="34" height="4" rx="2" />
      <path className="product" d="m338 56 20 9v13l-20 9-20-9V65l20-9Zm0 18v13m0-13 20-9m-20 9-20-9" />
    </g>
    <g>
      <rect className="paper" x="247" y="30" width="84" height="72" rx="4" />
      <rect className="line" x="255" y="38" width="28" height="4" rx="2" />
      <path className="product" d="M269 72a20 20 0 0 1 40 0v10h-40V72Zm13 0h14" />
    </g>
    <g>
      <rect className="paper" x="198" y="30" width="84" height="72" rx="4" />
      <rect className="title" x="206" y="38" width="36" height="5" rx="2.5" />
      {[54, 64].map((y) => (
        <g key={y}>
          <circle className="accent" cx="208" cy={y + 2} r="2" />
          <rect className="line" x="214" y={y} width={y === 54 ? 56 : 44} height="4" rx="2" />
        </g>
      ))}
    </g>
  </svg>
);

export function HelpDialog({ open, onOpenChange, repoUrl }: { open: boolean; onOpenChange: (open: boolean) => void; repoUrl: string }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="help-backdrop" />
        <Dialog.Popup className="help">
          <div className="help-header">
            <Dialog.Title>How it works</Dialog.Title>
            <Dialog.Close className="button quiet icon" aria-label="Close">
              <CloseIcon />
            </Dialog.Close>
          </div>
          <Illustration />
          <ol className="help-steps">
            <li>
              <h3>Select your products</h3>
              <p>Search by name, model or description, and check everything you have or plan to buy.</p>
            </li>
            <li>
              <h3>Press Generate PDF</h3>
              <p>Boom. It’s made right in your browser and downloads when it’s done.</p>
            </li>
            <li>
              <h3>Open your PDF</h3>
              <p>It starts with a table of contents. Then every product has a page with a photo of what’s in its box.</p>
            </li>
          </ol>
          <p className="help-tip">
            <strong>Want several photos on a page?</strong> Print the PDF that way: most print windows have a “pages per sheet” setting.
          </p>
          <p className="help-more">
            <a href={repoUrl} target="_blank" rel="noopener noreferrer">
              Source on GitHub
            </a>
          </p>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
