const normalizePhone = require("../../src/utils/phone.util");

describe("normalizePhone", () => {
  it.each([
    ["9876543210", "9876543210"],
    ["+91 98765 43210", "9876543210"],
    ["09876543210", "9876543210"],
    ["98765-43210", "9876543210"],
    ["9123456789", "9123456789"], // 91 se shuru hone wala valid number chhedna nahi
    [9876543210, "9876543210"],   // number type bhi crash na kare
    ["98765", "98765"],           // validate nahi karta, sirf saaf karta hai
    [null, ""],
  ])("normalizes %p to %p", (input, expected) => {
    expect(normalizePhone(input)).toBe(expected);
  });
});