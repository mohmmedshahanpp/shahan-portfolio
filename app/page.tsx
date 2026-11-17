import { About } from "@/components/sections/About";
import { Contact } from "@/components/sections/Contact";
import { Experience } from "@/components/sections/Experience";
import { Hero } from "@/components/sections/Hero";
import { Stack } from "@/components/sections/Stack";
import { Work } from "@/components/sections/Work";
import { StructuredData } from "@/components/seo/StructuredData";

/** Fully static. The build fails if request-time work ever sneaks into this route. */
export const ensureStatic = "navigation";

export default function Home() {
  // Sections let the pointer through to the WebGL layer except where they opt
  // back in (`pointer-events-auto`) on text and controls.
  return (
    <main className="pointer-events-none relative z-10">
      <StructuredData />
      <Hero />
      <About />
      <Experience />
      <Stack />
      <Work />
      <Contact />
    </main>
  );
}
