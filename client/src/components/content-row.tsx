import ContentCard from "./content-card";
import type { Content } from "@shared/schema";

interface ContentRowProps {
  title: string;
  items: Content[];
  isLoading?: boolean;
  label?: string;
}

export default function ContentRow({ title, items, isLoading, label }: ContentRowProps) {
  if (!isLoading && items.length === 0) return null;

  return (
    <section className="px-8 md:px-12 mb-10">
      <div className="flex items-center gap-3 mb-4">
        <div className="accent-line" />
        <div>
          {label && <p className="section-label" style={{ marginBottom: "2px" }}>{label}</p>}
          <h2
            className="text-base font-semibold"
            style={{ fontFamily: "'General Sans', sans-serif", color: "var(--sv-text)" }}
            data-testid={`row-title-${title.replace(/\s/g, "-").toLowerCase()}`}
          >
            {title}
          </h2>
        </div>
      </div>
      <div className="content-row">
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex-shrink-0 w-44 md:w-52">
                <div className="skeleton aspect-video rounded-xl" />
                <div className="mt-2.5 skeleton h-3 rounded w-3/4" />
                <div className="mt-1.5 skeleton h-2 rounded w-1/2" />
              </div>
            ))
          : items.map(item => <ContentCard key={item.id} item={item} />)
        }
      </div>
    </section>
  );
}
