import { site } from "../config/site.ts";
export function Metadata() {
  const image = site.publicOrigin + "/social.png";
  return (
    <>
      <title>{site.title}</title>
      <meta name="description" content={site.description} />
      <meta name="theme-color" content="#ffffff" />
      <meta name="theme-color" content="#ffffff" />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={site.name} />
      <meta property="og:title" content={site.title} />
      <meta property="og:description" content={site.description} />
      <meta property="og:locale" content="en_IN" />
      <meta property="og:image" content={image} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta
        property="og:image:alt"
        content={site.name + " — Follow up with leads everyday in Telugu."}
      />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={site.title} />
      <meta name="twitter:description" content={site.description} />
      <meta name="twitter:image" content={image} />
      {site.publicOrigin && (
        <>
          <link rel="canonical" href={site.publicOrigin + "/"} />
          <meta property="og:url" content={site.publicOrigin + "/"} />
        </>
      )}
    </>
  );
}
