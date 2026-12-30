/** The website of JCODE WORKS LTD, the company that publishes ragmir.com. */
export const JCODE_URL = "https://jcode.works"

/**
 * The maintainer's Person node in JSON-LD. The team page describes the maintainer and every article
 * names them as author, so both share this `@id`, url, and sameAs instead of two drifting copies.
 */
export const MAINTAINER = {
  "@id": "https://ragmir.com/#jb-thery",
  name: "Jean-Baptiste Thery",
  url: "https://github.com/jb-thery",
  sameAs: [
    JCODE_URL,
    "https://github.com/jb-thery",
    "https://www.linkedin.com/in/jean-baptiste-thery/",
    "https://www.malt.fr/profile/jeanbaptistethery/",
  ],
} as const

/**
 * The company that publishes this site, as an Organization node in JSON-LD. jcode.works describes
 * the same entity under the same `@id`, so these facts match that site and the UK register. The
 * company owns none of Ragmir's code: its author and licensor is MAINTAINER.
 */
export const PUBLISHER = {
  "@id": `${JCODE_URL}/#jcode-works-ltd`,
  name: "jCode",
  legalName: "JCODE WORKS LTD",
  url: JCODE_URL,
  logo: {
    "@type": "ImageObject",
    url: `${JCODE_URL}/assets/logo-mark.png`,
    width: 600,
    height: 600,
  },
  identifier: { "@type": "PropertyValue", propertyID: "Companies House", value: "17595147" },
  foundingDate: "2026-11-23",
  address: {
    "@type": "PostalAddress",
    addressLocality: "Wirral",
    postalCode: "CH41 5FE",
    addressCountry: "GB",
  },
  sameAs: [
    "https://github.com/jcode-works",
    "https://find-and-update.company-information.service.gov.uk/company/17595147",
  ],
} as const
