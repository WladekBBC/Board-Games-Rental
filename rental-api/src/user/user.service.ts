import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import * as bcrypt from "bcrypt";
import { User } from "./entities/user.entity";
import { CreateUserDto, UpdateUserDto, UserView } from "./dto/user.dto";
import { Perms } from "src/enums/permissions.enum";
import { appEnv } from "src/config/env";

/** Cost factor of bcrypt used for every stored password (WN-02) */
export const BCRYPT_ROUNDS = 10;

/** Columns returned to the client - the password hash never leaves the API */
const PUBLIC_COLUMNS: (keyof User)[] = ["id", "email", "permissions"];

@Injectable()
export class UserService implements OnModuleInit {
  private readonly logger = new Logger(UserService.name);

  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
  ) {}

  /** Creates the bootstrap administrator when the application starts */
  async onModuleInit(): Promise<void> {
    await this.createAdminIfNotExists();
  }

  /**
   * Hashes a plain text password
   * @param password - password typed by the user
   * @returns salted bcrypt hash
   */
  hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, BCRYPT_ROUNDS);
  }

  /**
   * Saves a new account. The password must already be hashed.
   * @param data - e-mail, password hash and optional role
   * @returns saved account
   */
  create(data: CreateUserDto): Promise<User> {
    return this.users.save(this.users.create(data));
  }

  /**
   * Finds an account together with its password hash (used only to log in)
   * @param email - e-mail of the account
   * @returns account or null
   */
  findByEmail(email: string): Promise<User | null> {
    return this.users.findOneBy({ email });
  }

  /**
   * Lists all accounts for the administrator panel (WF-10)
   * @returns accounts without password hashes, sorted by e-mail
   */
  findAll(): Promise<UserView[]> {
    return this.users.find({
      select: PUBLIC_COLUMNS,
      order: { email: "ASC" },
    });
  }

  /**
   * Returns one account without its password hash
   * @param id - id of the account
   * @returns account
   * @throws NotFoundException when the account does not exist
   */
  async findById(id: number): Promise<UserView> {
    const user = await this.users.findOne({
      select: PUBLIC_COLUMNS,
      where: { id },
    });
    if (!user) throw new NotFoundException("User not found");
    return user;
  }

  /**
   * Changes e-mail, password or role of an account (WF-10).
   * A new password is hashed before it is stored.
   * @param id - id of the account
   * @param changes - fields to change
   * @returns account after the change
   */
  async update(id: number, changes: UpdateUserDto): Promise<UserView> {
    await this.findById(id);

    if (changes.email) {
      const owner = await this.findByEmail(changes.email);
      if (owner && owner.id !== id) {
        throw new ConflictException("E-mail is already used");
      }
    }

    const data: UpdateUserDto = { ...changes };
    if (data.password) {
      data.password = await this.hashPassword(data.password);
    }

    await this.users.update(id, data);
    return this.findById(id);
  }

  /**
   * Deletes an account. Its rentals stay in the history (SET NULL).
   * @param id - id of the account
   * @returns id of the deleted account
   */
  async remove(id: number): Promise<{ id: number }> {
    const result = await this.users.delete(id);
    if (!result.affected) throw new NotFoundException("User not found");
    return { id };
  }

  /**
   * Creates the administrator account from AD_EMAIL and AD_PASS
   * when such an account does not exist yet
   */
  async createAdminIfNotExists(): Promise<void> {
    const { adminEmail, adminPassword } = appEnv;
    if (!adminEmail || !adminPassword) {
      this.logger.warn("AD_EMAIL or AD_PASS not set - admin not created");
      return;
    }

    if (await this.findByEmail(adminEmail)) return;

    await this.create({
      email: adminEmail,
      password: await this.hashPassword(adminPassword),
      permissions: Perms.A,
    });
    this.logger.log(`Administrator account ${adminEmail} created`);
  }
}
