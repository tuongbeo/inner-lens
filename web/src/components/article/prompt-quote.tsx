interface PromptQuoteProps {
  children: string;
}

export function PromptQuote({ children }: PromptQuoteProps) {
  return (
    <blockquote className="rounded-lg border-l-4 border-accent bg-secondary px-5 py-4 text-base leading-7 text-secondary-foreground">
      <p>{children}</p>
    </blockquote>
  );
}
