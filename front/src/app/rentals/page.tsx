"use client";

import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { useLoading } from "@/contexts/LoadingContext";
import { useMessage } from "@/contexts/MessageContext";
import { useRentals } from "@/contexts/RentalsContext";
import { Perms } from "@/interfaces/perms";
import { SearchType } from "@/types/rentalContext";
import { SearchBar } from "@/components/Helpers/SearchBar";
import { Spinner } from "@/components/Messages/Spinner";
import { RentalForm } from "@/components/Rental/RentalForm";
import { RentalList } from "@/components/Rental/RentalList";

const STAFF: Perms[] = [Perms.R, Perms.A];

/**
 * Rental desk for RWSS and Admin (WF-07): form for a new rental,
 * search and the table of all rentals updated in real time.
 * Other roles are redirected by the middleware; until the session is
 * known a spinner is shown.
 * @returns {JSX.Element} rentals page
 */
export default function RentalsPage() {
  const { permissions } = useAuth();
  const { loading } = useLoading();
  const { showError, showSuccess } = useMessage();
  const { language } = useLang();
  const {
    searchQuery,
    setSearchQuery,
    searchType,
    setSearchType,
    filteredAndSortedRentals,
  } = useRentals();

  if (loading || !STAFF.includes(permissions)) return <Spinner />;

  const placeholders: Record<SearchType, string> = {
    index: language.searchByIndex,
    title: language.searchByTitle,
    date: language.searchByDate,
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="mb-8 text-3xl font-bold">{language.manageRent}</h1>

      <section className="mb-8 rounded-lg bg-white p-6 shadow-md dark:bg-gray-800">
        <h2 className="mb-4 text-xl font-semibold">{language.addRent}</h2>
        <RentalForm handleError={showError} handleSuccess={showSuccess} />
      </section>

      <SearchBar
        options={[
          { value: "title", label: language.searchByTitle },
          { value: "index", label: language.searchByIndex },
          { value: "date", label: language.searchByDate },
        ]}
        value={searchQuery}
        onValueChange={setSearchQuery}
        selected={searchType}
        onSelectChange={(value) => setSearchType(value as SearchType)}
        placeholder={placeholders[searchType]}
        className="mb-4"
      />

      <div className="overflow-x-auto rounded-lg bg-white shadow-md dark:bg-gray-800">
        <RentalList
          rentals={filteredAndSortedRentals}
          handleError={showError}
          handleSuccess={showSuccess}
        />
      </div>
    </div>
  );
}
