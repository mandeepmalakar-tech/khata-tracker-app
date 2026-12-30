const request = require("supertest");
const app = require("../../src/app");
const User = require("../../src/models/user.model");
const { auth } = require("../helpers");

const signup = (body) => request(app).post("/api/auth/signup").send(body);
const login = (body) => request(app).post("/api/auth/login").send(body);

const phoneUser = { phone: "9876543210", password: "password123" };

describe("POST /api/auth/signup", () => {
  it.each([
    ["a phone", phoneUser],
    ["an email", { email: "test@example.com", password: "password123" }],
  ])("registers with only %s", async (_label, body) => {
    const res = await signup(body);

    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user).not.toHaveProperty("password");
    expect(await User.countDocuments()).toBe(1);
  });

  it("rejects a duplicate phone with 409", async () => {
    await signup(phoneUser);

    const res = await signup(phoneUser);

    expect(res.status).toBe(409);
    expect(await User.countDocuments()).toBe(1);
  });

  it.each([
    ["no email or phone", { password: "password123" }],
    ["a short password", { phone: "9876543210", password: "123" }],
  ])("rejects %s with 400", async (_label, body) => {
    const res = await signup(body);

    expect(res.status).toBe(400);
    expect(await User.countDocuments()).toBe(0);
  });

  it("rejects a request without a body with 400, not 500", async () => {
    const res = await request(app).post("/api/auth/signup");

    expect(res.status).toBe(400);
  });
});

describe("POST /api/auth/login", () => {
  it("logs in with the right password", async () => {
    await signup(phoneUser);

    const res = await login(phoneUser);

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it.each([
    ["a wrong password", { phone: "9876543210", password: "wrongpass1" }],
    ["an unknown phone", { phone: "9123456789", password: "password123" }],
  ])("returns 401 for %s", async (_label, body) => {
    await signup(phoneUser);

    const res = await login(body);

    expect(res.status).toBe(401);
  });
});

describe("POST /api/auth/logout", () => {
  it("returns 401 without a token", async () => {
    const res = await request(app).post("/api/auth/logout");

    expect(res.status).toBe(401);
  });

  it("blocks the same token after logout", async () => {
    const { token } = (await signup(phoneUser)).body;

    const res = await request(app).post("/api/auth/logout").set(auth(token));
    const after = await request(app).get("/api/parties").set(auth(token));

    expect(res.status).toBe(200);
    expect(after.status).toBe(401);
  });
});
