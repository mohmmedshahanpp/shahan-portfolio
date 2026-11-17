"use client";

import type { ReactNode } from "react";
import { Magnetic } from "./Magnetic";
import { ArrowIcon } from "./icons";
import { playSound } from "@/lib/audio";
import { cn } from "@/lib/cn";

type ButtonProps = {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  variant?: "primary" | "ghost";
  size?: "sm" | "md";
  arrow?: boolean;
  external?: boolean;
  className?: string;
};

const variants = {
  primary: "bg-zinc-100 text-zinc-950 hover:bg-white",
  ghost: "border border-zinc-800 bg-zinc-950/50 text-zinc-200 backdrop-blur-md hover:border-zinc-600 hover:text-white",
};

const sizes = { sm: "h-9 px-4 text-[13px]", md: "h-11 px-5 text-sm" };

/** Magnetic pill button. Renders a link when `href` is set. */
export function Button({
  children,
  href,
  onClick,
  variant = "primary",
  size = "md",
  arrow,
  external,
  className,
}: ButtonProps) {
  const classes = cn(
    "group pointer-events-auto inline-flex items-center gap-2 rounded-full font-medium tracking-tight transition-colors duration-300",
    variants[variant],
    sizes[size],
    className,
  );
  const handleClick = () => {
    playSound("click");
    onClick?.();
  };
  const content = (
    <>
      {children}
      {arrow && <ArrowIcon className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />}
    </>
  );

  return (
    <Magnetic>
      {href ? (
        <a
          href={href}
          onClick={handleClick}
          className={classes}
          {...(external && { target: "_blank", rel: "noopener noreferrer" })}
        >
          {content}
        </a>
      ) : (
        <button type="button" onClick={handleClick} className={classes}>
          {content}
        </button>
      )}
    </Magnetic>
  );
}
