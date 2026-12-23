import { Perms } from "@/interfaces/perms";
import { translations } from "@/lib/i18n/translations";

type TranslationKey = keyof typeof translations.pl;

/** One link of the main navigation */
export type NavItem = {
  href: string;
  /** Key of the label in the translations */
  label: TranslationKey;
  /** Roles that see the link */
  roles: Perms[];
};

/**
 * Links of the navigation bar and the mobile menu.
 * The same roles are enforced for direct entry by src/middleware.ts.
 */
export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "home", roles: [Perms.U, Perms.R, Perms.A] },
  { href: "/rentals", label: "rentals", roles: [Perms.R, Perms.A] },
  { href: "/games", label: "games", roles: [Perms.A] },
  { href: "/users", label: "users", roles: [Perms.A] },
];

/**
 * Links visible for a role
 * @param {Perms} role - role of the logged user
 * @returns {NavItem[]} allowed links
 */
export const navItemsFor = (role: Perms): NavItem[] =>
  NAV_ITEMS.filter((item) => item.roles.includes(role));
