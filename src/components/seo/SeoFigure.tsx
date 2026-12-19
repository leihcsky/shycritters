interface SeoFigureProps {
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
  priority?: boolean;
}

/** Crawlable screenshot with lazy-loading for below-the-fold images. */
export function SeoFigure({
  src,
  alt,
  caption,
  width,
  height,
  priority = false,
}: SeoFigureProps) {
  return (
    <figure className="seo-figure">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        width={width}
        height={height}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : "auto"}
      />
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
