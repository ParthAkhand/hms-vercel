import Image from "next/image";

export function Logo({ className }: { className?: string }) {
  return (
    <Image src="/brand/logo-horizontal-dark.svg" alt="Human Matrix Group" width={780} height={131} unoptimized className={className ?? "h-9 w-auto"} />
  );
}
