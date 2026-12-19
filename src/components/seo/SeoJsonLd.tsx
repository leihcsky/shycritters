interface SeoJsonLdProps {
  data: unknown[];
}

/** Render one or more JSON-LD graphs for crawlable content pages. */
export function SeoJsonLd({ data }: SeoJsonLdProps) {
  return (
    <>
      {data.map((item, index) => (
        <script
          key={index}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(item) }}
        />
      ))}
    </>
  );
}
