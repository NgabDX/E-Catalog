import React from "react";
import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
}

export function Breadcrumbs({ items }: BreadcrumbsProps) {
  return (
    <nav className="flex items-center text-xs text-ink-subtle space-x-1 py-3 overflow-x-auto">
      <Link
        href="/"
        className="flex items-center hover:text-ink transition hover:underline"
      >
        <Home className="w-3.5 h-3.5 mr-1" />
        Beranda
      </Link>
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        return (
          <React.Fragment key={index}>
            <ChevronRight className="w-3 h-3 text-ink-subtle flex-shrink-0" />
            {item.href && !isLast ? (
              <Link
                href={item.href}
                className="hover:text-ink transition hover:underline whitespace-nowrap"
              >
                {item.label}
              </Link>
            ) : (
              <span className="text-ink font-medium truncate max-w-[200px]">
                {item.label}
              </span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
