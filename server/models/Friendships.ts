import { User } from "../lib/validations/chat.ts";
import { db } from "../db/db.ts";
import { dbAll } from "./dbHelpers.ts";
import { request } from "http";

const USER_STATUS = {
  Initial: "initial",
  PENDING: "pending",
  ACCEPTED: "accepted",
  BLOCKED: "blocked",
} as const;

// This will result in: "'pending', 'accepted', 'blocked'"
const statusValues = Object.values(USER_STATUS)
  .map((val) => `'${val}'`)
  .join(", ");

db.run(
  `
  CREATE TABLE IF NOT EXISTS friendships (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    requester_id INTEGER,
    receiver_id INTEGER,
    status TEXT NOT NULL DEFAULT '${USER_STATUS.Initial}'
    CHECK (status IN (${statusValues})),
    seen INTEGER DEFAULT 1,
    createdAT TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (requester_id) REFERENCES users(id),
    FOREIGN KEY (receiver_id) REFERENCES users(id)
  )
  `,
  (err) => {
    if (err)
      console.error("❌ Failed to create friendships table", err.message);
    else console.log("✅ Friendships table ready.");
  }
);

export interface Friendship {
  id: number;
  requester_id: number;
  receiver_id: number;
  status: (typeof USER_STATUS)[keyof typeof USER_STATUS];
  createdAT: string;
}

export const createFriendRequest = (
  requester_id: string,
  receiver_id: string
): Promise<Friendship> => {
  return new Promise((resolve, reject) => {
    db.run(
      "INSERT INTO friendships (requester_id, receiver_id, status) VALUES (?, ?, ?)",
      [requester_id, receiver_id, USER_STATUS.PENDING],
      function (err) {
        if (err) reject(err);
        else {
          db.get(
            "SELECT * FROM friendships WHERE id = ?",
            [this.lastID],
            (err, row) => {
              if (err) reject(err);
              else resolve(row as Friendship);
            }
          );
        }
      }
    );
  });
};

// Example: Get all pending invitations for a user
export const getFriendInvitations = (
  user_id: string
): Promise<Friendship[]> => {
  return new Promise((resolve, reject) => {
    db.all(
      `SELECT f.id, f.requester_id, f.receiver_id, f.status, f.seen, u.username, u.avatarurl
            FROM friendships f
            LEFT JOIN users u ON f.requester_id = u.id
            WHERE f.receiver_id = ? AND f.status = ? AND seen = 1`,
      [user_id, USER_STATUS.PENDING],
      (err, rows) => {
        if (err) reject(err);
        else resolve(rows as Friendship[]);
      }
    );
  });
};

export const CheckFriendshipStatus = (
  user1_id: string,
  user2_id: string
): Promise<Friendship | undefined> => {
  return new Promise((resolve, reject) => {
    db.get(
      `SELECT * FROM friendships 
            WHERE (requester_id = ? AND receiver_id = ?) 
               OR (requester_id = ? AND receiver_id = ?)`,
      [user1_id, user2_id, user2_id, user1_id],
      (err, row) => {
        if (err) reject(err);
        else resolve(row as Friendship | undefined);
      }
    );
  });
};

// Update invitation to seen
export const markInvitationsAsSeen = (user_id: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    db.run(
      `UPDATE friendships 
            SET seen = 0 
            WHERE receiver_id = ? AND status = ?`,
      [user_id, USER_STATUS.PENDING],
      (err) => {
        if (err) reject(err);
        else resolve();
      }
    );
  });
};

export const getCurrentInvitation = (
  requester_id: string,
  receiver_id: string
): Promise<Friendship | undefined> => {
  return new Promise((resolve, reject) => {
    db.get(
      `SELECT f.id, f.requester_id, f.receiver_id, f.status, u.username, u.avatarurl
            FROM friendships f
            LEFT JOIN users u ON f.requester_id = u.id
            WHERE  f.requester_id = ? AND f.receiver_id = ? AND f.status = ?`,
      [requester_id, receiver_id, USER_STATUS.PENDING],
      (err, row) => {
        if (err) reject(err);
        else resolve(row as Friendship | undefined);
      }
    );
  });
};

export const AllreadyRequested = (
  requester_id: string,
  receiver_id: string
): Promise<Friendship | undefined> => {
  return new Promise((resolve, reject) => {
    db.get(
      "SELECT * FROM friendships WHERE requester_id = ? AND receiver_id = ?",
      [requester_id, receiver_id],
      (err, row) => {
        if (err) reject(err);
        else resolve(row as Friendship | undefined);
      }
    );
  });
};

export const removeFriendship = (
  userId: string,
  friendId: string
): Promise<void> => {
  return new Promise((resolve, reject) => {
    db.run(
      `DELETE FROM friendships
				WHERE(requester_id = ? AND receiver_id = ?) OR
				(requester_id = ? AND receiver_id = ?)`,
      [userId, friendId, friendId, userId],
      (err) => {
        if (err) reject(err);
        else resolve();
      }
    );
  });
};

export const acceptFriendshipRequest = (
  requester_id: string,
  receiver_id: string
): Promise<void> => {
  return new Promise((resolve, reject) => {
    db.run(
      `UPDATE friendships 
            SET status = ? 
            WHERE requester_id = ? AND receiver_id = ?`,
      [USER_STATUS.ACCEPTED, requester_id, receiver_id],
      (err) => {
        if (err) reject(err);
        else resolve();
      }
    );
  });
};

export const selectOnlineFriends = async (
  user_id: string,
  limit: number,
  offset: number
): Promise<User[]> => {
  try {
    const friends = await dbAll<User>(
      `
      SELECT 
    u.id,
    u.username,
    u.avatarurl,
    COUNT(*) OVER() as online_friends
FROM
    users u
    LEFT JOIN friendships f ON 
        ((f.requester_id = u.id AND f.receiver_id = ?)
        OR (f.receiver_id = u.id AND f.requester_id = ?))
    
WHERE
    f.status = 'accepted' AND u.status = 'online'
      LIMIT ? OFFSET ?;
      `,
      [user_id, user_id, limit, offset]
    );
    return friends;
  } catch (error) {
    throw error;
  }
};
