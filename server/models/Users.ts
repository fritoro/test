import { resolve } from "path";
import { db } from "../db/db.ts";
import { ensurePlayerStats } from "./PlayerStats";
import { dbAll, dbRun } from "./dbHelpers.ts";
import { ChatUser } from "../lib/validations/chat.ts";

export const USER_STATUS = {
  ACTIVE: "in_game",
  CONNECT: "online",
  DISCONNECT: "offline",
} as const;

const statusValues = Object.values(USER_STATUS)
  .map((s) => `'${s}'`)
  .join(", ");

const icon_url = "/uploads/avatars/default.png";
const default_bio = "Online ping pong warrior—quick reflexes, sharp mind.";
// Create users table

db.serialize(() => {
  db.run(
    `
		CREATE TABLE IF NOT EXISTS users (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			username TEXT NOT NULL UNIQUE, 
			password TEXT NOT NULL,
			email TEXT NOT NULL UNIQUE,
			avatarurl TEXT NOT NULL DEFAULT '${icon_url}',
			refreshToken TEXT,
			status TEXT NOT NULL DEFAULT '${USER_STATUS.DISCONNECT}'
				CHECK (status IN (${statusValues})),
			last_seen DATETIME DEFAULT CURRENT_TIMESTAMP,
			twofa_method INTEGER DEFAULT 0,
			twofa_secret TEXT,
			language TEXT NOT NULL DEFAULT 'english',
			bio TEXT NOT NULL DEFAULT '${default_bio}',
			createdAt TEXT DEFAULT CURRENT_TIMESTAMP
		)
	`,
    (err) => {
      if (err) console.error("❌ Failed to create users table:", err.message);
      else console.log("✅ Users table ready.");
    }
  );
});

// Define a User type for better typing
export interface User {
  id: number;
  username: string;
  password: string;
  email: string;
  avatarurl?: string | null;
  refreshToken?: string | null;
  status: (typeof USER_STATUS)[keyof typeof USER_STATUS];
  last_seen?: string | null;
  twofa_method?: number; // 0=off, 1=email, 2=authenticator
  twofa_secret?: string | null;
  language?: string;
  bio?: string;
  createdAt: string;
}

// Helper functions
export const findByEmailOrUsername = (
  email: string,
  username: string
): Promise<User | undefined> => {
  return new Promise((resolve, reject) => {
    db.get(
      "SELECT * FROM users WHERE email = ? OR username = ?",
      [email, username],
      (err, row) => {
        if (err) reject(err);
        else resolve(row as User | undefined);
      }
    );
  });
};

export const UpdateAvatar = (url: string, id: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    db.run(
      "UPDATE users SET avatarurl = ? WHERE id = ?",
      [url, id],
      function (err) {
        if (err) reject(err);
        else resolve();
      }
    );
  });
};

export const UpdateBio = (bio: string, id: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    db.run("UPDATE users SET bio = ? WHERE id = ?", [bio, id], function (err) {
      if (err) reject(err);
      else resolve();
    });
  });
};

export const UpdateLang = (language: string, id: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    db.run(
      "UPDATE users SET language = ? WHERE id = ?",
      [language, id],
      function (err) {
        if (err) reject(err);
        else resolve();
      }
    );
  });
};

export const UpdatePassword = (
  hashedPassword: string,
  id: string
): Promise<void> => {
  return new Promise((resolve, reject) => {
    db.run(
      "UPDATE users SET password = ? WHERE id = ?",
      [hashedPassword, id],
      function (err) {
        if (err) reject(err);
        else resolve();
      }
    );
  });
};

export const getAvatar = (id: string): Promise<string | null> => {
  return new Promise((resolve, reject) => {
    db.get("SELECT avatarurl FROM users WHERE id = ?", [id], (err, row) => {
      if (err) reject(err);
      else resolve(row ? (row as User).avatarurl : null);
    });
  });
};

export const FindByUser = (username: string): Promise<User | null> => {
  return new Promise((resolve, reject) => {
    db.get(
      `SELECT u.id, u.username, u.email, u.avatarurl, u.status, u.password, ua.alias, u.bio, u.language, u.twofa_method, u.twofa_secret
			FROM users u
			LEFT JOIN userAliases ua ON u.id = ua.userId
			WHERE u.username = ?`,
      [username],

      (err: Error, row: User) => {
        if (err) reject(err);
        else resolve(row as User | null);
      }
    );
  });
};

export const FindById = (id: string): Promise<User | null> => {
  return new Promise((resolve, reject) => {
    db.get(
      `SELECT u.id, u.username, u.email, u.avatarurl, u.status, u.password, ua.alias, u.bio, u.language, u.twofa_method, u.twofa_secret
				FROM users u
				LEFT JOIN userAliases ua ON u.id = ua.userId
				where u.id = ?`,
      [id],
      (err: Error, row: User) => {
        if (err) reject(err);
        else resolve(row as User | null);
      }
    );
  });
};

export const createUser = (
  username: string,
  email: string,
  hashedPassword: string
): Promise<number> => {
  return new Promise((resolve, reject) => {
    db.run(
      "INSERT INTO users (username, email, password, language, bio) VALUES (?, ?, ?, ?, ?)",
      [
        username,
        email,
        hashedPassword,
        "english",
        "Online ping pong warrior—quick reflexes, sharp mind.",
      ],
      function (err) {
        if (err) reject(err);
        else {
          // update avatarurl with user id
          const avatarurl = `/uploads/avatars/default.png`;
          db.run(
            "UPDATE users SET avatarurl = ? WHERE id = ?",
            [avatarurl, this.lastID],
            function (err) {
              if (err) reject(err);
            }
          );
          // Initialize player_stats row
          ensurePlayerStats(this.lastID);
          resolve(this.lastID);
        }
      }
    );
  });
};

export const findByEmail = (email: string): Promise<User | undefined> => {
  return new Promise((resolve, reject) => {
    db.get(
      "SELECT * FROM users WHERE email = ?",
      [email],
      (err, row) => {
        if (err) reject(err);
        else resolve(row as User | undefined);
      }
    );
  });
};

export const getAllUsers = (): Promise<User[]> => {
  return new Promise((resolve, reject) => {
    // Include alias if present
    db.all(
      `SELECT u.*, ua.alias FROM users u LEFT JOIN userAliases ua ON u.id = ua.userId`,
      (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows as User[]);
        }
      }
    );
  });
};

export const SearchByName = (username: string, id: string): Promise<User[]> => {
  return new Promise((resolve, reject) => {
    const searchPattern = `%${username}%`;
    db.all(
      `SELECT u.id, u.username, u.avatarurl, ua.alias, u.status, f.status AS friendship_status, f.requester_id, f.receiver_id
				FROM users u
				LEFT JOIN userAliases ua ON u.id = ua.userId
				LEFT JOIN friendships f ON ((f.requester_id = ? AND f.receiver_id = u.id) OR (f.requester_id = u.id AND f.receiver_id = ?))
				WHERE u.username LIKE ? AND u.id != ? LIMIT 10`,
      [id, id, searchPattern, id],
      (err, rows) => {
        if (err) reject(err);
        else resolve(rows as User[]);
      }
    );
  });
};

// export const CheckFriendship = (userId: string, otherUserId: string): Promise<string | null> => {
//   return new Promise((resolve, reject) => {
//     db.get(
//       `SELECT f.status FROM users u
//       LEFT JOIN friendships f ON ((f.requester_id = ? AND f.receiver_id = u.id) OR (f.requester_id = u.id AND f.receiver_id = ?))`,
//       [userId, otherUserId],
//       (err, row: { status?: string }) => {
//         if (err) reject(err);
//         else resolve(row ? (row.status as string) : null);
//       }
//     );
//   });
// }

// export const InsertTotp = (email: string, secret: string): Promise<User> => {
//   return new Promise((resolve, reject) => {
//     db.run("INSERT INTO users (totp) VALUES ?", secret, function (err) {
//       if (err) reject(err);
//       else {
//         // resolve(this.email);
//       }
//     });
//   });
// };

// export const VerifyTotp = (email: string): Promise<User> => {
//   return new Promise((resolve, reject) => {
//     db.all(`SELECT totp WHERE email = ?`, email, (err) => {
//       if (err) {
//         reject(err);
//       } else {
//         resolve(this);
//       }
//     });
//   });
// };

// export const UpdateStateTotp = (email: string): Promise<User> => {
//   return new Promise((resolve, reject) => {
//     db.run(
//       "UPDATE INTO users totp,totp_verified  VALUES (?, ?)",
//       ["", 1],
//       function (err) {
//         if (err) reject(err);
//         else {
//           // resolve(this.email);
//         }
//       }
//     );
//   });
// };

export const selectChatUsers = async (
  id: number,
  limit: number,
  offset: number
): Promise<ChatUser[]> => {
  try {
    const users = await dbAll<ChatUser>(
      `
      SELECT
    u.id,
    u.username,
    u.avatarurl,
    u.status,
    u.last_seen,
    cp.conversation_id,
    (
        SELECT
            COUNT(*)
        FROM
            messages m
        WHERE
            m.sender_id != ?
            AND m.conversation_id = cp.conversation_id
            AND (cp.last_read_message IS NULL OR m.timestamp > cp.last_read_message)
    ) AS unread_count,
    (
        SELECT
            m.content
        FROM
            messages m
        WHERE
            m.conversation_id = cp.conversation_id
        ORDER BY
            m.timestamp DESC
        LIMIT
            1
    ) AS last_message_content,
    (
        SELECT
            m.sender_id
        FROM
            messages m
        WHERE
            m.conversation_id = cp.conversation_id
        ORDER BY
            m.timestamp DESC
        LIMIT
            1
    ) AS last_message_sender_id,
         (
        SELECT
            m.timestamp
        FROM
            messages m
        WHERE
            m.conversation_id = cp.conversation_id
        ORDER BY
            m.timestamp DESC
        LIMIT
            1
    ) AS last_message_timestamp,
    CASE
        WHEN b.blocked_user IS NOT NULL THEN TRUE
        ELSE FALSE
    END AS is_blocked_by_me
FROM
    users u
    LEFT JOIN blocked_users b ON u.id = b.blocked_user
    AND b.blocker_user = ?
    LEFT JOIN friendships f ON (
        (
            f.requester_id = u.id
            AND f.receiver_id = ?
        )
        OR (
            f.receiver_id = u.id
            AND f.requester_id = ?
        )
    )
    LEFT JOIN conversation_participants cp ON u.id = cp.user_id
WHERE
    cp.conversation_id IN (
        SELECT
            conversation_id
        FROM
            conversation_participants
        WHERE
            user_id = ?
    )
    AND
    u.id != ?
    AND f.status = 'accepted'
ORDER BY
    last_message_timestamp DESC
      LIMIT ? OFFSET ?;
		  `,
      [id, id, id, id, id, id, limit, offset]
    );
    return users;
  } catch (error) {
    throw error;
  }
};

export const updateUserStatus = async (
  userId: string,
  status: string
): Promise<{ lastId: number; changed: boolean }> => {
  try {
    const user = await dbRun(
      "UPDATE users SET status = ?, last_seen = ? WHERE id = ?",
      [status, new Date().toISOString(), userId]
    );
    return { lastId: user.lastID, changed: user.changes > 0 };
  } catch (error) {
    console.log("Error updating user status:", error);
    throw error;
  }
};

/**
 * Update user's 2FA method
 */
export const update2FAMethod = (
  userId: number,
  method: number
): Promise<void> => {
  return new Promise((resolve, reject) => {
    db.run(
      "UPDATE users SET twofa_method = ? WHERE id = ?",
      [method, userId],
      (err) => {
        if (err) reject(err);
        else resolve();
      }
    );
  });
};

/**
 * Update user's 2FA secret (for authenticator)
 */
export const update2FASecret = (
  userId: number,
  secret: string
): Promise<void> => {
  return new Promise((resolve, reject) => {
    db.run(
      "UPDATE users SET twofa_secret = ? WHERE id = ?",
      [secret, userId],
      (err) => {
        if (err) reject(err);
        else resolve();
      }
    );
  });
};

/**
 * Enable authenticator 2FA (sets method to 2 and stores secret)
 */
export const enable2FAAuthenticator = (
  userId: number,
  secret: string
): Promise<void> => {
  return new Promise((resolve, reject) => {
    db.run(
      "UPDATE users SET twofa_method = 2, twofa_secret = ? WHERE id = ?",
      [secret, userId],
      (err) => {
        if (err) reject(err);
        else resolve();
      }
    );
  });
};

interface searchedUser {
  id: string;
  username: string;
  avatarurl: string;
  status: string;
  last_seen: string;
  is_blocked_by_me: boolean;
}

export const selectSearchChatUsers = async (
  id: string,
  username: string
): Promise<searchedUser[]> => {
  const search = `%${username}%`;

  try {
    const users = await dbAll<searchedUser>(
      `
      SELECT DISTINCT
    u.id,
    u.username,
    u.avatarurl,
    u.status,
    u.last_seen,
    CASE
        WHEN b.blocked_user IS NOT NULL THEN TRUE
        ELSE FALSE
    END AS is_blocked_by_me
    FROM
        users u
        LEFT JOIN blocked_users b ON u.id = b.blocked_user
        AND b.blocker_user = ?
        LEFT JOIN friendships f ON (
            (
                f.requester_id = u.id
                AND f.receiver_id = ?
            )
            OR (
                f.receiver_id = u.id
                AND f.requester_id = ?
            )
        )
    WHERE
        u.id != ?
        AND f.status = 'accepted'
        AND u.username LIKE ?
      `,
      [id, id, id, id, search]
    );
    return users;
  } catch (error) {
    throw error;
  }
};
