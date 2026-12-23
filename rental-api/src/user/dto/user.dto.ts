import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MinLength,
} from "class-validator";
import { Perms } from "src/enums/permissions.enum";

/** Data needed to save a new account (password already hashed) */
export class CreateUserDto {
  @IsEmail()
  readonly email!: string;

  @IsString()
  @MinLength(6)
  readonly password!: string;

  @IsOptional()
  @IsEnum(Perms)
  readonly permissions?: Perms;
}

/** Changes of an account made by the administrator (WF-10) */
export class UpdateUserDto {
  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @MinLength(6)
  password?: string;

  @IsOptional()
  @IsEnum(Perms)
  permissions?: Perms;
}

/** Account as returned by the API - without the password hash */
export interface UserView {
  id: number;
  email: string;
  permissions: Perms;
}
