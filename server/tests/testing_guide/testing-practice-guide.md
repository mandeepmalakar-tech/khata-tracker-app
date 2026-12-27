# Testing Practice Guide (Khata Tracker)

Goal: `party.test.js` ke saare tests **khud** likhna, aur samajhna ki har test kyun hai.

## 1. Practice ka setup

1. `tests/integration/party.test.js` ka naam badal ke `party.answer.js` karo. Naam mein `.test.js` nahi hoga toh Jest ise nahi chalayega.
2. Nayi khali file `tests/integration/party.test.js` banao.
3. Imports se shuru karo. Socho: request bhejne ke liye kya chahiye, app kahan hai, DB check ke liye kaunse models, aur `helpers.js` se kya.

## 2. Har test ke 6 steps

1. **Behaviour ek vaakya mein bolo.** Wahi test ka naam hai.
2. **Arrange, Act, Assert** ke 3 comments likho.
3. Code likho.
4. Sirf wahi test chalao: `npm test -- party -t "duplicate"`
5. **Code todo:** jo check test pakadta hai use thodi der hatao. Test fail hona chahiye.
6. Code **wapas** lagao, green dekho.

Khali saancha:

```js
describe("METHOD /route", () => {
  it("...kya hona chahiye...", async () => {
    // Arrange: pehle kya chahiye? (user, party, entry)
    // Act:     kaunsi request?
    // Assert:  status? response body? database?
  });
});
```

## 3. Test list

### POST /api/parties

- [x] Bina token
- [x] Sahi data, party banti hai aur phone normalize hota hai
- [x] Same user, same phone dobara
- [x] Alag user, same phone
- [x] Galat phone
- [x] Bahut chhota name
- [x] Body bheji hi nahi
- [x] Body mein kisi aur ki `user` id

### GET /api/parties

- [x] Bina token
- [x] Sirf apni parties dikhti hain
- [x] Naye user ko khali list
- [x] Pagination (5 parties, page 3, limit 2)

### DELETE /api/parties/:id

- [ ] Bina token
- [ ] Apni party delete
- [ ] Doosre user ki party
- [ ] Galat format ki id
- [ ] Sahi format, par party exist nahi karti
- [ ] Party ke saath uski entries bhi delete

Status code har test ke liye **pehle khud socho**, phir controller se match karo.

## 4. Cheat sheet

### Helpers (`tests/helpers.js`)

| Helper                          | Kya deta hai                                         |
| ------------------------------- | ---------------------------------------------------- |
| `createUser()`                  | `{ userId, token }`                                  |
| `auth(token)`                   | Authorization header                                 |
| `createParty(token, overrides)` | Party banane ki request. Default: Ramesh, 9876543211 |

### Supertest

```js
await request(app).get("/path").set(auth(token));
await request(app).post("/path").set(auth(token)).send({ key: "value" });
await request(app).get("/path").query({ page: 2 }).set(auth(token));
await request(app).delete(`/path/${id}`).set(auth(token));
```

Response: `res.status`, `res.body`

### Jest assertions

| Likhna                                | Matlab                                   |
| ------------------------------------- | ---------------------------------------- |
| `expect(x).toBe(5)`                   | bilkul barabar (number, string, boolean) |
| `expect(x).toEqual([])`               | object ya array ka content same          |
| `expect(list).toHaveLength(2)`        | length 2                                 |
| `expect(x).toBeNull()`                | null hai                                 |
| `expect(x).not.toBeNull()`            | null nahi hai                            |
| `expect(obj).toMatchObject({ a: 1 })` | object mein kam se kam ye fields         |
| `expect(list.every(fn)).toBe(true)`   | har item condition pass kare             |

### Database check

```js
await Model.countDocuments(filter);
await Model.findById(id);
await Model.findOne(filter);
```

### Ek jaise cases: `it.each`

```js
it.each([
  [input1, expected1],
  [input2, expected2],
])("handles %s", async (input, expected) => {
  // test
});
```

Pehle alag-alag tests likho, baad mein refactor karke `it.each` banao.

## 5. Chhota example (party se alag, sirf pattern ke liye)

```js
describe("GET /api/summary", () => {
  it("returns zeros for a user with no entries", async () => {
    // Arrange
    const { token } = createUser();

    // Act
    const res = await request(app).get("/api/summary").set(auth(token));

    // Assert
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      totalToReceive: 0,
      totalToPay: 0,
      netBalance: 0,
    });
  });
});
```

## 6. Commands

```bash
npm test                          # saare tests
npm test -- party                 # sirf party file
npm test -- party -t "duplicate"  # naam se ek test
npm test -- --verbose             # har test ka naam
npm test -- --watch               # save karte hi dobara
```

## 7. Fail hone pe

1. Pehla `●` padho: test ka naam, `Expected`, `Received`.
2. Poochho: bug **code** mein hai ya **test** mein?
3. `console.log(res.status, res.body)` lagao.

| Dikhe                | Aksar wajah                                     |
| -------------------- | ----------------------------------------------- |
| Received 401         | token `.set(auth(token))` nahi lagaya           |
| Received 500         | terminal mein controller ka error log padho     |
| Received 409         | do parties mein same phone                      |
| Value `undefined`    | `await` bhool gaye, ya `res.body` ka path galat |
| `... is not defined` | import missing                                  |
| Saare tests fail     | setup problem (`jest` block, DB, `setup.js`)    |

## 8. Achhe test ki checklist

- [ ] Naam padh ke behaviour samajh aata hai
- [ ] Doosre test ke data pe depend nahi karta
- [ ] Sirf status nahi, response ya DB bhi check hota hai
- [ ] Code todne pe fail hota hai
- [ ] Delete test mein pehle confirm kiya ki data bana tha

## 9. Plan

- **Din 1:** POST
- **Din 2:** GET
- **Din 3:** DELETE
- **Din 4:** `entry.test.js`, bina answer key ke

Atke toh: error padho, 10 minute khud try karo, phir `party.answer.js` mein sirf wahi line dekho, file band karke likho.