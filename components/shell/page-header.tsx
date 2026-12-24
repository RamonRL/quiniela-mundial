import { cn } from "@/lib/utils";

type Props = {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
};

export function PageHeader({ title, description, actions, className }: Props) {
  return (
    <header className={cn("flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="grid gap-2">
        <h1 className="text-balance font-display text-5xl sm:text-6xl">{title}</h1>
        {description ? <p className="max-w-[60ch] text-pretty text-[var(--color-muted-foreground)]">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}
