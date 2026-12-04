import type { ReactNode } from "react";

interface ArabicTextProps {
  children: ReactNode;
  className?: string;
}

export function ArabicText({ children, className = "" }: ArabicTextProps) {
  return (
    <span className={`font-arabic ${className}`.trim()} dir="rtl" lang="ar">
      {children}
    </span>
  );
}
