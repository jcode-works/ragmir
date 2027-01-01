import type * as React from "react"
import { JCODE_URL, MAINTAINER, PUBLISHER } from "../lib/maintainer"

// The build year: the site is static, and every release rebuilds it.
const BUILD_YEAR = new Date().getUTCFullYear()

const LINK_CLASS_NAME =
  "rounded-sm font-semibold text-foreground underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:text-foreground/70"

interface SiteCreditProps {
  /** "Site published by {company}" in the page's language, which places the company's name. */
  publishedBy: string
  legalLabel: string
  legalUrl: string
  newTabLabel: string
  /** Runs before the browser follows the legal notice, such as to close the drawer. */
  onNavigate?: () => void
}

/**
 * The last line of the footer and the drawer: who owns Ragmir, which company publishes the site,
 * and its legal notice.
 */
export function SiteCredit({
  publishedBy,
  legalLabel,
  legalUrl,
  newTabLabel,
  onNavigate,
}: SiteCreditProps): React.JSX.Element {
  const [beforeCompany = "", afterCompany = ""] = publishedBy.split("{company}")
  return (
    // The drawer hydrates this line, maybe in a later year than the build's: the HTML's year stays.
    <p className="text-balance text-muted-foreground text-xs leading-5" suppressHydrationWarning>
      {`© ${BUILD_YEAR} ${MAINTAINER.name} · ${beforeCompany}`}
      <a className={LINK_CLASS_NAME} href={JCODE_URL} rel="noopener noreferrer" target="_blank">
        {PUBLISHER.legalName}
        <span className="sr-only">{` ${newTabLabel}`}</span>
      </a>
      {`${afterCompany} · `}
      <a className={LINK_CLASS_NAME} href={legalUrl} onClick={onNavigate}>
        {legalLabel}
      </a>
    </p>
  )
}
