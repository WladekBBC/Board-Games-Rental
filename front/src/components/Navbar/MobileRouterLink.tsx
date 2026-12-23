import Link from "next/link";
import { usePathname } from "next/navigation";

type MobileRouterLinkProps = {
  link: string;
  text: string;
  /** Called after a click, used to close the menu */
  onClick?: () => void;
};

/**
 * Link of the mobile menu, highlighted when its page is open
 * @param {MobileRouterLinkProps} props - target, label and click handler
 * @returns {JSX.Element} link
 */
export const MobileRouterLink = ({
  link,
  text,
  onClick,
}: MobileRouterLinkProps) => {
  const active = usePathname() === link;

  return (
    <Link
      href={link}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`block rounded-md px-3 py-2 text-base font-medium transition-colors duration-200 ${
        active
          ? "bg-blue-600 text-white"
          : "bg-white text-gray-900 hover:bg-gray-100 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700"
      }`}
    >
      {text}
    </Link>
  );
};
