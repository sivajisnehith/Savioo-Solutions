import { ArrowDown, ArrowUp, ArrowUpRight } from "lucide-react";
import { site } from "../../../config/site.ts";
interface ActionProps {
  readonly position?: "hero" | "closing";
}
export function CallToAction({ position = "hero" }: ActionProps) {
  const Direction = position === "closing" ? ArrowUp : ArrowDown;
  const Icon = site.pilotUrl ? ArrowUpRight : Direction;
  return (
    <a className="action" href={site.pilotUrl || "#sample"}>
      {site.pilotUrl ? "Request pilot access" : "See the sample call"}
      <Icon />
    </a>
  );
}
