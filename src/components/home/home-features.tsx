import { homeIcon } from "@/lib/home-icons";
import { SectionHeading } from "@/components/home/section-heading";

type Feature = { id: string; title: string; body: string | null; icon: string | null };

export function HomeFeatures({
  title,
  subtitle,
  features,
}: {
  title: string;
  subtitle: string | null;
  features: Feature[];
}) {
  if (features.length === 0) return null;

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
      <SectionHeading title={title} subtitle={subtitle} />

      <ul className="mt-12 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((feature) => {
          const Icon = homeIcon(feature.icon);

          return (
            <li key={feature.id} className="border-t border-border py-5">
              <div className="flex items-start gap-3">
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                <div>
                  <h3 className="font-semibold tracking-tight">{feature.title}</h3>
                  {feature.body && (
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {feature.body}
                    </p>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
