import { useLang } from "@/contexts/LanguageContext";
import { useRentals } from "@/contexts/RentalsContext";
import { IRental } from "@/interfaces/rental";
import { SortConfig } from "@/types/rentalContext";
import { Spinner } from "../Messages/Spinner";
import { SingleRental } from "./SingleRental";

type RentalListProps = {
  rentals: IRental[];
  handleError: (message: string) => void;
  handleSuccess: (message: string) => void;
};

type SortKey = SortConfig["key"];

const HEADER_CLASSES =
  "px-2 py-3 text-left font-medium uppercase tracking-wider whitespace-nowrap text-gray-500 dark:text-gray-300 sm:px-6";

/** Number of table columns, used by the loading and empty rows */
const COLUMNS = 5;

/**
 * Table of rentals for RWSS and Admin (WF-07).
 * Columns with the borrower, title and rental date can be sorted.
 * @param {RentalListProps} props - rentals and message handlers
 * @returns {JSX.Element} table
 */
export const RentalList = ({
  rentals,
  handleError,
  handleSuccess,
}: RentalListProps) => {
  const { sortConfig, setSortConfig, loading } = useRentals();
  const { language } = useLang();

  const toggleSort = (key: SortKey) =>
    setSortConfig({
      key,
      direction:
        sortConfig.key === key && sortConfig.direction === "asc"
          ? "desc"
          : "asc",
    });

  const SortHeader = ({
    column,
    label,
    className = "",
  }: {
    column: SortKey;
    label: string;
    className?: string;
  }) => {
    const sorted = sortConfig.key === column;
    return (
      <th
        scope="col"
        aria-sort={
          sorted
            ? sortConfig.direction === "asc"
              ? "ascending"
              : "descending"
            : "none"
        }
        className={`${HEADER_CLASSES} ${className}`}
      >
        <button
          type="button"
          onClick={() => toggleSort(column)}
          className="uppercase"
        >
          {label} {sorted && (sortConfig.direction === "asc" ? "↑" : "↓")}
        </button>
      </th>
    );
  };

  return (
    <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-700">
      <thead className="bg-gray-50 dark:bg-gray-700">
        <tr>
          <SortHeader column="index" label={language.indexNumber} />
          <SortHeader column="title" label={language.gameTitle} />
          <SortHeader
            column="rentedAt"
            label={language.rentDate}
            className="hidden sm:table-cell"
          />
          <th scope="col" className={`${HEADER_CLASSES} hidden md:table-cell`}>
            {language.returnDate}
          </th>
          <th scope="col" className={`${HEADER_CLASSES} text-right`}>
            {language.actions}
          </th>
        </tr>
      </thead>

      <tbody className="divide-y divide-gray-200 bg-white dark:divide-gray-700 dark:bg-gray-800">
        {loading ? (
          <tr>
            <td colSpan={COLUMNS} className="py-6">
              <Spinner full={false} />
            </td>
          </tr>
        ) : rentals.length === 0 ? (
          <tr>
            <td
              colSpan={COLUMNS}
              className="py-6 text-center text-gray-500 dark:text-gray-400"
            >
              {language.noRentals}
            </td>
          </tr>
        ) : (
          rentals.map((rental) => (
            <SingleRental
              key={rental.id}
              rental={rental}
              handleError={handleError}
              handleSuccess={handleSuccess}
            />
          ))
        )}
      </tbody>
    </table>
  );
};
