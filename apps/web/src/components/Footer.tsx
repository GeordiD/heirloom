import { cn } from '#/lib/utils';
import { Link, type LinkProps } from '@tanstack/react-router';
import { BookOpen, CalendarDays, Plus, ShoppingCart, type LucideIcon } from 'lucide-react';
import React from 'react';

type TabProps = { icon: LucideIcon; to: LinkProps['to']; label: string };

const tabs: TabProps[] = [
  { icon: CalendarDays, to: '/', label: 'Meal Plan' },
  { icon: BookOpen, to: '/recipes', label: 'Recipe List' },
  { icon: ShoppingCart, to: '/list', label: 'Shopping List' },
];

export function Footer() {
  return (
    <div className="mx-auto flex h-full max-w-120 gap-3">
      <FloatingContainer className="grow">
        {tabs.map((tab) => (
          <Tab key={tab.label} {...tab} />
        ))}
      </FloatingContainer>
      <FloatingContainer>
        <Tab icon={Plus} to="/add" label="Add Recipe" />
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

function Tab({ icon: Icon, to, label }: TabProps) {
  return (
    <Link
      to={to}
      aria-label={label}
      activeOptions={{ exact: true }}
      className="flex h-full grow items-center justify-center rounded-full px-3 transition-colors"
      activeProps={{ className: 'bg-secondary text-primary' }}
      inactiveProps={{ className: 'text-muted-foreground hover:text-foreground' }}
    >
      <Icon size={20} />
    </Link>
  );
}
