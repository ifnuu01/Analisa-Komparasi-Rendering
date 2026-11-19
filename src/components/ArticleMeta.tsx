import { formatDate } from "@/lib/content";
import { CalendarIcon, TagIcon } from "./Icons";

// Label kategori dan tanggal terbit.
export function ArticleMeta({ category, date }: { category: string; date: string }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
      <span className="inline-flex items-center gap-1.5 rounded bg-brand px-2 py-0.5 text-xs font-semibold text-white">
        <TagIcon className="h-3.5 w-3.5" />
        {category}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <CalendarIcon className="h-4 w-4" />
        <time dateTime={date}>{formatDate(date)}</time>
      </span>
    </div>
  );
}
