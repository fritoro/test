import { db } from '../db/db.ts';

db.run(
  `
  CREATE TABLE IF NOT EXISTS usersettings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    paddle_color VARCHAR(9),
    paddle_size INTEGER,
    ball_speed INTEGER,
    remote_theme_id VARCHAR(50),
    createdAT TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )
  `,
  (err) => {
    if (err) console.error('❌ Failed to create usersettings table', err.message);
    else console.log('✅ usersettings table ready.');
  }
);

// Helper function to get user settings
export const getUserSettings = (userId: string): Promise<any> => {
  return new Promise((resolve, reject) => {
    db.get(
      'SELECT * FROM usersettings WHERE user_id = ?',
      [userId],
      (err, row: any) => {
        if (err) reject(err);
        else {
          // Default to pacman theme if no settings or no theme set
          const settings = row || {};
          if (!settings.remote_theme_id) {
            settings.remote_theme_id = 'pacman';
          }
          resolve(settings);
        }
      }
    );
  });
};

// Helper function to save remote theme
export const saveRemoteTheme = (userId: string, themeId: string): Promise<void> => {
  console.log(`[saveRemoteTheme] Attempting to save theme "${themeId}" for user ${userId}`);
  return new Promise((resolve, reject) => {
    // First check if user has settings row
    db.get('SELECT id FROM usersettings WHERE user_id = ?', [userId], (err, row) => {
      if (err) {
        console.error(`[saveRemoteTheme] Error checking existing settings for user ${userId}:`, err);
        return reject(err);
      }
      
      if (row) {
        // Update existing row
        console.log(`[saveRemoteTheme] Updating existing settings for user ${userId}`);
        db.run(
          'UPDATE usersettings SET remote_theme_id = ? WHERE user_id = ?',
          [themeId, userId],
          (err) => {
            if (err) {
              console.error(`[saveRemoteTheme] Error updating settings for user ${userId}:`, err);
              reject(err);
            } else {
              console.log(`[saveRemoteTheme] ✅ Successfully updated theme for user ${userId} to "${themeId}"`);
              resolve();
            }
          }
        );
      } else {
        // Insert new row
        console.log(`[saveRemoteTheme] Creating new settings row for user ${userId}`);
        db.run(
          'INSERT INTO usersettings (user_id, remote_theme_id) VALUES (?, ?)',
          [userId, themeId],
          (err) => {
            if (err) {
              console.error(`[saveRemoteTheme] Error inserting settings for user ${userId}:`, err);
              reject(err);
            } else {
              console.log(`[saveRemoteTheme] ✅ Successfully created settings for user ${userId} with theme "${themeId}"`);
              resolve();
            }
          }
        );
      }
    });
  });
};
