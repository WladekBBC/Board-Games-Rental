import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { AuthService } from "./auth.service";
import { LoginDto, RegisterDto } from "./dto/auth.dto";
import { AuthGuard } from "src/guards/auth.guard";
import { Permission } from "src/decorators/permissions.decorator";
import { Perms } from "src/enums/permissions.enum";
import { UserService } from "src/user/user.service";
import { UpdateUserDto } from "src/user/dto/user.dto";

/**
 * Login, registration and account management of the administrator panel.
 * Login and registration are public; the remaining endpoints need Admin.
 */
@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly users: UserService,
  ) {}

  /** Logs a user in and returns a JWT (WF-02) */
  @Post("login")
  @HttpCode(HttpStatus.OK)
  login(@Body() credentials: LoginDto) {
    return this.auth.signIn(credentials);
  }

  /** Creates an account with the User role and returns a JWT (WF-03) */
  @Post("register")
  @HttpCode(HttpStatus.CREATED)
  register(@Body() data: RegisterDto) {
    return this.auth.register(data);
  }

  /** Lists all accounts (WF-10) */
  @Get("users")
  @UseGuards(AuthGuard)
  @Permission([Perms.A])
  listUsers() {
    return this.users.findAll();
  }

  /** Returns one account (WF-10) */
  @Get("user/:id")
  @UseGuards(AuthGuard)
  @Permission([Perms.A])
  getUser(@Param("id", ParseIntPipe) id: number) {
    return this.users.findById(id);
  }

  /** Changes e-mail, password or role of an account (WF-10) */
  @Patch("update/:id")
  @UseGuards(AuthGuard)
  @Permission([Perms.A])
  updateUser(
    @Param("id", ParseIntPipe) id: number,
    @Body() changes: UpdateUserDto,
  ) {
    return this.users.update(id, changes);
  }

  /** Deletes an account (WF-10) */
  @Delete("delete/:id")
  @UseGuards(AuthGuard)
  @Permission([Perms.A])
  deleteUser(@Param("id", ParseIntPipe) id: number) {
    return this.users.remove(id);
  }
}
