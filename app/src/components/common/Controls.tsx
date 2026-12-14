import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";

export function Button({ tone = "secondary", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: "secondary" | "primary" | "ghost";
}) {
  return <button type="button" className={`btn ${tone} ${className}`} {...props} />;
}

export function Field({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <label>{label}<input {...props} /></label>;
}

export function Status({ children, tone = "" }: { children: ReactNode; tone?: "warm" | "flower" | "" }) {
  return <span className={`status ${tone}`}>{children}</span>;
}
