import { IGame } from "./game";

/** Rental, as returned by the API and the /rentals namespace */
export interface IRental {
  id: number;
  /** Identifier of the borrower: album number, staff id or phone */
  index: string;
  rentedAt: Date;
  /** Empty while the game has not been returned */
  returnedAt: Date | null;
  game: IGame;
}
