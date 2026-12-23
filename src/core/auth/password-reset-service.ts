import { randomBytes } from "crypto";
import { hash } from "bcryptjs";

const LINK_TTL_MS = 15 * 60 * 1000;
const MAX_LINKS_PER_HOUR = 3;

export interface PasswordResetRepository {
  /** The account's email as stored, or null when there is no open account. */
  findAccountEmail(email: string): Promise<string | null>;
  countCreatedSince(email: string, since: Date): Promise<number>;
  create(input: { email: string; token: string; expiresAt: Date }): Promise<unknown>;
  findValidToken(token: string): Promise<unknown | null>;
  markUsed(token: string): Promise<unknown>;
  invalidateAllForEmail(email: string): Promise<unknown>;
  updateUserPassword?(email: string, passwordHash: string): Promise<unknown>;
}

export class PasswordResetService {
  constructor(private readonly repository: PasswordResetRepository) {}

  /**
   * Makes a reset link's token, or answers null when no email should go out. The caller must
   * answer the visitor the same way in both cases, so nobody learns who has an account.
   */
  async requestReset(email: string): Promise<{ email: string; token: string } | null> {
    const accountEmail = await this.repository.findAccountEmail(email.trim().toLowerCase());
    if (!accountEmail) return null;

    // Nobody may flood someone else's inbox, whatever address the requests come from.
    const since = new Date(Date.now() - 60 * 60 * 1000);
    const recent = await this.repository.countCreatedSince(accountEmail, since);
    if (recent >= MAX_LINKS_PER_HOUR) return null;

    const token = this.generateToken();
    await this.repository.create({
      email: accountEmail,
      token,
      expiresAt: new Date(Date.now() + LINK_TTL_MS),
    });
    return { email: accountEmail, token };
  }

  async verifyToken(token: string) {
    const record = await this.repository.findValidToken(token);

    if (!record) {
      return { valid: false };
    }

    return { valid: true };
  }

  async resetPassword(token: string, newPassword: string) {
    const record = (await this.repository.findValidToken(token)) as { email: string } | null;

    if (!record || !record.email) {
      throw new Error("Invalid or expired reset token");
    }

    const hashedPassword = await hash(newPassword, 12);

    if (this.repository.updateUserPassword) {
      await this.repository.updateUserPassword(record.email, hashedPassword);
    }

    await this.repository.markUsed(token);
    await this.repository.invalidateAllForEmail(record.email);

    return { success: true };
  }

  private generateToken(): string {
    return randomBytes(32).toString("hex");
  }
}
