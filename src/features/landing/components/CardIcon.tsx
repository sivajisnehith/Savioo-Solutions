import type { LucideIcon } from "lucide-react";

export function CardIcon({ icon: Icon }: { readonly icon: LucideIcon }) {
  return (
    <span className="card-icon" aria-hidden="true">
      <Icon strokeWidth={1.75} />
    </span>
  );
}
