import { Controller, Get, Param, Req, UseGuards } from "@nestjs/common";
import { Request } from "express";
import { RentalService } from "./rental.service";
import { Permission } from "src/decorators/permissions.decorator";
import { AuthGuard } from "src/guards/auth.guard";
import { Perms } from "src/enums/permissions.enum";

@UseGuards(AuthGuard)
@Permission([Perms.A, Perms.R])
@Controller("rental")
export class RentalController {
  constructor(private readonly rentalService: RentalService) {}

  @Get("/")
  findAll() {
    return this.rentalService.findAll();
  }

  /**
   * Rentals of the logged user (e.g. created automatically from the queue)
   * @param req - request with the JWT payload set by the guards
   * @returns rentals of the user
   */
  @Permission([Perms.U, Perms.R, Perms.A])
  @Get("/mine")
  findMine(@Req() req: Request) {
    return this.rentalService.findByUser(req.user!.id);
  }

  @Get("/:id")
  findOne(@Param("id") id: number) {
    return this.rentalService.findOne(id);
  }

  @Get("/history/:id")
  findHistory(@Param("id") gameId: number) {
    return this.rentalService.findByGame(gameId);
  }
}
