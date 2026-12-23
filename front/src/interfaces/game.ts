/** Game of the catalogue, as returned by GET /games */
export interface IGame {
  id: number;
  title: string;
  description: string;
  imageUrl: string;
  category: string;
  /** Copies owned by the organisation */
  amount: number;
  /** Copies available now (0 <= quantity <= amount) */
  quantity: number;
  ages?: string;
  time?: string;
  players?: string;
}
