/** Shared byline and structured-data dates for teacher guides. */
export const GUIDE_AUTHOR_NAME = "ShyCritters team";
export const GUIDE_AUTHOR_URL = "https://shycritters.com/about/";
export const GUIDE_DATE_PUBLISHED = "2026-12-19";
export const GUIDE_DATE_MODIFIED = "2026-12-19";
export const GUIDE_DATE_MODIFIED_LABEL = "19 December 2026";

export const GUIDE_AUTHOR_JSONLD = {
  "@type": "Organization",
  name: GUIDE_AUTHOR_NAME,
  url: GUIDE_AUTHOR_URL,
} as const;

export const GUIDE_PUBLISHER_JSONLD = {
  "@type": "Organization",
  name: "ShyCritters",
  url: "https://shycritters.com/",
} as const;
