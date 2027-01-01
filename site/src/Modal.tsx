import type { ReactNode } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { CloseIcon } from './icons';

export type ModalProps = { open: boolean; onOpenChange: (open: boolean) => void };

export function Modal({ open, onOpenChange, title, children }: ModalProps & { title: string; children: ReactNode }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="modal-backdrop" />
        <Dialog.Popup className="modal">
          <div className="modal-header">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close className="button quiet icon" aria-label="Close">
              <CloseIcon />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
