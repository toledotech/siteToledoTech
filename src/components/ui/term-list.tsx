/** Pares título e descrição, em linhas separadas por divisórias. */
export function TermList({ items }: { items: { title: string; description: string }[] }) {
  return (
    <dl className="divide-y divide-border border-y border-border">
      {items.map((item) => (
        <div key={item.title} className="grid gap-1 py-5 md:grid-cols-[1fr_2fr] md:gap-8">
          <dt className="font-semibold text-foreground">{item.title}</dt>
          <dd className="max-w-2xl text-sm leading-6 text-muted-foreground">{item.description}</dd>
        </div>
      ))}
    </dl>
  );
}
