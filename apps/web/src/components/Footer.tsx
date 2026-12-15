import { cn } from '#/lib/utils';
import { Link, useLocation, type LinkProps } from '@tanstack/react-router';
import { BookOpen, CalendarDays, Plus, ShoppingCart, type LucideIcon } from 'lucide-react';
import React from 'react';

type TabProps = { icon: LucideIcon; to: LinkProps['to']; label: string; testId: string };

const tabs: TabProps[] = [
  { icon: CalendarDays, to: '/', label: 'Meal Plan', testId: 'footer-tab-meal-plan' },
  { icon: BookOpen, to: '/recipes', label: 'Recipe List', testId: 'footer-tab-recipes' },
  { icon: ShoppingCart, to: '/list', label: 'Shopping List', testId: 'footer-tab-shopping-list' },
];

export function Footer() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const activeIndex = tabs.findIndex((tab) => tab.to === pathname);

  return (
    <div className="mx-auto flex h-full max-w-120 gap-3">
      <FloatingContainer className="grow">
        <div className="relative grid h-full grow grid-cols-3 gap-1">
          {activeIndex >= 0 && (
            <span
              aria-hidden
              className="absolute inset-y-0 left-0 w-[calc((100%-0.5rem)/3)] rounded-full bg-secondary transition-transform duration-200 ease-out"
              style={{ transform: `translateX(calc(${activeIndex} * (100% + 0.25rem)))` }}
            />
          )}
          {tabs.map((tab) => (
            <Tab key={tab.label} {...tab} />
          ))}
        </div>
      </FloatingContainer>
      <FloatingContainer>
        <Tab
          icon={Plus}
          to="/add"
          label="Add Recipe"
          testId="footer-tab-add-recipe"
          className="data-[status=active]:bg-secondary"
        />
      </FloatingContainer>
    </div>
  );
}

function FloatingContainer({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex h-full items-center gap-1 rounded-full border bg-card p-1 shadow-lg backdrop-blur-md',
        className,
      )}
    >
      {children}
    </div>
  );
}

function Tab({ icon: Icon, to, label, testId, className }: TabProps & { className?: string }) {
  return (
    <Link
      to={to}
      aria-label={label}
      data-testid={testId}
      activeOptions={{ exact: true }}
      className={cn(
        'relative flex h-full grow items-center justify-center rounded-full px-3 text-muted-foreground transition-colors hover:text-foreground data-[status=active]:text-primary',
        className,
      )}
    >
      <Icon size={20} />
    </Link>
  );
}
