import { RegistrationError } from "../registration/errors";
import { userRepository, User } from "../users/userRepository";
import { normalizeEmail, validateEmail } from "../validation/email";

// userId must come from the caller's authenticated context; it is not checked here.
export function updateProfileEmail(userId: number, email: string): User {
  const user = userRepository.findById(userId);
  if (!user) throw new Error("User not found");

  const newEmail = normalizeEmail(email);
  const errors = validateEmail(newEmail);
  if (errors.length) throw new RegistrationError("INVALID_INPUT", { email: errors });

  if (newEmail === normalizeEmail(user.email)) return user;

  if (userRepository.findByEmail(newEmail)) throw new RegistrationError("EMAIL_TAKEN");

  return userRepository.updateEmail(userId, newEmail);
}
