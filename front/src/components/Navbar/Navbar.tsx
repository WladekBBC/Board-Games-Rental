"use client";

import Link from "next/link";
import { Disclosure, DisclosureButton } from "@headlessui/react";
import { Bars3Icon, XMarkIcon } from "@heroicons/react/24/outline";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { MobileNav } from "./MobileNavbar";
import { RouterLink } from "./RouterLink";
import { UiNavElements } from "./UiNavElements";
import { navItemsFor } from "./NavItems";

/**
 * Main navigation bar. From 950 px the links are shown in the bar,
 * below that width in the drop-down menu (MobileNav).
 * Only links allowed for the role of the user are shown (navItems.ts).
 * @returns {JSX.Element} navigation bar
 */
export function Navbar() {
  const { user, permissions } = useAuth();
  const { language } = useLang();
  const items = user ? navItemsFor(permissions) : [];

  return (
    <Disclosure
      as="nav"
      className="sticky top-0 z-50 bg-white dark:bg-gray-800"
    >
      {({ open, close }) => (
        <>
          <div className="mx-auto w-full max-w-7xl px-2 min-[950px]:px-6 lg:px-8">
            <div className="relative flex h-16 w-full items-center justify-between">
              <div className="absolute inset-y-0 left-0 flex items-center min-[950px]:hidden">
                <DisclosureButton className="inline-flex items-center justify-center rounded-md p-2 text-gray-400 hover:bg-gray-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white">
                  <span className="sr-only">{language.mainMenu}</span>
                  {open ? (
                    <XMarkIcon className="h-6 w-6" aria-hidden="true" />
                  ) : (
                    <Bars3Icon className="h-6 w-6" aria-hidden="true" />
                  )}
                </DisclosureButton>
              </div>

              <div className="flex flex-1 items-center justify-center min-[950px]:items-stretch min-[950px]:justify-start">
                <Link
                  href="/"
                  className="flex flex-shrink-0 items-center text-xl font-bold text-gray-900 dark:text-white"
                >
                  Board Game Rental
                </Link>
                <div className="hidden min-[950px]:ml-6 min-[950px]:flex min-[950px]:space-x-4">
                  {items.map((item) => (
                    <RouterLink
                      key={item.href}
                      link={item.href}
                      text={language[item.label]}
                    />
                  ))}
                </div>
              </div>

              <div className="absolute inset-y-0 right-0 flex items-center">
                <UiNavElements />
              </div>
            </div>
          </div>

          <MobileNav onLinkClick={close} />
        </>
      )}
    </Disclosure>
  );
}
