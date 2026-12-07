import { forwardRef, type ComponentPropsWithoutRef } from "react";
import { useLocation } from "wouter";

export const SectionLink = forwardRef<HTMLAnchorElement, ComponentPropsWithoutRef<"a">>(
  function SectionLink({ href, onClick, ...props }, ref) {
    const [pathname, navigate] = useLocation();
    const linkHref = pathname === "/" && href && href.startsWith("/#") ? href.slice(1) : href;

    return (
      <a
        {...props}
        ref={ref}
        href={linkHref}
        onClick={(event) => {
          onClick?.(event);
          if (
            pathname === "/" || !href?.startsWith("/#") || event.defaultPrevented ||
            event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey
          ) return;

          event.preventDefault();
          navigate(href);
        }}
      />
    );
  },
);
