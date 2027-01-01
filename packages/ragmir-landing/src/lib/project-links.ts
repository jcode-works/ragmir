// Public project destinations. The hero, the mobile drawer, and the footer read this one list, so
// a link added or moved here reaches every surface at once. The guides of `docs/`, the long-form
// pages, and the benchmarks are pages of this site; everything else leaves it.
export const GITHUB_URL = "https://github.com/jcode-works/ragmir"
export const NPM_URL = "https://www.npmjs.com/package/@jcode.labs/ragmir"
export const PYPI_URL = "https://pypi.org/project/ragmir/"

export const PROJECT_LINKS = {
  github: GITHUB_URL,
  npm: NPM_URL,
  docs: "/docs/",
  guides: "/guides/",
  useCase: "/use-cases/forward-deployed-engineers/",
  caseStudy: "/case-studies/ragmir-repository/",
  apiReference: "/docs/api-reference/",
  supportedFormats: "/docs/supported-formats/",
  serverGuide: "/docs/server-deployment/",
  pythonGuide: "/docs/python/",
  dockerGuide: "/docs/docker/",
  pypi: PYPI_URL,
  agentSkills: "https://skills.sh/jcode-works/ragmir",
  context7: "https://context7.com/jcode-works/ragmir",
  benchmarks: "/benchmarks/",
  releases: `${GITHUB_URL}/releases/latest`,
  changelog: `${GITHUB_URL}/blob/main/CHANGELOG.md`,
  license: `${GITHUB_URL}/blob/main/LICENSE`,
  commercialLicense: `${GITHUB_URL}/blob/main/COMMERCIAL-LICENSE.md`,
  privacy: `${GITHUB_URL}/blob/main/PRIVACY.md`,
  security: `${GITHUB_URL}/blob/main/SECURITY.md`,
  claudePlugin: "/integrations/claude-code/",
  agentPlugins: "/integrations/",
  langchainRetriever: "/integrations/langchain/",
  mcpGuide: "/mcp-rag-server/",
  legal: "/legal/",
} as const

export type ProjectLinkKey = keyof typeof PROJECT_LINKS

/**
 * The project links for one locale: a link to a long-form page of this site goes to its translation
 * through `hrefOf`, given the page's English path; the docs and other sites keep their URL.
 */
export function localizeProjectLinks(
  hrefOf: (path: string) => string,
): Record<ProjectLinkKey, string> {
  const localized: Partial<Record<ProjectLinkKey, string>> = {}
  for (const [key, href] of Object.entries(PROJECT_LINKS)) {
    if (isProjectLinkKey(key) && !isExternalLink(href) && !href.startsWith("/docs/")) {
      localized[key] = hrefOf(href.replace(/^\/|\/$/gu, ""))
    }
  }
  return { ...PROJECT_LINKS, ...localized }
}

function isProjectLinkKey(key: string): key is ProjectLinkKey {
  return key in PROJECT_LINKS
}

/** Whether a destination leaves the site, so it opens in a new tab and shows the leaning arrow. */
export function isExternalLink(href: string): boolean {
  return /^https?:\/\//u.test(href)
}

/** Translation key of each project link label, shared by the drawer and the footer. */
export const PROJECT_LINK_LABEL_KEYS: Record<ProjectLinkKey, string> = {
  github: "nav_github",
  npm: "footer_link_npm",
  docs: "footer_link_docs",
  guides: "nav_guides",
  useCase: "footer_link_use_case",
  caseStudy: "footer_link_case_study",
  apiReference: "footer_link_api",
  supportedFormats: "footer_link_formats",
  serverGuide: "footer_link_server_guide",
  pythonGuide: "footer_link_python_guide",
  dockerGuide: "footer_link_docker_guide",
  pypi: "footer_link_pypi",
  agentSkills: "footer_link_agent_skills",
  context7: "footer_link_context7",
  benchmarks: "footer_link_benchmarks",
  releases: "footer_link_releases",
  changelog: "footer_link_changelog",
  license: "footer_link_license",
  commercialLicense: "footer_link_commercial_license",
  privacy: "footer_link_privacy",
  security: "footer_link_security",
  claudePlugin: "footer_link_claude_plugin",
  agentPlugins: "footer_link_agent_plugins",
  langchainRetriever: "footer_link_langchain",
  mcpGuide: "footer_link_mcp",
  legal: "footer_link_legal",
}

/** One titled footer column: in-page anchors of the home page, then project destinations. */
export interface FooterSection {
  titleKey: string
  /** Home page anchors with the translation key of their label, such as `#integrations`. */
  anchors?: ReadonlyArray<{ hash: string; labelKey: string }>
  links: readonly ProjectLinkKey[]
}

/** The footer columns: the page itself, the integrations, the documentation, then the project. */
export const FOOTER_SECTIONS: readonly FooterSection[] = [
  {
    titleKey: "footer_section_product",
    anchors: [
      { hash: "library", labelKey: "nav_library" },
      { hash: "integrations", labelKey: "nav_integrations" },
      { hash: "use-cases", labelKey: "nav_use_cases" },
      { hash: "deploy", labelKey: "nav_deploy" },
      { hash: "capabilities", labelKey: "nav_features" },
      { hash: "faq", labelKey: "nav_faq" },
    ],
    links: [],
  },
  {
    titleKey: "footer_section_integrations",
    links: [
      "claudePlugin",
      "agentPlugins",
      "agentSkills",
      "langchainRetriever",
      "pythonGuide",
      "mcpGuide",
    ],
  },
  {
    titleKey: "nav_section_docs",
    links: [
      "docs",
      "guides",
      "useCase",
      "caseStudy",
      "apiReference",
      "supportedFormats",
      "serverGuide",
      "dockerGuide",
      "context7",
      "benchmarks",
      "changelog",
      "releases",
    ],
  },
  {
    titleKey: "nav_section_project",
    links: ["github", "npm", "pypi", "license", "commercialLicense", "privacy", "security"],
  },
]

/** Every project destination of the footer columns, in order; the last line has the legal notice. */
export const FOOTER_LINK_KEYS: readonly ProjectLinkKey[] = FOOTER_SECTIONS.flatMap(
  (section) => section.links,
)
