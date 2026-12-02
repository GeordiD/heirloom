import { Footer } from '#/components/Footer';
import { cn } from '#/lib/utils';
import { createFileRoute, Outlet } from '@tanstack/react-router';

const tabBarSpacing = cn(
  '[--tab-bar-height:3.5rem]',
  '[--tab-bar-bottom:max(1.5rem,env(safe-area-inset-bottom))]',
);
const contentClearance = 'pb-[calc(var(--tab-bar-height)+var(--tab-bar-bottom)+0.75rem)]';
const tabBarPosition = cn(
  'fixed bottom-(--tab-bar-bottom) z-50 h-(--tab-bar-height)',
  'left-[max(1.5rem,env(safe-area-inset-left))]',
  'right-[max(1.5rem,env(safe-area-inset-right))]',
);

export const Route = createFileRoute('/_footer')({
  component: FooterLayout,
});

function FooterLayout() {
  return (
    <div className={cn(tabBarSpacing, contentClearance)}>
      <Outlet />
      <nav className={tabBarPosition}>
        <Footer />
      </nav>
    </div>
  );
}
