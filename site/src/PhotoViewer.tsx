import { Dialog } from '@base-ui/react/dialog';
import { CloseIcon } from './icons';
import type { Product } from './types';

export function PhotoViewer({ product, onClose }: { product: Product | null; onClose: () => void }) {
  return (
    <Dialog.Root open={product !== null} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        {product && (
          <Dialog.Popup className="viewer">
            <div className="viewer-header">
              <Dialog.Title className="viewer-title">
                {product.name} <span>{product.model}</span>
              </Dialog.Title>
              <Dialog.Close className="button quiet icon" aria-label="Close">
                <CloseIcon />
              </Dialog.Close>
            </div>
            <div className="viewer-photo" onClick={(event) => event.target === event.currentTarget && onClose()}>
              <img src={product.image ?? undefined} alt={`What comes with ${product.name}`} />
            </div>
          </Dialog.Popup>
        )}
      </Dialog.Portal>
    </Dialog.Root>
  );
}
