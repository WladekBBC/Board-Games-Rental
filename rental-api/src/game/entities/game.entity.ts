import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";

/** Board game in the catalogue (WF-01) */
@Entity()
export class Game {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  title!: string;

  @Column({ length: 500 })
  description!: string;

  @Column()
  category!: string;

  /** Address of the cover image */
  @Column()
  imageUrl!: string;

  /** Number of copies owned by the organisation (changed by Admin, WF-05) */
  @Column()
  amount!: number;

  /** Number of copies available now, 0 <= quantity <= amount */
  @Column()
  quantity!: number;

  /** Recommended age of players, e.g. "10+" */
  @Column({ nullable: true })
  ages!: string;

  /** Playing time, e.g. "60 min" */
  @Column({ nullable: true })
  time!: string;

  /** Number of players, e.g. "3-4" */
  @Column({ nullable: true })
  players!: string;
}
