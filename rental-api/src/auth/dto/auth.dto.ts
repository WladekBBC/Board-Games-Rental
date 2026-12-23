import { IsEmail, IsString, MinLength } from "class-validator";

/** Credentials sent by the login form (WF-02) */
export class LoginDto {
  @IsEmail()
  readonly email!: string;

  @IsString()
  @MinLength(6)
  readonly password!: string;
}

/** Data of the registration form (WF-03); the role cannot be chosen */
export class RegisterDto {
  @IsEmail()
  readonly email!: string;

  @IsString()
  @MinLength(6)
  readonly password!: string;
}

/** Response of login and registration */
export interface TokenResponse {
  token: string;
}
