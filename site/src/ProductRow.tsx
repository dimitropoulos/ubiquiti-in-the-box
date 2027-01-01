import { memo, useEffect, useRef } from 'react';
import { Checkbox } from '@base-ui/react/checkbox';
import { CheckIcon } from './icons';
import { splitMatches } from './search';
import type { Product } from './types';

function Highlight({ text, terms }: { text: string; terms: string[] }) {
  return splitMatches(text, terms).map((part, i) => (i % 2 === 1 ? <mark key={i}>{part}</mark> : part));
}

type Props = {
  product: Product;
  terms: string[];
  showDescription: boolean;
  selected: boolean;
  // Where the arrow keys are.
  active: boolean;
  onToggle: (model: string) => void;
};

export const ProductRow = memo(function ProductRow({ product, terms, showDescription, selected, active, onToggle }: Props) {
  const ref = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  return (
    <li ref={ref}>
      <label
        className="row"
        data-active={active || undefined}
        data-selected={selected || undefined}
        data-disabled={product.noImage || undefined}
      >
        <Checkbox.Root
          className="checkbox"
          checked={selected}
          disabled={product.noImage}
          onCheckedChange={() => onToggle(product.model)}
        >
          <Checkbox.Indicator className="checkbox-indicator">
            <CheckIcon />
          </Checkbox.Indicator>
        </Checkbox.Root>
        <span className="row-text">
          <span className="row-name">
            <Highlight text={product.name} terms={terms} />
          </span>
          <span className="row-model">
            <Highlight text={product.model} terms={terms} />
          </span>
          {showDescription && (
            <span className="row-description">
              <Highlight text={product.description} terms={terms} />
            </span>
          )}
        </span>
        {product.noImage && <span className="tag">No photo</span>}
      </label>
    </li>
  );
});
