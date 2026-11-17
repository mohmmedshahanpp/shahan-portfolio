"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type SubmitEvent } from "react";
import { useLenis } from "lenis/react";
import { playSound } from "@/lib/audio";
import { cn } from "@/lib/cn";
import {
  certifications,
  education,
  experience,
  languages,
  practices,
  projects,
  site,
  skills,
  softSkills,
  yearsOfExperience,
  type SkillGroup,
} from "@/lib/content";
import { formatMonth, pad } from "@/lib/format";
import { projectScrollY } from "@/lib/gallery";
import { transient, useStore } from "@/store/useStore";

type Tone = "input" | "output" | "muted" | "accent" | "error";
type Line = { id: number; tone: Tone; content: ReactNode; prompt?: string };
type Entry = Omit<Line, "id">;

type ContactStep = "name" | "email" | "message";
type ContactFlow = { step: ContactStep; name: string; email: string };

const TONES: Record<Tone, string> = {
  input: "text-zinc-100",
  output: "text-zinc-300",
  muted: "text-zinc-500",
  accent: "text-accent",
  error: "text-rose-400",
};

const COMMANDS = [
  ["help", "List available commands"],
  ["about", "Who I am"],
  ["experience", "Where I've worked"],
  ["projects", "Selected work"],
  ["open <n>", "Fly into project n"],
  ["stack", "Tools I use"],
  ["education", "Degrees, certificates, languages"],
  ["contact", "Write me a message"],
  ["email", "Copy my email address"],
  ["socials", "Find me elsewhere"],
  ["sound on|off", "Toggle UI sounds"],
  ["clear", "Clear the screen"],
] as const;

const QUICK_COMMANDS = ["help", "about", "experience", "projects", "contact"];

const SKILL_GROUPS: SkillGroup[] = ["Frontend", "Backend", "DevOps"];

const Cmd = ({ children }: { children: ReactNode }) => <span className="text-accent">{children}</span>;

const ExternalLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className="text-zinc-100 underline decoration-zinc-600 underline-offset-4 transition-colors hover:decoration-accent"
  >
    {children}
  </a>
);

/** Handle used in the prompt and welcome banner, e.g. "shahan". */
const HANDLE = site.name.split(" ")[0].toLowerCase();

const WELCOME: Line[] = [
  { id: 0, tone: "muted", content: `${HANDLE}-os · interactive contact terminal` },
  {
    id: 1,
    tone: "output",
    content: (
      <>
        Type <Cmd>help</Cmd> to see what this can do, or <Cmd>contact</Cmd> to say hello.
      </>
    ),
  },
];

/** Feeds the 3D portal: every keystroke charges it. */
const energize = (amount: number) => {
  transient.portal.energy = Math.min(transient.portal.energy + amount, 1.6);
};

/** Loose shape check (something@domain.tld), linear time. */
const isEmail = (text: string) => {
  const at = text.indexOf("@");
  return at > 0 && text.lastIndexOf(".") > at + 1 && !text.endsWith(".") && !/\s/.test(text);
};

const mailto = (subject: string, body = "") =>
  `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

export function Terminal() {
  const lenis = useLenis();
  const openProject = useStore((s) => s.openProject);
  const setSound = useStore((s) => s.setSound);

  const [lines, setLines] = useState<Line[]>(WELCOME);
  const [value, setValue] = useState("");
  const [flow, setFlow] = useState<ContactFlow | null>(null);
  const history = useRef<string[]>([]);
  const historyCursor = useRef(-1);
  const nextId = useRef(WELCOME.length);
  const input = useRef<HTMLInputElement>(null);
  const screen = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (screen.current) screen.current.scrollTop = screen.current.scrollHeight;
  }, [lines]);

  const print = (...entries: Entry[]) =>
    setLines((previous) => [...previous, ...entries.map((entry) => ({ ...entry, id: nextId.current++ }))]);

  const continueFlow = (current: ContactFlow, text: string) => {
    print({ tone: "input", content: text, prompt: `${current.step} ›` });
    if (text.toLowerCase() === "cancel") {
      setFlow(null);
      return print({ tone: "muted", content: "Cancelled." });
    }
    if (current.step === "name") {
      if (!text) return print({ tone: "error", content: "A name helps. What should I call you?" });
      setFlow({ ...current, step: "email", name: text });
      return print({ tone: "output", content: `Nice to meet you, ${text}. What's your email?` });
    }
    if (current.step === "email") {
      if (!isEmail(text)) return print({ tone: "error", content: "That doesn't look like an email address." });
      setFlow({ ...current, step: "message", email: text });
      return print({ tone: "output", content: "And what's on your mind?" });
    }
    if (!text) return print({ tone: "error", content: "Write a line or two first." });
    setFlow(null);
    energize(1.2);
    playSound("whoosh");
    print({ tone: "accent", content: "Message composed. Opening your mail client…" });
    window.location.assign(mailto(`Portfolio message from ${current.name}`, `${text}\n\n— ${current.name} (${current.email})`));
  };

  const runCommand = (text: string) => {
    print({ tone: "input", content: text });
    if (!text) return;
    const [command, ...args] = text.split(/\s+/);

    switch (command.toLowerCase()) {
      case "help":
        return print(
          ...COMMANDS.map(([name, summary]) => ({
            tone: "output" as const,
            content: (
              <>
                <span className="inline-block w-28 text-accent">{name}</span>
                <span className="text-zinc-400">{summary}</span>
              </>
            ),
          })),
        );
      case "about":
      case "whoami":
        return print(
          { tone: "output", content: `${site.name}: ${site.role} at ${experience[0].company}.` },
          { tone: "output", content: site.intro },
          { tone: "muted", content: `${site.location} · ${yearsOfExperience(new Date())}+ years of experience` },
        );
      case "experience":
      case "exp":
      case "career":
        return print(
          ...experience.map((role) => ({
            tone: "output" as const,
            content: (
              <>
                <span className="inline-block w-24 text-zinc-500">
                  {role.start.slice(0, 4)}–{role.end ? role.end.slice(0, 4) : "now"}
                </span>
                {role.title} <span className="text-zinc-500">· {role.company}</span>
              </>
            ),
          })),
          ...experience.flatMap((role) =>
            (role.honors ?? []).map((honor) => ({
              tone: "accent" as const,
              content: `★ ${honor.title}, ${role.company} · ${formatMonth(honor.date)}`,
            })),
          ),
          { tone: "muted", content: <>Scroll to the Experience section to travel the timeline.</> },
        );
      case "projects":
      case "work":
        return print(
          ...projects.map((project, i) => ({
            tone: "output" as const,
            content: (
              <>
                <Cmd>{pad(i + 1)}</Cmd> {project.title} <span className="text-zinc-500">· {project.category}</span>
              </>
            ),
          })),
          { tone: "muted", content: <>Type <Cmd>open 1</Cmd> to fly into a project.</> },
        );
      case "open": {
        const index = Number(args[0]) - 1;
        if (!projects[index]) return print({ tone: "error", content: `usage: open <1-${projects.length}>` });
        print({ tone: "accent", content: `Flying to ${projects[index].title}…` });
        energize(0.8);
        // Walk the gallery to that project first, then fly into its showcase.
        if (lenis) lenis.scrollTo(projectScrollY(index) ?? "#work", { duration: 1.8, onComplete: () => openProject(index) });
        else openProject(index);
        return;
      }
      case "stack":
      case "skills":
        return print(
          ...SKILL_GROUPS.map((group) => ({
            tone: "output" as const,
            content: (
              <>
                <span className="inline-block w-24 text-zinc-500">{group}</span>
                {skills
                  .filter((skill) => skill.group === group)
                  .map((skill) => skill.name)
                  .join(" · ")}
              </>
            ),
          })),
          {
            tone: "output",
            content: (
              <>
                <span className="inline-block w-24 text-zinc-500">Practices</span>
                {practices.join(" · ")}
              </>
            ),
          },
          { tone: "muted", content: softSkills.join(" · ") },
        );
      case "education":
      case "edu":
        return print(
          ...education.map((study) => ({
            tone: "output" as const,
            content: (
              <>
                {study.start !== undefined && study.end !== undefined && (
                  <span className="inline-block w-24 text-zinc-500">
                    {study.start}–{String(study.end).slice(2)}
                  </span>
                )}
                {study.qualification}{" "}
                <span className="text-zinc-500">
                  · {[study.school, study.board, study.result].filter(Boolean).join(" · ")}
                </span>
              </>
            ),
          })),
          ...certifications.map((certificate) => ({
            tone: "output" as const,
            content: (
              <>
                {certificate.date && (
                  <span className="inline-block w-24 text-zinc-500">{formatMonth(certificate.date)}</span>
                )}
                {certificate.title}
                {(certificate.issuer || certificate.platform || certificate.credentialId) && (
                  <span className="text-zinc-500">
                    {" · "}
                    {[certificate.issuer, certificate.platform, certificate.credentialId && `ID ${certificate.credentialId}`]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                )}
              </>
            ),
          })),
          {
            tone: "muted",
            content: languages
              .map((language) => `${language.name} (${language.level}${"note" in language ? `, ${language.note}` : ""})`)
              .join(" · "),
          },
        );
      case "contact":
        setFlow({ step: "name", name: "", email: "" });
        return print(
          { tone: "output", content: "Let's do it. What's your name?" },
          { tone: "muted", content: <>Type <Cmd>cancel</Cmd> at any point to stop.</> },
        );
      case "email":
        navigator.clipboard?.writeText(site.email).then(
          () => print({ tone: "accent", content: `Copied ${site.email} to your clipboard.` }),
          () => print({ tone: "output", content: site.email }),
        );
        return;
      case "socials":
        return print(
          ...site.socials.map((social) => ({
            tone: "output" as const,
            content: <ExternalLink href={social.href}>{social.label}</ExternalLink>,
          })),
        );
      case "sound": {
        const on = args[0] ? args[0] === "on" : !useStore.getState().sound;
        setSound(on);
        if (on) playSound("click");
        return print({ tone: "output", content: `Sound ${on ? "on" : "off"}.` });
      }
      case "clear":
        return setLines([]);
      case "echo":
        return print({ tone: "output", content: args.join(" ") });
      case "sudo":
        energize(2);
        playSound("whoosh");
        print({ tone: "accent", content: "Permission granted. Portal overcharged." });
        setTimeout(() => window.location.assign(mailto("Let's work together")), 900);
        return;
      default:
        return print({ tone: "error", content: `command not found: ${command}. Try 'help'.` });
    }
  };

  const submit = (event?: SubmitEvent<HTMLFormElement>) => {
    event?.preventDefault();
    const text = value.trim();
    setValue("");
    historyCursor.current = -1;
    energize(0.5);
    playSound("click");
    if (flow) return continueFlow(flow, text);
    if (text) history.current.unshift(text);
    runCommand(text);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key.length === 1 || event.key === "Backspace") {
      energize(0.07);
      playSound("key");
    }
    if (event.ctrlKey && event.key === "c") {
      event.preventDefault();
      print({ tone: "input", content: `${value}^C`, prompt: flow ? `${flow.step} ›` : undefined });
      setFlow(null);
      setValue("");
    } else if (event.ctrlKey && event.key === "l") {
      event.preventDefault();
      setLines([]);
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      const step = event.key === "ArrowUp" ? 1 : -1;
      const next = Math.min(Math.max(historyCursor.current + step, -1), history.current.length - 1);
      historyCursor.current = next;
      setValue(next === -1 ? "" : history.current[next]);
    }
  };

  const runQuick = (command: string) => {
    if (flow) setFlow(null);
    energize(0.5);
    playSound("click");
    runCommand(command);
    input.current?.focus({ preventScroll: true });
  };

  return (
    <div className="pointer-events-auto">
      <div
        className="overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-950/70 shadow-2xl shadow-black/40 backdrop-blur-xl"
        onClick={() => input.current?.focus({ preventScroll: true })}
      >
        <div className="flex items-center gap-2 border-b border-zinc-800/80 px-4 py-3">
          <span className="size-2.5 rounded-full bg-zinc-700" />
          <span className="size-2.5 rounded-full bg-zinc-700" />
          <span className="size-2.5 rounded-full bg-accent/80" />
          <span className="ml-3 font-mono text-[11px] tracking-wider text-zinc-500">
            guest@{HANDLE} — zsh
          </span>
        </div>
        <div
          ref={screen}
          data-lenis-prevent
          role="log"
          aria-live="polite"
          className="h-72 overflow-y-auto px-4 py-4 font-mono text-[13px] leading-relaxed md:h-80"
        >
          {lines.map((line) => (
            <div key={line.id} className={cn("whitespace-pre-wrap wrap-break-word", TONES[line.tone])}>
              {line.tone === "input" && (
                <span aria-hidden className="mr-2 select-none">
                  {line.prompt ? (
                    <span className="text-accent">{line.prompt}</span>
                  ) : (
                    <>
                      <span className="text-accent">➜</span> <span className="text-zinc-500">~</span>
                    </>
                  )}
                </span>
              )}
              {line.content}
            </div>
          ))}
          <form onSubmit={submit} className="flex items-center gap-2">
            <label htmlFor="terminal-input" className="shrink-0 select-none">
              <span aria-hidden>
                {flow ? (
                  <span className="text-accent">{flow.step} ›</span>
                ) : (
                  <>
                    <span className="text-accent">➜</span> <span className="text-zinc-500">~</span>
                  </>
                )}
              </span>
              <span className="sr-only">{flow ? `Your ${flow.step}` : "Terminal command"}</span>
            </label>
            <input
              ref={input}
              id="terminal-input"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              onKeyDown={onKeyDown}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="send"
              className="min-w-0 flex-1 bg-transparent text-zinc-100 caret-accent outline-none"
            />
          </form>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {QUICK_COMMANDS.map((command) => (
          <button
            key={command}
            type="button"
            onClick={() => runQuick(command)}
            className="rounded-full border border-zinc-800 bg-zinc-950/50 px-3 py-1.5 font-mono text-[11px] text-zinc-400 backdrop-blur-md transition-colors hover:border-zinc-600 hover:text-zinc-100"
          >
            <span className="text-accent">$</span> {command}
          </button>
        ))}
      </div>
    </div>
  );
}
