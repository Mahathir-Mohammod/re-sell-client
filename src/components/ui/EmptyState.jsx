import { PackageOpen } from "lucide-react";

// Reference .empty: dashed hairline, generous padding, centred.
export function EmptyState({ title, description, action, icon: Icon = PackageOpen }) {
  return (
    <div className="grid place-items-center rounded-[15px] border border-dashed border-ink-300 px-6 py-14 text-center dark:border-ink-500">
      <span className="grid size-12 place-items-center rounded-full bg-brand-200 text-ink-900">
        <Icon className="size-5" aria-hidden />
      </span>
      <h2 className="studio-h2 mt-4">{title}</h2>
      {description && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ink-500">{description}</p>}
      {action}
    </div>
  );
}
