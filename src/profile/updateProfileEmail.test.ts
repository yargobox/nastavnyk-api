import { updateProfileEmail } from "./updateProfileEmail";
import { RegistrationError } from "../registration/errors";
import { registerUser } from "../registration/registerUser";
import { userRepository } from "../users/userRepository";

const JOHN = { id: 1, email: "john@example.com", username: "John_Doe" };
const OLENA = { id: 2, email: "olena@example.com", username: "olena_m" };

function registrationErrorFrom(action: () => unknown): RegistrationError {
  try {
    action();
  } catch (error) {
    if (error instanceof RegistrationError) return error;
    throw error;
  }
  throw new Error("Expected a RegistrationError, but nothing was thrown");
}

beforeEach(() => {
  userRepository.reset();
});

describe("updateProfileEmail", () => {
  it("AC1: updates to a valid, unused email", () => {
    const user = updateProfileEmail(JOHN.id, "  New.Address@example.com  ");

    const expected = { ...JOHN, email: "new.address@example.com" };
    expect(user).toEqual(expected);
    expect(userRepository.findByEmail("new.address@example.com")).toEqual(expected);
    expect(userRepository.findByEmail(JOHN.email)).toBeUndefined();
  });

  it.each(["olena@example.com", " OLENA@Example.com "])(
    "AC2: rejects another user's email %j and changes nothing",
    (email) => {
      const error = registrationErrorFrom(() => updateProfileEmail(JOHN.id, email));

      expect(error.code).toBe("EMAIL_TAKEN");
      expect(userRepository.findByEmail(JOHN.email)).toEqual(JOHN);
      expect(userRepository.findByEmail(OLENA.email)).toEqual(OLENA);
    },
  );

  it.each(["john@example.com", " John@Example.COM "])(
    "AC3: accepts the current email %j without modifying the profile",
    (email) => {
      const user = updateProfileEmail(JOHN.id, email);

      expect(user).toEqual(JOHN);
      expect(userRepository.findByEmail(JOHN.email)).toEqual(JOHN);
    },
  );

  it.each(["", "   ", "not-an-email", "a@b", "a b@example.com"])(
    "AC4: rejects the invalid email %j and changes nothing",
    (email) => {
      const error = registrationErrorFrom(() => updateProfileEmail(JOHN.id, email));

      expect(error.code).toBe("INVALID_INPUT");
      expect(error.fields).toEqual({ email: ["must be a valid email"] });
      expect(userRepository.findByEmail(JOHN.email)).toEqual(JOHN);
    },
  );

  it("throws for an unknown user and changes nothing", () => {
    expect(() => updateProfileEmail(999, "new.address@example.com")).toThrow("User not found");

    expect(userRepository.findByEmail(JOHN.email)).toEqual(JOHN);
    expect(userRepository.findByEmail(OLENA.email)).toEqual(OLENA);
    expect(userRepository.findByEmail("new.address@example.com")).toBeUndefined();
  });

  it("keeps the casing of a stored email when the same address is submitted", () => {
    const stored = userRepository.create({ email: "Mixed@Example.com", username: "mixed" });

    updateProfileEmail(stored.id, "Mixed@Example.com");

    expect(userRepository.findByEmail("Mixed@Example.com")).toMatchObject({ id: stored.id });
  });
});

// The email helpers are shared with registration, so pin down its behaviour here.
describe("registration behaviour preserved", () => {
  it("trims and lowercases the email", () => {
    const user = registerUser({
      email: "  Mixed@Example.COM ",
      username: "mixed",
      password: "s3cret-pass",
    });

    expect(user.email).toBe("mixed@example.com");
  });

  it("reports email and password errors per field", () => {
    const error = registrationErrorFrom(() =>
      registerUser({ email: "not-an-email", username: "mixed", password: "short" }),
    );

    expect(error.code).toBe("INVALID_INPUT");
    expect(error.fields).toEqual({
      email: ["must be a valid email"],
      password: ["must be between 8 and 72 characters"],
    });
  });
});
