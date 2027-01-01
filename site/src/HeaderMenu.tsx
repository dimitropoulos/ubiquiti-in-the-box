import { Menu } from '@base-ui/react/menu';
import { DownloadIcon, GitHubIcon, HelpIcon, MenuIcon, SettingsIcon } from './icons';

type Props = {
  onHelp: () => void;
  onSettings: () => void;
  fullPdfUrl: string;
  repoUrl: string;
};

// What's in the header on larger screens.
export function HeaderMenu({ onHelp, onSettings, fullPdfUrl, repoUrl }: Props) {
  return (
    <Menu.Root>
      <Menu.Trigger className="button quiet icon menu-button" aria-label="Menu">
        <MenuIcon />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className="menu-positioner" align="end" sideOffset={4} collisionPadding={8}>
          <Menu.Popup className="menu">
            <Menu.Item className="menu-item" onClick={onHelp}>
              <HelpIcon />
              How it works
            </Menu.Item>
            <Menu.Item className="menu-item" onClick={onSettings}>
              <SettingsIcon />
              Settings
            </Menu.Item>
            <Menu.LinkItem className="menu-item" href={fullPdfUrl} target="_blank" rel="noopener noreferrer" closeOnClick>
              <DownloadIcon />
              Full catalog PDF
            </Menu.LinkItem>
            <Menu.LinkItem className="menu-item" href={repoUrl} target="_blank" rel="noopener noreferrer" closeOnClick>
              <GitHubIcon />
              Source on GitHub
            </Menu.LinkItem>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
