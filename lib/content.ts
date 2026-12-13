/**
 * Site content: the single source of truth for copy, experience, projects
 * and skills. Every section and 3D station reads from here.
 *
 * Facts come from ShahanResume.pdf and profile links supplied by Shahan. Where the resume is silent
 * (e.g. a project's stack, or which employer a project belongs to), the
 * field is left out rather than guessed.
 */

export type SectionId = "hero" | "about" | "experience" | "stack" | "work" | "contact";

export const sections: { id: SectionId; label: string }[] = [
  { id: "hero", label: "Index" },
  { id: "about", label: "About" },
  { id: "experience", label: "Experience" },
  { id: "stack", label: "Stack" },
  { id: "work", label: "Work" },
  { id: "contact", label: "Contact" },
];

export const site = {
  name: "Mohmmed Shahan PP",
  /** Canonical origin for metadata, sitemap and structured data. Override with NEXT_PUBLIC_SITE_URL. */
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://shahanportfolio.vercel.app").replace(/\/$/, ""),
  role: "Software Developer (Full Stack)",
  /** Search result title and snippet (~60 and ~155 characters). */
  seoTitle: "Mohmmed Shahan PP — Full-Stack Software Developer",
  seoDescription:
    "Mohmmed Shahan PP is a full-stack software developer in Bengaluru, India, building React, Next.js and Node.js web apps and desktop ERP software.",
  keywords: [
    "Mohmmed Shahan PP",
    "Shahan PP",
    "Software Developer",
    "Full Stack Developer",
    "Full-stack developer Bengaluru",
    "React developer",
    "Next.js developer",
    "Node.js developer",
    "Electron developer",
    "Sanity CMS",
    "Software developer India",
    "Gitbitz Software",
    "M CUBE H Developers",
    "HGEC ERP",
    "Fixbrix",
    "Portfolio",
  ],
  intro:
    "I build scalable React, Next.js and Node.js applications, designing high-performance UI components, managing state and optimizing frontend architecture. I improve app performance, reduce redundancy through reusable components and lead feature delivery in cross-functional teams.",
  email: "shahanmohmmed97@gmail.com",
  phone: "+91 7736634017",
  city: "Bengaluru",
  location: "Bengaluru, India",
  /** IANA time zone used by the live clock in the hero and footer. */
  timeZone: "Asia/Kolkata",
  /** First professional role ("YYYY-MM"); years of experience derive from it. */
  careerStart: "2023-05",
  socials: [
    { label: "GitHub", href: "https://github.com/mohmmedshahanpp" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/shahanmohmmed/" },
  ],
} as const;

/** Whole years since `site.careerStart`. Pass the current date (never read it during prerender). */
export function yearsOfExperience(now: Date) {
  const [year, month] = site.careerStart.split("-").map(Number);
  return Math.floor(now.getFullYear() - year + (now.getMonth() + 1 - month) / 12);
}

export type Principle = { layer: string; title: string; body: string };

/** The full stack, top to bottom, rendered as the exploded layers of the hero monolith. */
export const principles: Principle[] = [
  {
    layer: "Interface",
    title: "Interfaces built from reusable parts",
    body: "Responsive React and Next.js interfaces built with TypeScript and JavaScript. Reusable components, React Hooks, Redux and React Query keep application state and data fetching maintainable.",
  },
  {
    layer: "API",
    title: "Applications connected through APIs",
    body: "Node.js and Express applications connected to React through REST APIs, asynchronous data fetching and error handling. Integrated more than 100 REST APIs across application modules.",
  },
  {
    layer: "Data",
    title: "Efficient data, fewer requests",
    body: "MySQL schema design and advanced SQL queries support application modules. React Query caching reduced redundant network calls and lowered server load by 20%.",
  },
  {
    layer: "Delivery",
    title: "From web interfaces to desktop delivery",
    body: "Electron desktop applications with automated updates using electron-updater, AWS S3 and NSIS. Git, GitHub Actions, planning and code reviews support reliable feature delivery.",
  },
];

export type Honor = { title: string; date: string; note: string };

export type Role = {
  id: string;
  company: string;
  title: string;
  /** "YYYY-MM". */
  start: string;
  /** "YYYY-MM"; omitted while it is the current role. */
  end?: string;
  location?: string;
  highlights: string[];
  /** Ids of projects confirmed to belong to this role. */
  projects?: string[];
  honors?: Honor[];
};

/** Most recent first. */
export const experience: Role[] = [
  {
    id: "gitbitz-software-developer",
    company: "Gitbitz Software Pvt Ltd.",
    title: "Software Developer",
    start: "2023-08",
    highlights: [
      "Implemented automated updates for an Electron-based ERP application using electron-updater, AWS S3 and NSIS, enabling silent updates and reducing version inconsistencies across client installations.",
      "Developed and maintained responsive React components, improving load performance by 25% through optimized rendering.",
      "Implemented React Query caching, reducing redundant network calls and lowering server load by 20%.",
      "Mentored 4+ interns, accelerating onboarding by 30% and improving team delivery speed and code quality.",
      "Led collaboration across stakeholders, design, QA and development teams to deliver project releases on time.",
      "Managed complex application state with React Hooks and integrated REST APIs with asynchronous data fetching and error handling.",
      "Built frontend solutions with React Hook Form, React Table, TanStack Table, Yup and Zod.",
      "Contributed to solution architecture, planning, estimation and code reviews.",
      "Designed efficient MySQL database schemas and used advanced SQL queries across application modules.",
    ],
  },
  {
    id: "gitbitz-junior-developer",
    company: "Gitbitz Software Pvt Ltd.",
    title: "Junior Software Developer",
    start: "2023-05",
    end: "2023-07",
    highlights: [
      "Integrated 100+ REST APIs, improving modularity and backend communication.",
      "Converted a React web application into a desktop application using Electron.js.",
      "Designed intuitive, responsive UI screens with a focus on usability.",
      "Built reusable React components that cut frontend development time by 30% and reduced code duplication.",
    ],
  },
];

export type Study = {
  qualification: string;
  school: string;
  board?: string;
  /** Optional: only include dates and results stated in the resume. */
  start?: number;
  end?: number;
  result?: string;
};

/** Most recent first. */
export const education: Study[] = [
  {
    qualification: "B.Tech in Computer Science",
    school: "Malabar Institute of Technology, Kannur",
    board: "Kerala Technological University",
  },
  {
    qualification: "Higher Secondary Education (Class 12)",
    school: "GHSS, Chirakkara",
  },
  { qualification: "Secondary Education (Class 10)", school: "MMHSS, Thalassery, Kannur" },
];

export type Certification = {
  title: string;
  issuer?: string;
  platform?: string;
  date?: string;
  credentialId?: string;
};

export const certifications: Certification[] = [{ title: "Full-stack web development", issuer: "JSpiders, Bangalore" }];

export const languages = [
  { name: "English", level: "Fluent" },
  { name: "Hindi", level: "Fluent" },
  { name: "Malayalam", level: "Native" },
] as const;

export type SkillGroup = "Frontend" | "Backend" | "DevOps";
export type Skill = { name: string; group: SkillGroup; color: string };

/** One physics badge per skill. Colors tint the badge's brand dot. */
export const skills: Skill[] = [
  { name: "React", group: "Frontend", color: "#61dafb" },
  { name: "Next.js", group: "Frontend", color: "#e5e5e5" },
  { name: "TypeScript", group: "Frontend", color: "#3178c6" },
  { name: "JavaScript", group: "Frontend", color: "#f7df1e" },
  { name: "HTML", group: "Frontend", color: "#e34f26" },
  { name: "CSS", group: "Frontend", color: "#1572b6" },
  { name: "Tailwind CSS", group: "Frontend", color: "#38bdf8" },
  { name: "Redux", group: "Frontend", color: "#8f5fd6" },
  { name: "React Hooks", group: "Frontend", color: "#61dafb" },
  { name: "React Query", group: "Frontend", color: "#ff4154" },
  { name: "React Hook Form", group: "Frontend", color: "#ec5990" },
  { name: "React Table", group: "Frontend", color: "#ff4154" },
  { name: "TanStack Table", group: "Frontend", color: "#f7a81b" },
  { name: "Yup", group: "Frontend", color: "#a1a1aa" },
  { name: "Zod", group: "Frontend", color: "#3e67b1" },
  { name: "Electron.js", group: "Frontend", color: "#9feaf9" },
  { name: "Node.js", group: "Backend", color: "#5fa04e" },
  { name: "Express", group: "Backend", color: "#d4d4d8" },
  { name: "MySQL", group: "Backend", color: "#3e8fb0" },
  { name: "REST APIs", group: "Backend", color: "#a1a1aa" },
  { name: "Sanity CMS", group: "Backend", color: "#f03e2f" },
  { name: "GROQ", group: "Backend", color: "#f03e2f" },
  { name: "AWS S3", group: "DevOps", color: "#ff9900" },
  { name: "GitHub Actions", group: "DevOps", color: "#2088ff" },
  { name: "Git", group: "DevOps", color: "#f05032" },
  { name: "electron-updater", group: "DevOps", color: "#9feaf9" },
  { name: "NSIS", group: "DevOps", color: "#8b7cf6" },
];

/** Ways of working from the CV that aren't tools. */
export const practices = [
  "REST API integration",
  "Frontend performance optimization",
  "State management",
  "Database schema design",
  "Responsive UI design",
  "Solution architecture",
  "Code reviews",
];

export const softSkills = [
  "Cross-functional collaboration",
  "Mentoring",
  "Feature delivery",
  "Planning and estimation",
];

export type ArtifactKind =
  | "gimbal"
  | "anomaly"
  | "bars"
  | "cylinders"
  | "screens"
  | "pages"
  | "bricks"
  | "printer"
  | "checklist"
  | "globe"
  | "knot";

export type Project = {
  id: string;
  title: string;
  /** Domain, shown on cards and in the gallery counter. */
  category: string;
  tagline: string;
  description: string;
  highlights: string[];
  role?: string;
  /** Where it was built, where confirmed. */
  org?: string;
  /** Technologies as stated in the CV; empty when none were listed. */
  stack: string[];
  links?: { live?: string; source?: string };
  /** Accent for the project's 3D showcase space and card. */
  color: string;
  /** Procedural sculpture rendered on the project's pedestal. */
  artifact: ArtifactKind;
};

export const projects: Project[] = [
  {
    id: "mcubeh-website",
    title: "M CUBE H Developers",
    category: "Bilingual website",
    tagline: "A bilingual portfolio website for an architecture and construction firm",
    description:
      "A bilingual English and Arabic website that replaced an architecture and construction firm's WordPress site. I led a team of three developers to build it with Next.js and Sanity CMS.",
    highlights: [
      "Owned the repository, reviewed and merged pull requests, and built most user-facing features.",
      "Moved site content to Sanity with server-side GROQ queries, tag-based caching and a signed revalidation webhook, and wrote Node.js scripts that migrated the old site's 17 projects and 22 photos into production.",
      "Built the project browsing flow: a filterable portfolio grid with incremental loading, project pages with a photo carousel, Leaflet map and related projects, and a mobile location sheet with drag-to-close.",
      "Built a project FAQ chatbot with search and category/status filters, and English/Arabic support with react-i18next, right-to-left layouts and cookie-based language switching.",
      "Kept interactive components keyboard-accessible with reduced-motion fallbacks, and wrote unit tests for CMS queries, content mapping and the FAQ assistant.",
    ],
    role: "Team lead",
    org: "Freelance",
    stack: ["Next.js 16", "React 19", "TypeScript", "Sanity CMS", "Tailwind CSS"],
    links: { live: "https://mcubeh-website.vercel.app" },
    color: "#f0b45b",
    artifact: "globe",
  },
  {
    id: "hgec-erp",
    title: "HGEC ERP",
    category: "Desktop ERP",
    tagline: "A multi-tenant ERP desktop application",
    description: "A multi-tenant ERP desktop application built with React, Node.js and MySQL.",
    highlights: [
      "Multi-tenant desktop application for ERP workflows.",
      "React interface backed by Node.js and MySQL.",
    ],
    stack: ["React", "Node.js", "MySQL"],
    color: "#61dafb",
    artifact: "screens",
  },
  {
    id: "fixbrix",
    title: "Fixbrix",
    category: "Construction management",
    tagline: "A multi-tenant construction management web application",
    description: "A multi-tenant construction management web application with a React frontend, REST APIs and a serverless backend.",
    highlights: [
      "Multi-tenant web application for construction management.",
      "React frontend integrated with REST APIs and a serverless backend.",
    ],
    stack: ["React", "REST APIs", "Serverless backend"],
    color: "#b8f23d",
    artifact: "bricks",
  },
];
