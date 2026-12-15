import type React from 'react';

type PageProps = {
  title: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
};

export function Page({ title, actions, children }: PageProps) {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6">
      <header className="mb-6 flex min-h-9 items-center justify-between gap-3">
        <h1 data-testid="page-title" className="text-3xl font-bold text-foreground">
          {title}
        </h1>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </header>
      {children}
    </main>
  );
}
