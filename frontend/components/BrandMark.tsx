import { DeployLogo } from "./DeployLogo";

export function BrandMark({ size = "md" }: { size?: "sm" | "md" }) {
  const iconClass = size === "sm" ? "h-4 w-4" : "h-[18px] w-[18px]";
  const textClass =
    size === "sm" ? "text-sm font-semibold" : "text-[15px] font-semibold";

  return (
    <span className="inline-flex items-center gap-1.5">
      <DeployLogo className={iconClass} />
      <span className={`${textClass} leading-none tracking-tight`}>
        ShipHost
      </span>
    </span>
  );
}
