import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";
import { Perms } from "src/enums/permissions.enum";

/** Account of a person using the system */
@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id!: number;

  /** Login of the account */
  @Column({ unique: true })
  email!: string;

  /** Salted bcrypt hash, never the plain password */
  @Column()
  password!: string;

  /** Role of the account; registration always gives the lowest one (WF-03) */
  @Column({ default: Perms.U })
  permissions!: Perms;
}
