import Image from "next/image";
import { Parallax } from "./Parallax";

type Props = {
  src: string;
  alt: string;
  width: number;
  height: number;
  sizes: string;
  priority?: boolean;
  parallax?: boolean;
  className?: string;
};

/** Photo with a bg-plate curtain and a 1.08 -> 1 settle on enter. Give `className` an aspect ratio. */
export function RevealImage({ src, alt, width, height, sizes, priority, parallax, className }: Props) {
  const img = (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      sizes={sizes}
      priority={priority}
      className="reveal-img__media h-full w-full object-cover"
    />
  );
  return (
    <div data-reveal="img" className={`reveal-img ${className ?? ""}`}>
      <span className="reveal-img__plate" aria-hidden="true" />
      {parallax ? <Parallax>{img}</Parallax> : img}
    </div>
  );
}
