import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";

export function HomeCta({
  title,
  body,
  buttonLabel,
  buttonHref,
}: {
  title: string;
  body: string | null;
  buttonLabel: string;
  buttonHref: string;
}) {
  return (
    <section className="border-t border-border">
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="flex flex-col gap-6 rounded-2xl border border-border bg-muted/30 px-6 py-8 sm:px-8 sm:py-10 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">
              {title}
            </h2>
            {body && (
              <p className="mt-3 text-pretty leading-relaxed text-muted-foreground">{body}</p>
            )}
          </div>
          <Button size="lg" className="shrink-0" asChild>
            <Link href={buttonHref}>
              {buttonLabel}
              <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
