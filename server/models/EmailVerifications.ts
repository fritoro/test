import { db } from "../db/db.ts";

// Create email_verifications table for pending signups
db.serialize(() => {
  db.run(
    `
    CREATE TABLE IF NOT EXISTS email_verifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      code TEXT NOT NULL,
      expiry INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      UNIQUE(email)
    )
  `,
    (err) => {
      if (err) console.error("❌ Failed to create email_verifications table:", err.message);
      else console.log("✅ Email verifications table ready.");
    }
  );
});

export interface EmailVerification {
  id: number;
  username: string;
  email: string;
  password: string;
  code: string;
  expiry: number;
  created_at: number;
}

/**
 * Store pending signup with verification code
 * Overwrites if email already exists (allows retry)
 */
export const createPendingSignup = (
  username: string,
  email: string,
  hashedPassword: string,
  code: string,
  expiry: number
): Promise<void> => {
  return new Promise((resolve, reject) => {
    const created_at = Date.now();
    
    // First try to delete existing verification for this email
    db.run(
      "DELETE FROM email_verifications WHERE email = ?",
      [email],
      (deleteErr) => {
        // Insert new verification (ignore delete error, it's ok if nothing to delete)
        db.run(
          "INSERT INTO email_verifications (username, email, password, code, expiry, created_at) VALUES (?, ?, ?, ?, ?, ?)",
          [username, email, hashedPassword, code, expiry, created_at],
          function (err) {
            if (err) reject(err);
            else resolve();
          }
        );
      }
    );
  });
};

/**
 * Get pending signup by email
 */
export const getPendingSignup = (email: string): Promise<EmailVerification | null> => {
  return new Promise((resolve, reject) => {
    db.get(
      "SELECT * FROM email_verifications WHERE email = ?",
      [email],
      (err, row: EmailVerification | undefined) => {
        if (err) reject(err);
        else resolve(row || null);
      }
    );
  });
};

/**
 * Delete pending signup after successful verification
 */
export const deletePendingSignup = (email: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    db.run(
      "DELETE FROM email_verifications WHERE email = ?",
      [email],
      (err) => {
        if (err) reject(err);
        else resolve();
      }
    );
  });
};

/**
 * Clean up expired verifications (older than 5 minutes)
 */
export const cleanupExpiredVerifications = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    const now = Date.now();
    db.run(
      "DELETE FROM email_verifications WHERE expiry < ?",
      [now],
      (err) => {
        if (err) reject(err);
        else resolve();
      }
    );
  });
};
