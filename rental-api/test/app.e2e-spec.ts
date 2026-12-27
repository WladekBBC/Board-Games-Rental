import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { createConnection } from "mysql2/promise";
import * as request from "supertest";
import { io, Socket } from "socket.io-client";
import { AppModule } from "src/app.module";
import { appEnv } from "src/config/env";

/** Waits for one event on a socket */
const waitFor = <T>(socket: Socket, event: string, timeout = 5000) =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Timeout waiting for ${event}`)),
      timeout,
    );
    socket.once(event, (data: T) => {
      clearTimeout(timer);
      resolve(data);
    });
  });

/** Emits an event and waits for its status answer */
const call = <T = { status: number; position?: number }>(
  socket: Socket,
  event: string,
  data: unknown,
  statusEvent = `${event}Status`,
) => {
  const answer = waitFor<T>(socket, statusEvent);
  socket.emit(event, data);
  return answer;
};

describe("Board Games Rental API (e2e)", () => {
  let app: INestApplication;
  let url: string;
  const sockets: Socket[] = [];
  const tokens: Record<"admin" | "rwss" | "student", string> = {
    admin: "",
    rwss: "",
    student: "",
  };
  let gameId: number;

  const connect = (namespace: string, token?: string) =>
    new Promise<Socket>((resolve, reject) => {
      const socket = io(`${url}/${namespace}`, {
        transports: ["websocket"],
        auth: token ? { token } : {},
        reconnection: false,
      });
      sockets.push(socket);
      socket.once("connect", () => setTimeout(() => resolve(socket), 100));
      socket.once("connect_error", reject);
    });

  beforeAll(async () => {
    const db = await createConnection({
      host: appEnv.dbHost,
      port: appEnv.dbPort,
      user: appEnv.dbUser,
      password: appEnv.dbPass,
    });
    await db.query(`DROP DATABASE IF EXISTS \`${appEnv.dbName}\``);
    await db.query(`CREATE DATABASE \`${appEnv.dbName}\``);
    await db.end();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.listen(0);
    url = await app.getUrl();
    url = url.replace("[::1]", "127.0.0.1");
  });

  afterAll(async () => {
    sockets.forEach((s) => s.disconnect());
    await app.close();
  });

  describe("authentication and roles (WF-02, WF-03, WF-09, WF-10)", () => {
    it("registers a new user with the User role", async () => {
      const res = await request(app.getHttpServer())
        .post("/auth/register")
        .send({ email: "student@e2e.test", password: "student-pass" })
        .expect(201);
      tokens.student = (res.body as { token: string }).token;
      expect(tokens.student).toBeTruthy();
    });

    it("rejects a second account with the same e-mail", () =>
      request(app.getHttpServer())
        .post("/auth/register")
        .send({ email: "student@e2e.test", password: "other-pass" })
        .expect(400));

    it("rejects an invalid e-mail and a too short password", () =>
      request(app.getHttpServer())
        .post("/auth/register")
        .send({ email: "not-an-email", password: "123" })
        .expect(400));

    it("logs in the bootstrap administrator", async () => {
      const res = await request(app.getHttpServer())
        .post("/auth/login")
        .send({ email: "admin@e2e.test", password: "admin-pass" })
        .expect(200);
      tokens.admin = (res.body as { token: string }).token;
    });

    it("rejects a wrong password", () =>
      request(app.getHttpServer())
        .post("/auth/login")
        .send({ email: "admin@e2e.test", password: "wrong-pass" })
        .expect(400));

    it("lets only the admin list users", async () => {
      await request(app.getHttpServer()).get("/auth/users").expect(401);
      await request(app.getHttpServer())
        .get("/auth/users")
        .set("Authorization", tokens.student)
        .expect(403);
      const res = await request(app.getHttpServer())
        .get("/auth/users")
        .set("Authorization", tokens.admin)
        .expect(200);
      expect(res.body).toHaveLength(2);
      expect(res.body[0]).not.toHaveProperty("password");
    });

    it("lets the admin promote a user to RWSS", async () => {
      await request(app.getHttpServer())
        .post("/auth/register")
        .send({ email: "rwss@e2e.test", password: "rwss-pass" })
        .expect(201);
      const users = await request(app.getHttpServer())
        .get("/auth/users")
        .set("Authorization", tokens.admin);
      const rwss = (users.body as { id: number; email: string }[]).find(
        (u) => u.email === "rwss@e2e.test",
      )!;
      await request(app.getHttpServer())
        .patch(`/auth/update/${rwss.id}`)
        .set("Authorization", tokens.admin)
        .send({ permissions: "RWSS" })
        .expect(200);

      const res = await request(app.getHttpServer())
        .post("/auth/login")
        .send({ email: "rwss@e2e.test", password: "rwss-pass" })
        .expect(200);
      tokens.rwss = (res.body as { token: string }).token;
    });
  });

  describe("game catalogue (WF-01, WF-04, WF-05, WF-06, WF-08)", () => {
    const catan = {
      title: "Catan",
      description: "Build settlements and trade resources.",
      category: "Strategy",
      imageUrl: "https://example.com/catan.png",
      amount: 1,
      quantity: 1,
      players: "3-4",
    };

    it("allows only the admin to add a game", async () => {
      await request(app.getHttpServer()).post("/games").send(catan).expect(401);
      await request(app.getHttpServer())
        .post("/games")
        .set("Authorization", tokens.rwss)
        .send(catan)
        .expect(403);
      const res = await request(app.getHttpServer())
        .post("/games")
        .set("Authorization", tokens.admin)
        .send(catan)
        .expect(201);
      gameId = (res.body as { identifiers: { id: number }[] }).identifiers[0]
        .id;
    });

    it("returns 409 for a duplicate title", () =>
      request(app.getHttpServer())
        .post("/games")
        .set("Authorization", tokens.admin)
        .send(catan)
        .expect(409));

    it("rejects fields that are not part of the DTO", () =>
      request(app.getHttpServer())
        .post("/games")
        .set("Authorization", tokens.admin)
        .send({ ...catan, title: "Other", hacked: true })
        .expect(400));

    it("shows the catalogue to everybody and searches it", async () => {
      const all = await request(app.getHttpServer()).get("/games").expect(200);
      expect(all.body).toHaveLength(1);
      const byTitle = await request(app.getHttpServer())
        .get("/games?title=cat")
        .expect(200);
      expect(byTitle.body).toHaveLength(1);
      const byCategory = await request(app.getHttpServer())
        .get("/games?category=party")
        .expect(200);
      expect(byCategory.body).toHaveLength(0);
    });

    it("does not allow RWSS to edit or delete a game", async () => {
      await request(app.getHttpServer())
        .patch(`/games/${gameId}`)
        .set("Authorization", tokens.rwss)
        .send({ amount: 5 })
        .expect(403);
      await request(app.getHttpServer())
        .delete(`/games/${gameId}`)
        .set("Authorization", tokens.rwss)
        .expect(403);
    });
  });

  describe("rentals and FIFO queue over WebSocket (WF-07, WF-11)", () => {
    let staff: Socket;
    let student: Socket;
    let admin: Socket;
    let games: Socket;
    let rentalId: number;

    beforeAll(async () => {
      staff = await connect("rentals", tokens.rwss);
      student = await connect("rentals", tokens.student);
      admin = await connect("rentals", tokens.admin);
      games = await connect("games");
    });

    it("disconnects a rentals socket without a token", async () => {
      const anonymous = await connect("rentals");
      await new Promise((r) => setTimeout(r, 200));
      expect(anonymous.connected).toBe(false);
    });

    it("refuses a rental registered by a regular user", async () => {
      const res = await call(student, "add", {
        index: "123456",
        rentedAt: new Date(),
        game: { id: gameId },
      });
      expect(res.status).toBe(403);
    });

    it("registers a rental by RWSS and pushes the new stock to clients", async () => {
      const stock = waitFor<{ quantity: number }>(games, "gameQuantityChange");
      const created = waitFor<{ id: number }>(staff, "rentalCreated");
      let studentGotRental = false;
      student.once("rentalCreated", () => (studentGotRental = true));

      const res = await call(staff, "add", {
        index: "123456",
        rentedAt: new Date(),
        game: { id: gameId },
      });

      expect(res.status).toBe(200);
      expect((await stock).quantity).toBe(0);
      rentalId = (await created).id;
      await new Promise((r) => setTimeout(r, 200));
      expect(studentGotRental).toBe(false);
    });

    it("refuses a second rental when no copy is left", async () => {
      const res = await call(staff, "add", {
        index: "654321",
        rentedAt: new Date(),
        game: { id: gameId },
      });
      expect(res.status).toBe(409);
    });

    it("puts a regular user in the queue", async () => {
      const res = await call(student, "joinQueue", { gameId });
      expect(res).toMatchObject({ status: 200, position: 1 });
      const again = await call(student, "joinQueue", { gameId });
      expect(again.status).toBe(409);
    });

    it("auto-rents the returned copy to the first user in the queue", async () => {
      const autoRented = waitFor<{ user: { email: string } }>(
        student,
        "autoRented",
      );
      const res = await call(staff, "return", { id: rentalId });
      expect(res.status).toBe(200);

      const rental = await autoRented;
      expect(rental.user.email).toBe("student@e2e.test");

      const mine = await request(app.getHttpServer())
        .get("/rental/mine")
        .set("Authorization", tokens.student)
        .expect(200);
      expect(mine.body).toHaveLength(1);

      const catalogue = await request(app.getHttpServer()).get("/games");
      expect((catalogue.body as { quantity: number }[])[0].quantity).toBe(0);
    });

    it("rejects returning the same rental twice", async () => {
      const res = await call(staff, "return", { id: rentalId });
      expect(res.status).toBe(400);
    });

    it("lets only the admin delete a rental", async () => {
      expect((await call(staff, "delete", { id: rentalId })).status).toBe(403);
      expect((await call(admin, "delete", { id: rentalId })).status).toBe(200);
    });

    it("gives the copy back when the admin deletes an open rental", async () => {
      const all = await request(app.getHttpServer())
        .get("/rental")
        .set("Authorization", tokens.admin)
        .expect(200);
      const open = (
        all.body as { id: number; returnedAt: string | null }[]
      ).find((r) => r.returnedAt === null);
      expect(open).toBeDefined();

      const stock = waitFor<{ quantity: number }>(games, "gameQuantityChange");
      expect((await call(admin, "delete", { id: open!.id })).status).toBe(200);
      expect((await stock).quantity).toBe(1);
      expect((await call(admin, "delete", { id: open!.id })).status).toBe(404);
    });

    it("hides the rental list from a regular user", () =>
      request(app.getHttpServer())
        .get("/rental")
        .set("Authorization", tokens.student)
        .expect(403));
  });
});