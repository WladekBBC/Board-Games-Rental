import Link from "next/link";
import { usePathname } from "next/navigation";

type RouterLinkProps = {
  link: string;
  text: string;
};

/**
 * Link of the desktop navigation bar, underlined when its page is open
 * @param {RouterLinkProps} props - target and label
 * @returns {JSX.Element} link
 */
export const RouterLink = ({ link, text }: RouterLinkProps) => {
  const active = usePathname() === link;

  return (
    <Link
      href={link}
      aria-current={active ? "page" : undefined}
      className={`inline-flex items-center border-b-2 px-1 pt-1 text-sm font-medium ${
        active
          ? "border-blue-500 text-gray-900 dark:text-white"
          : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
      }`}
    >
      {text}
    </Link>
  );
};
