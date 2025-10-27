import { db } from "../../db/db.ts";
import { dbGet, dbRun, dbAll } from "../dbHelpers.ts";

export interface BlockedUser {
  id: number;
  blocked_user: number;
  blocker_user: number;
  timestamp: string;
}

export interface BlockedUserData {
  id: number;
  username: string;
  avatarurl: string;
  blocked_at: string;
}

export const initiateBlockedUsersTable = () => {
  db.run(
    `CREATE TABLE IF NOT EXISTS blocked_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      blocked_user INTEGER,
      blocker_user INTEGER,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (blocked_user) REFERENCES users(id),
      FOREIGN KEY (blocker_user) REFERENCES users(id)
    )`,
    (err) => {
      if (err)
        console.error("Error creating blocked_users table:", err.message);
      else console.log("✅ Blocked users table ready");
    }
  );
};

export const selectBlock = async (
  blocker_user: number,
  blocked_user: number
): Promise<BlockedUser | undefined> => {
  try {
    const row = await dbGet<BlockedUser>(
      `
      SELECT * FROM blocked_users
      WHERE blocker_user = ? AND blocked_user = ?
    `,
      [blocker_user, blocked_user]
    );
    return row;
  } catch (err: any) {
    throw err;
  }
};

export const insertBlock = async (
  blocker_user: number,
  blocked_user: number
): Promise<{ lastID: number; changes: number }> => {
  try {
    const result = await dbRun(
      `
      INSERT INTO blocked_users (blocker_user, blocked_user)
      VALUES (?, ?)
    `,
      [blocker_user, blocked_user]
    );
    return result;
  } catch (err: any) {
    throw err;
  }
};

export const deleteBlock = async (
  blocker_user: number,
  blocked_user: number
): Promise<{ lastID: number; changes: number }> => {
  try {
    const result = await dbRun(
      `
      DELETE FROM blocked_users
      WHERE blocker_user = ? AND blocked_user = ?
    `,
      [blocker_user, blocked_user]
    );
    return result;
  } catch (err: any) {
    throw err;
  }
};



export const selectBlockedUsers = async (
  blocker_user: number
): Promise<BlockedUserData[]> => {
  try {
    const rows = await dbAll<BlockedUserData>(
      `
      SELECT 
        u.id,
        u.username,
        u.avatarurl,
        b.timestamp as blocked_at
      FROM blocked_users b
      JOIN users u ON b.blocked_user = u.id
      WHERE b.blocker_user = ?
      ORDER BY b.timestamp DESC
    `,
      [blocker_user]
    );
    return rows;
  } catch (err: any) {
    throw err;
  }
};
