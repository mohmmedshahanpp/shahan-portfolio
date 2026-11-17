import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { experience, projects, site, skills } from "@/lib/content";

export const alt = `${site.name}, ${site.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const fonts = join(process.cwd(), "public/fonts");
const [sans, mono] = await Promise.all([
  readFile(join(fonts, "geist-sans-600.woff")),
  readFile(join(fonts, "geist-mono-500.woff")),
]);

/** Link previews (LinkedIn, X, Slack, WhatsApp…) in the site's own look. Rendered at build time. */
export default function OpenGraphImage() {
  const [first, ...rest] = site.name.split(" ");
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "radial-gradient(ellipse at 82% 30%, rgba(255,90,31,0.28), #09090b 58%)",
          color: "#fafafa",
          fontFamily: "Geist",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: "Geist Mono", fontSize: 22, color: "#a1a1aa", letterSpacing: 3 }}>
          <div style={{ width: 14, height: 14, borderRadius: 7, background: "#34d399" }} />
          {`NOW AT ${experience[0].company.toUpperCase()}`}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 136, lineHeight: 0.88, letterSpacing: -7 }}>
            <span>{first}</span>
            <span>{rest.join(" ")}</span>
          </div>
          <div style={{ display: "flex", marginTop: 32, fontSize: 40, color: "#d4d4d8", letterSpacing: -1 }}>
            {site.role}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 12, fontFamily: "Geist Mono", fontSize: 22, color: "#71717a", letterSpacing: 2 }}>
          <span>{`${site.location.toUpperCase()} · ${projects.length} PROJECTS · ${skills.length} TOOLS`}</span>
          <span style={{ color: "#ff5a1f" }}>{site.url.replace(/^https?:\/\//, "")}</span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Geist", data: sans, weight: 600, style: "normal" },
        { name: "Geist Mono", data: mono, weight: 500, style: "normal" },
      ],
    },
  );
}
