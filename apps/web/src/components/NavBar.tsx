import { Link } from '@tanstack/react-router';
import HeirloomLogo from './images/HeirloomLogo';
import ThemeToggle from './ThemeToggle';

export default function NavBar() {
  return (
    <>
      <nav className="fixed inset-x-0 top-0 z-50 flex h-(--top-bar-offset) flex-col justify-center border-b border-border bg-card pt-[env(safe-area-inset-top)] pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between">
          <Link to="/" className="text-foreground transition-opacity hover:opacity-80">
            <HeirloomLogo className="h-6" />
          </Link>

          <div className="flex items-center gap-1">
            <div className="ml-1">
              <ThemeToggle />
            </div>
          </div>
        </div>
      </nav>
      <div className="h-(--top-bar-offset)" />
    </>
  );
}
