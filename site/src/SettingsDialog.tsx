import { Switch } from '@base-ui/react/switch';
import { PAPER_SIZES, type Paper } from '../../scripts/pdf-shared';
import { Modal, type ModalProps } from './Modal';

const PAPERS = Object.keys(PAPER_SIZES) as Paper[];

type Props = ModalProps & {
  includeNoImage: boolean;
  onIncludeNoImageChange: (include: boolean) => void;
  contents: boolean;
  onContentsChange: (contents: boolean) => void;
  paper: Paper;
  onPaperChange: (paper: Paper) => void;
  theme: string;
  onThemeToggle: () => void;
};

export function SettingsDialog({
  includeNoImage,
  onIncludeNoImageChange,
  contents,
  onContentsChange,
  paper,
  onPaperChange,
  theme,
  onThemeToggle,
  ...modal
}: Props) {
  return (
    <Modal {...modal} title="Settings">
      <div className="settings">
        <label className="setting">
          <span>
            Include products without a photo
            <small>They’re in the list, but can’t be selected.</small>
          </span>
          <Switch.Root className="switch" checked={includeNoImage} onCheckedChange={onIncludeNoImageChange}>
            <Switch.Thumb className="switch-thumb" />
          </Switch.Root>
        </label>

        <label className="setting">
          <span>
            Table of contents
            <small>At the start of the PDFs you download.</small>
          </span>
          <Switch.Root className="switch" checked={contents} onCheckedChange={onContentsChange}>
            <Switch.Thumb className="switch-thumb" />
          </Switch.Root>
        </label>

        <fieldset className="setting">
          <legend className="visually-hidden">Paper size of the PDF</legend>
          <span aria-hidden="true">
            Paper size
            <small>For the PDFs you download.</small>
          </span>
          <span className="segments">
            {PAPERS.map((name) => (
              <label key={name}>
                <input
                  type="radio"
                  name="paper"
                  className="visually-hidden"
                  checked={paper === name}
                  onChange={() => onPaperChange(name)}
                />
                {name}
              </label>
            ))}
          </span>
        </fieldset>

        {/* The header has a button for it when there's room. */}
        <label className="setting small-only">
          <span>Dark theme</span>
          <Switch.Root className="switch" checked={theme === 'dark'} onCheckedChange={onThemeToggle}>
            <Switch.Thumb className="switch-thumb" />
          </Switch.Root>
        </label>
      </div>
    </Modal>
  );
}
