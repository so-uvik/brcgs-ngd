import type { PropsWithChildren } from "react";

// shortcut: stand-in for the repo's ContentPage.
export default function ContentPage({ title, className, children }: PropsWithChildren<{ title: string; className?: string }>) {
  return (
    <section className={className}>
      <h1 className="mb-4 text-2xl font-semibold">{title}</h1>
      {children}
    </section>
  );
}
