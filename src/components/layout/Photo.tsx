import Image from "next/image";
import { PHOTOS, type PhotoKey } from "@/content/site";

type Props = { k: PhotoKey; sizes: string; priority?: boolean; className?: string };

/** Photo-map image with its fixed alt text. Lazy unless `priority`. */
export function Photo({ k, sizes, priority, className }: Props) {
  const p = PHOTOS[k];
  return (
    <Image
      src={p.src}
      alt={p.alt}
      width={p.width}
      height={p.height}
      sizes={sizes}
      priority={priority}
      className={`object-cover ${className ?? ""}`}
    />
  );
}
