import { certifications, education, experience, languages, projects, site, skills } from "@/lib/content";

const personId = `${site.url}/#person`;
const websiteId = `${site.url}/#website`;
const current = experience.find((role) => !role.end) ?? experience[0];

/**
 * schema.org description of the page for search engines and AI crawlers:
 * the person (knowledge panel), the site and its profile page, and the work.
 * Every fact comes from lib/content.ts, so it never drifts from the page.
 */
const graph = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": personId,
      name: site.name,
      url: site.url,
      image: `${site.url}/opengraph-image`,
      email: `mailto:${site.email}`,
      telephone: site.phone,
      jobTitle: site.role,
      description: site.seoDescription,
      worksFor: { "@type": "Organization", name: current.company },
      address: { "@type": "PostalAddress", addressLocality: site.city, addressCountry: "IN" },
      alumniOf: education.map((study) => ({ "@type": "EducationalOrganization", name: study.school })),
      hasCredential: [
        ...education.map((study) => ({
          "@type": "EducationalOccupationalCredential",
          name: study.qualification,
          credentialCategory: "degree",
          recognizedBy: { "@type": "EducationalOrganization", name: study.school },
        })),
        ...certifications.map((certificate) => ({
          "@type": "EducationalOccupationalCredential",
          name: certificate.title,
          credentialCategory: "certificate",
          ...(certificate.credentialId && { identifier: certificate.credentialId }),
          ...(certificate.issuer && { recognizedBy: { "@type": "Organization", name: certificate.issuer } }),
        })),
      ],
      award: experience.flatMap((role) => (role.honors ?? []).map((honor) => `${honor.title}, ${role.company}`)),
      knowsAbout: skills.map((skill) => skill.name),
      knowsLanguage: languages.map((language) => language.name),
      sameAs: site.socials.map((social) => social.href),
    },
    {
      "@type": "WebSite",
      "@id": websiteId,
      url: site.url,
      name: site.name,
      description: site.seoDescription,
      inLanguage: "en",
      publisher: { "@id": personId },
    },
    {
      "@type": "ProfilePage",
      "@id": `${site.url}/#profile`,
      url: site.url,
      name: site.seoTitle,
      isPartOf: { "@id": websiteId },
      mainEntity: { "@id": personId },
      about: { "@id": personId },
      inLanguage: "en",
    },
    {
      "@type": "ItemList",
      "@id": `${site.url}/#work`,
      name: "Selected work",
      itemListElement: projects.map((project, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: {
          "@type": "CreativeWork",
          name: project.title,
          description: project.description,
          genre: project.category,
          creator: { "@id": personId },
          ...(project.stack.length > 0 && { keywords: project.stack.join(", ") }),
        },
      })),
    },
  ],
};

export function StructuredData() {
  return (
    <script
      type="application/ld+json"
      // Escape "<" so no string in the data can close the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }}
    />
  );
}
