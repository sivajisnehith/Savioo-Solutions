interface SiteLinks {
  readonly pilotUrl: string;
  readonly publicOrigin: string;
}

// Only reviewed build-time settings may supply these links. Never read a redirect from the request.
export function validateLinks(links: SiteLinks): SiteLinks {
  for (const [field, value] of Object.entries(links)) {
    if (!value) continue;
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      !value.startsWith("https://") ||
      value.trim() !== value
    ) {
      throw new Error(
        `${field} must be a public HTTPS URL without credentials`,
      );
    }
    if (field === "publicOrigin" && value !== url.origin)
      throw new Error(
        "publicOrigin must be an origin without a path or trailing slash",
      );
  }
  return links;
}
