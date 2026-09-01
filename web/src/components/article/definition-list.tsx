import type { DefinitionItem } from "@/content/types";

interface DefinitionListProps {
  items: readonly DefinitionItem[];
}

export function DefinitionList({ items }: DefinitionListProps) {
  return (
    <dl className="grid gap-4 rounded-lg border bg-muted/40 p-5 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)]">
      {items.map((item) => (
        <div key={item.term} className="contents">
          <dt className="font-mono text-sm font-semibold text-foreground">
            {item.term}
          </dt>
          <dd className="m-0 text-base leading-7 text-muted-foreground">
            {item.description}
          </dd>
        </div>
      ))}
    </dl>
  );
}
