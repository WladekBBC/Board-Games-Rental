import { BadRequestException, Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";
import { LoginDto, RegisterDto, TokenResponse } from "./dto/auth.dto";
import { UserService } from "src/user/user.service";
import { User } from "src/user/entities/user.entity";
import { JwtPayload } from "src/types/jwt-payload";
import { appEnv } from "src/config/env";

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UserService,
    private readonly jwt: JwtService,
  ) {}

  /**
   * Logs a user in (WF-02). The same error is returned for an unknown
   * e-mail and a wrong password, so the response does not reveal
   * which accounts exist.
   * @param credentials - e-mail and password
   * @returns signed JWT
   */
  async signIn(credentials: LoginDto): Promise<TokenResponse> {
    const user = await this.users.findByEmail(credentials.email);
    const valid =
      user !== null &&
      (await bcrypt.compare(credentials.password, user.password));

    if (!valid) throw new BadRequestException("Invalid credentials");
    return this.issueToken(user);
  }

  /**
   * Registers a new account (WF-03). The role is not taken from the
   * request, so every new account gets the default role User.
   * @param data - e-mail and password
   * @returns signed JWT of the new account
   */
  async register(data: RegisterDto): Promise<TokenResponse> {
    if (await this.users.findByEmail(data.email)) {
      throw new BadRequestException("E-mail is already registered");
    }

    const user = await this.users.create({
      email: data.email,
      password: await this.users.hashPassword(data.password),
    });
    return this.issueToken(user);
  }

  /**
   * Signs a token with the data needed by guards and the client
   * @param user - logged account
   * @returns token response
   */
  private issueToken(user: User): TokenResponse {
    const payload: JwtPayload = {
      id: user.id,
      email: user.email,
      permissions: user.permissions,
    };
    return {
      token: this.jwt.sign(payload, {
        secret: appEnv.jwtSecret,
        expiresIn: appEnv.jwtExpiresIn,
      }),
    };
  }
}
