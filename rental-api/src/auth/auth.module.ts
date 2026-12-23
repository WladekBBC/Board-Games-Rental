import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { UserModule } from "src/user/user.module";
import { appEnv } from "src/config/env";

/**
 * Authentication. JwtModule is registered as global, so the guards
 * and the WebSocket gateways can verify tokens without importing it.
 */
@Module({
  imports: [
    UserModule,
    JwtModule.register({
      global: true,
      secret: appEnv.jwtSecret,
      signOptions: { expiresIn: appEnv.jwtExpiresIn },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
