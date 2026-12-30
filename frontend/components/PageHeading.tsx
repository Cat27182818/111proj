export interface PageHeadingProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
}

export function PageHeading({ eyebrow, title, subtitle }: PageHeadingProps) {
  return (
    <div className="pt-12 sm:pt-16">
      <p className="flex items-center gap-2.5 text-xs font-medium uppercase tracking-[0.28em] text-accent">
        <span className="h-px w-8 bg-accent/60" aria-hidden="true" />
        {eyebrow}
      </p>
      <h1 className="mt-5 text-balance font-serif text-4xl font-semibold leading-[1.18] tracking-tight text-ink sm:text-5xl lg:text-[3.4rem]">
        {title}
      </h1>
      {subtitle ? (
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-soft sm:text-lg">
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}
