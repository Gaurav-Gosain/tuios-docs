import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";
import { BrandLockup } from "@/components/brand";
import { SupportLink } from "@/components/layout/support-link";
import { ThemeSwitch } from "@/components/site-themes/theme-switch";

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      // data-tilly-logo: three quick clicks bring Tilly in (site-keys.tsx).
      title: (
        <span data-tilly-logo="">
          <BrandLockup size={26} />
        </span>
      ),
      // On a narrow screen the nav links fold into the menu, so Support
      // stays in view here, beside the logo.
      children: <SupportLink className="ms-auto me-1 lg:hidden" compact />,
    },
    themeSwitch: { component: <ThemeSwitch /> },
    githubUrl: "https://github.com/Gaurav-Gosain/tuios",
    links: [
      {
        text: "Documentation",
        url: "/docs",
        active: "nested-url",
      },
      {
        text: "Learn",
        url: "/learn",
        active: "nested-url",
      },
      {
        text: "Blog",
        url: "/blog",
        active: "nested-url",
      },
      {
        text: "Releases",
        url: "/releases",
        active: "nested-url",
      },
      {
        text: "Gallery",
        url: "/gallery",
        active: "nested-url",
      },
      {
        type: "custom",
        secondary: true,
        children: <SupportLink />,
      },
    ],
  };
}
