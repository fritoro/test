import { db } from "../db/db.ts";

// Create otp_sessions table for login 2FA
db.serialize(() => {
  db.run(
    `
    CREATE TABLE IF NOT EXISTS otp_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      code TEXT NOT NULL,
      expiry INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `,
    (err) => {
      if (err) console.error("❌ Failed to create otp_sessions table:", err.message);
      else console.log("✅ OTP sessions table ready.");
    }
  );
});

export interface OTPSession {
  id: number;
  user_id: number;
  code: string;
  expiry: number;
  created_at: number;
}

/**
 * Create OTP session for login
 * Deletes any existing OTP for this user first
 */
export const createOTPSession = (
  userId: number,
  code: string,
  expiry: number
): Promise<void> => {
  return new Promise((resolve, reject) => {
    const created_at = Date.now();
    
    // Delete existing OTP sessions for this user
    db.run(
      "DELETE FROM otp_sessions WHERE user_id = ?",
      [userId],
      (deleteErr) => {
        // Insert new OTP session
        db.run(
          "INSERT INTO otp_sessions (user_id, code, expiry, created_at) VALUES (?, ?, ?, ?)",
          [userId, code, expiry, created_at],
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
 * Get OTP session by user ID
 */
export const getOTPSession = (userId: number): Promise<OTPSession | null> => {
  return new Promise((resolve, reject) => {
    db.get(
      "SELECT * FROM otp_sessions WHERE user_id = ?",
      [userId],
      (err, row: OTPSession | undefined) => {
        if (err) reject(err);
        else resolve(row || null);
      }
    );
  });
};

/**
 * Delete OTP session after successful verification
 */
export const deleteOTPSession = (userId: number): Promise<void> => {
  return new Promise((resolve, reject) => {
    db.run(
      "DELETE FROM otp_sessions WHERE user_id = ?",
      [userId],
      (err) => {
        if (err) reject(err);
        else resolve();
      }
    );
  });
};

/**
 * Clean up expired OTP sessions
 */
export const cleanupExpiredOTPSessions = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    const now = Date.now();
    db.run(
      "DELETE FROM otp_sessions WHERE expiry < ?",
      [now],
      (err) => {
        if (err) reject(err);
        else resolve();
      }
    );
  });
};
