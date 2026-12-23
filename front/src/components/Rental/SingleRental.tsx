import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useGames } from "@/contexts/GamesContext";
import { useLang } from "@/contexts/LanguageContext";
import { useRentals } from "@/contexts/RentalsContext";
import { Perms } from "@/interfaces/perms";
import { IRental } from "@/interfaces/rental";
import DeleteDialog from "../Helpers/DeleteDialog";

type SingleRentalProps = {
  rental: IRental;
  handleError: (message: string) => void;
  handleSuccess: (message: string) => void;
};

/**
 * Formats a date with the hour, as required by WF-07
 * @param {Date | string} value - date from the API
 * @returns {string} local date and time
 */
export const formatDateTime = (value: Date | string): string =>
  new Date(value).toLocaleString(undefined, {
    dateStyle: "short",
    timeStyle: "short",
  });

/**
 * One row of the rental table.
 * RWSS and Admin can register a return; only Admin can delete a record,
 * after confirming it in a dialog.
 * @param {SingleRentalProps} props - rental and message handlers
 * @returns {JSX.Element} table row
 */
export const SingleRental = ({
  rental,
  handleError,
  handleSuccess,
}: SingleRentalProps) => {
  const { rentalAction } = useRentals();
  const { games } = useGames();
  const { language } = useLang();
  const { permissions } = useAuth();
  const [processing, setProcessing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const title =
    games.find((g) => g.id === rental.game.id)?.title ??
    rental.game.title ??
    language.unknownGame;

  const run = (
    action: "return" | "delete",
    successMessage: string,
    errorMessage: string,
  ) => {
    setProcessing(true);
    rentalAction(
      action,
      { id: rental.id },
      () => {
        setProcessing(false);
        setConfirmDelete(false);
        handleSuccess(successMessage);
      },
      (err: Error) => {
        setProcessing(false);
        const known = err.cause === 400 || err.cause === 403;
        handleError(known ? errorMessage : language.serverError);
      },
    );
  };

  return (
    <tr className="hover:bg-gray-50 dark:hover:bg-gray-700">
      <td className="max-w-[120px] truncate px-2 py-4 align-top sm:px-6">
        {rental.index}
      </td>
      <td className="max-w-[180px] truncate px-2 py-4 align-top sm:px-6">
        {title}
      </td>
      <td className="hidden px-2 py-4 align-top sm:table-cell sm:px-6">
        {formatDateTime(rental.rentedAt)}
      </td>
      <td className="hidden px-2 py-4 align-top sm:px-6 md:table-cell">
        {rental.returnedAt ? formatDateTime(rental.returnedAt) : "-"}
      </td>
      <td className="space-x-2 px-2 py-4 text-right align-top sm:px-6">
        {!rental.returnedAt && (
          <button
            type="button"
            disabled={processing}
            onClick={() =>
              run("return", language.gameReturned, language.returnGameError)
            }
            className="mr-2 text-xs text-green-600 hover:text-green-900 disabled:opacity-50 dark:text-green-400 dark:hover:text-green-300 sm:text-sm"
          >
            {language.return}
          </button>
        )}
        {permissions === Perms.A && (
          <button
            type="button"
            disabled={processing}
            onClick={() => setConfirmDelete(true)}
            className="text-xs text-red-600 hover:text-red-900 disabled:opacity-50 dark:text-red-400 dark:hover:text-red-300 sm:text-sm"
          >
            {language.deleteGame}
          </button>
        )}
        <DeleteDialog
          isOpen={confirmDelete}
          onClose={() => setConfirmDelete(false)}
          onConfirm={() =>
            run("delete", language.deletedGame, language.deleteGameRentError)
          }
          title={language.deleteRentalTitle}
          description={language.deleteRentalConfirm}
          isProcessing={processing}
        />
      </td>
    </tr>
  );
};
