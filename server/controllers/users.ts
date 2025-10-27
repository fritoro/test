import type { FastifyRequest, FastifyReply } from "fastify";
import {
  FindById,
  getAllUsers,
  getAvatar,
  SearchByName,
  selectSearchChatUsers,
  UpdateAvatar,
  UpdateBio,
  UpdateLang,
  UpdatePassword,
} from "../models/Users";
import {
  createFriendRequest,
  getFriendInvitations,
  AllreadyRequested,
  removeFriendship,
  acceptFriendshipRequest,
  markInvitationsAsSeen,
  CheckFriendshipStatus,
} from "../models/Friendships";
import { activityManager } from "../activityManager";
import { tournamentManager } from "../tournamentManager";
import { setAlias } from "../models/UserAliase";
import {
  getUserSettings as getSettings,
  saveRemoteTheme,
} from "../models/UsersGameSettings";
import { validateRequest } from "server/validation/api";
import { SearchQuerySchema } from "../lib/validations/chat";
import { stat } from "fs";

import bcrypt from 'bcrypt';

// fastify-multipart to handle avatar uploads
import { pipeline } from 'stream/promises';
import { createWriteStream } from 'fs';
import { mkdir } from 'fs/promises';
import path from 'path';
import fs from 'fs';




interface Params {
  id: string;
}

export const getUserById = async (
  req: FastifyRequest<{ Params: Params }>,
  reply: FastifyReply
) => {
  try {
    const { id }: { id: string } = req.params as { id: string };

    const current_user = await FindById(id);

    if (!current_user) {
      return reply
        .status(404)
        .send({ error: `User with id ${id} not found` });
    }
    return reply.status(200).send(current_user);
  } catch (err: any) {
    console.error("getUSer : ", err.message);
    return reply.status(500).send({ error: err.message });
  }
};

// Get all users from db
export const getUsers = async (req: FastifyRequest, reply: FastifyReply) => {
  try {
    // Fetch raw users (includes sensitive columns we must NOT return directly)
    const users = await getAllUsers();

    // Whitelist only non‑sensitive public profile fields
    const sanitized = users.map((u: any) => {
      const uid = String(u.id);
      let inMatch = false;
      let inTournament = false;
      try {
        const lock = activityManager.isUserLocked(uid);
        inMatch = lock.reason === "match";
        inTournament = tournamentManager.isUserLocked(uid) || false;
      } catch {}
      return {
        id: u.id,
        username: u.username,
        alias: u.alias ?? null,
        avatarurl: u.avatarurl,
        status: u.status,
        inMatch,
        inTournament,
        // Intentionally exclude: email, password, refreshToken, last_seen, createdAt
      };
    });
    return { users: sanitized };
  } catch (err: any) {
    console.error("getAllUsers : ", err.message);
    return reply.status(500).send({ error: err });
  }
};

export const newAlias = async (req: FastifyRequest, reply: FastifyReply) => {
  const { alias } = req.body as { alias: string };
  if (!alias) {
    return reply.status(400).send({ error: "alias and userId are required" });
  }

  if (alias.length < 1 || alias.length > 10) {
    return reply.status(400).send({ error: "Alias must be between 1 and 10 characters long" });
  }

  try {
    await setAlias(alias, req.user_infos.id);
    try {
      tournamentManager.updateAlias(String(req.user_infos.id), alias);
    } catch {}
    return reply.status(201).send({ message: "Alias set", alias });
  } catch (err: Error | any) {
    console.error("newAlias Error : ", err.message);

    // Handle specific SQLITE constraint errors
    if (
      err.message &&
      err.message.includes("UNIQUE constraint failed: userAliases.alias")
    ) {
      return reply.status(400).send({
        message: "This alias is already taken. Please choose a different one.",
      });
    }

    return reply.status(500).send({ error: err.message });
  }
};

export const ChangeBio = async (req: FastifyRequest, reply: FastifyReply) => {
  const { bio } = req.body as { bio: string };
  if (!bio) {
    return reply.status(400).send({ error: "bio is required" });
  }

  if (bio.length > 90 || bio.length < 1) {
    return reply.status(400).send({ error: "Bio must be between 1 and 90 characters long" });
  }
  try {
    const userId = req.user_infos.id;
    const user = await FindById(userId);
    if (!user) {
      return reply.status(404).send({ error: "User not found" });
    }

    await UpdateBio(bio, userId);

    return reply.status(201).send({ message: "Bio updated", bio });
  } catch (err: Error | any) {
    console.error("ChangeBio Error : ", err.message);
    return reply.status(500).send({ error: err.message });
  }
}


export const changeLang = async (req: FastifyRequest, reply: FastifyReply) => {
  const { lang } = req.body as { lang: string };
  if (!lang) {
    return reply.status(400).send({ error: "lang is required" });
  }

  if (!['en', 'fr', 'it'].includes(lang)) {
    return reply.status(400).send({ error: "Unsupported language" });
  }

  try {
    const userId = req.user_infos.id;
    const user = await FindById(userId);
    if (!user) {
      return reply.status(404).send({ error: "User not found" });
    }

    await UpdateLang(lang, userId);

    return reply.status(201).send({ message: "Language updated", lang });
  } catch (err: Error | any) {
    console.error("changeLang Error : ", err.message);
    return reply.status(500).send({ error: err.message });
  }
}

// decline , setDate
export const AcceptRequest = async (
  req: FastifyRequest,
  reply: FastifyReply
) => {
  const { otherId } = req.body as { otherId: string };
  const { id: meinId } = req.params as { id: string };
  if (!meinId || !otherId) {
    return reply
      .status(400)
      .send({ message: "meinId and otherId are required" });
  }
  const user_1 = await FindById(meinId);
  const user_2 = await FindById(otherId);
  if (!user_1 || !user_2) {
    return reply
      .status(404)
      .send({ message: "One of the users does not exist" });
  }
  if (meinId === otherId) {
    return reply
      .status(400)
      .send({ message: "You cannot accept a friend request to yourself" });
  }
  console.log("**------ AcceptRequest: ", meinId, otherId);
  try {
    const requestSentByMe = await AllreadyRequested(meinId, otherId); // me
    const requestSentToMe = await AllreadyRequested(otherId, meinId); // other
    if (!requestSentByMe && !requestSentToMe) {
      return reply.status(400).send({ error: "No friend request to accept" });
    }
    if (requestSentByMe) {
      return reply
        .status(400)
        .send({ message: "You cannot accept a friend request you sent" });
    }
    if (!requestSentToMe) {
      return reply.status(400).send({ error: "No friend request to accept" });
    }

    const friendships = await acceptFriendshipRequest(otherId, meinId);
    return reply
      .status(200)
      .send({ success: true, message: "Friend request accepted" });
  } catch (err: Error | any) {
    console.error("FriendRequest Error : ", err.message);
    return reply.status(500).send({ error: err.message });
  }
};

// accept  , setDate
export const NewFriendRequest = async (
  req: FastifyRequest,
  reply: FastifyReply
) => {
  const { recvId } = req.body as { recvId: string };
  const { id: forwId } = req.params as { id: string };

  if (!forwId || !recvId) {
    return reply
      .status(400)
      .send({ error: "forwId and recvId are required" });
  }

  try {
    const user_1 = await FindById(forwId);
    const user_2 = await FindById(recvId);
    if (!user_1 || !user_2) {
      return reply
        .status(404)
        .send({ error: "One of the users does not exist" });
    }
    if (forwId === recvId) {
      return reply
        .status(400)
        .send({ error: "You cannot send a friend request to yourself" });
    }

    // await getFriendRequests(forwId)

    // requester to receiver
    const alreadyRequested = await AllreadyRequested(forwId, recvId);
    if (alreadyRequested) {
      return reply.status(400).send({ error: "Friend request already sent" });
    }

    // receiver to requester
    const alreadyReceived = await AllreadyRequested(recvId, forwId);
    if (alreadyReceived) {
      return reply
        .status(400)
        .send({ error: "User has already sent you a friend request" });
    }

    const friendships = await createFriendRequest(forwId, recvId);
    return reply
      .status(200)
      .send({ success: true, message: "Friend request sent", friendships });
  } catch (err: Error | any) {
    console.error("FriendRequest Error : ", err.message);
    return reply.status(500).send({ error: err.message });
  }
};

// Remove , Decline friend request
export const RemoveRequst = async (
  req: FastifyRequest,
  reply: FastifyReply
) => {
  const { otherId } = req.body as { otherId: string };
  const { id: meinId } = req.params as { id: string };

  if (!meinId || !otherId) {
    return reply
      .status(400)
      .send({ message: "meinId and otherId are required" });
  }

  const user_1 = await FindById(meinId);
  const user_2 = await FindById(otherId);
  if (!user_1 || !user_2) {
    return reply
      .status(404)
      .send({ message: "One of the users does not exist" });
  }
  if (meinId === otherId) {
    return reply
      .status(400)
      .send({ message: "You cannot remove a friend request to yourself" });
  }

  try {
    const requestSentByMe = await AllreadyRequested(meinId, otherId); // me
    const requestSentToMe = await AllreadyRequested(otherId, meinId); // you
    if (!requestSentByMe && !requestSentToMe) {
      return reply.status(400).send({ error: "No friend request to remove" });
    }

    await removeFriendship(meinId, otherId);
    return reply.status(200).send({ success: true, message: "Friend request removed" });
  } catch (err: Error | any) {
    console.error("FriendRequest Error : ", err.message);
    return reply.status(500).send({ error: err.message });
  }
};

// Get all pending invitations for a user
export const FriendRequests = async (
  req: FastifyRequest,
  reply: FastifyReply
) => {
  const { id: UserId } = req.params as { id: string };

  if (!UserId) {
    return reply.status(400).send({ error: "UserId is required" });
  }

  try {
    const friends = await getFriendInvitations(UserId);
    return reply.status(200).send({ friends });
  } catch (err: Error | any) {
    console.error("getFriendInvitations Error : ", err.message);
    return reply.status(500).send({ error: err.message });
  }
};

// Update Seen to true
export const UpdateSeen = async (req: FastifyRequest, reply: FastifyReply) => {
  const { id: UserId } = req.query as { id: string };

  if (!UserId) {
    return reply.status(400).send({ error: "UserId is required" });
  }

  try {
    await markInvitationsAsSeen(UserId);
    return reply
      .status(200)
      .send({ message: "Friend requests marked as seen" });
  } catch (err: Error | any) {
    console.error("getFriendInvitations Error : ", err.message);
    return reply.status(500).send({ error: err.message });
  }
};

// search for users by name
export const SearchRequest = async (
  req: FastifyRequest,
  reply: FastifyReply
) => {
  const { q } = req.query as { q: string };
  const { id } = req.user_infos as { id: string }; // current user id

  if (!q) {
    return reply.status(400).send({ error: "Search query is required" });
  }

  try {
    const users = await SearchByName(q, id);
    return reply.status(200).send(users);
  } catch (err: Error | any) {
    console.error("SearchRequest Error : ", err.message);
    return reply.status(500).send({ error: err.message });
  }
};

// Get remote theme for user
export const getUserSettings = async (
  req: FastifyRequest,
  reply: FastifyReply
) => {
  const { id } = req.params as { id: string };

  if (!id) {
    return reply.status(400).send({ error: "User ID is required" });
  }

  try {
    const settings = await getSettings(id);
    console.log(`[getUserSettings] Settings for user ${id}:`, settings);
    
    // Transform database response to match schema
    return reply.status(200).send({
      id: parseInt(id),
      theme: settings?.remote_theme_id || 'pacman',
      language: settings?.language || 'en',
    });
  } catch (err: any) {
    console.error("getUserSettings Error:", err.message);
    return reply.status(500).send({ error: err.message });
  }
};

// Update remote theme for user
export const updateRemoteTheme = async (
  req: FastifyRequest,
  reply: FastifyReply
) => {
  const { id } = req.params as { id: string };
  const { themeId } = req.body as { themeId: string };

  console.log(`[updateRemoteTheme] Request received - User ID: ${id}, Theme ID: ${themeId}`);

  if (!id || !themeId) {
    console.log(`[updateRemoteTheme] Missing required fields - id: ${id}, themeId: ${themeId}`);
    return reply
      .status(400)
      .send({ message: "User ID and theme ID are required" });
  }

  try {
    await saveRemoteTheme(id, themeId);
    console.log(`[updateRemoteTheme] ✅ Theme successfully saved for user ${id}`);
    return reply
      .status(200)
      .send({ message: "Remote theme updated successfully", themeId });
  } catch (err: any) {
    console.error("updateRemoteTheme Error:", err.message);
    return reply.status(500).send({ error: err.message });
  }
};

export const searchChatUsers = async (
  request: FastifyRequest<{ Querystring: { query: string } }>,
  reply: FastifyReply
) => {
  const search = request.query;
  const { id } = request.user_infos;

  const validatedSearch = validateRequest(SearchQuerySchema, search);

  if (validatedSearch.success === false) {
    return reply.status(400).send({ error: validatedSearch.error });
  }

  try {
    const users = await selectSearchChatUsers(id, validatedSearch.data.query);
    const newUsers = users.map((u) => ({
      id: String(u.id),
      username: u.username,
      avatarurl: u.avatarurl,
      status: u.status,
      last_seen: u.last_seen,
      is_blocked_by_me: u.is_blocked_by_me,
    }));
    return reply.status(200).send({ users: newUsers });
  } catch (err: any) {
    return reply.status(500).send({ error: err.message });
  }
};

export const CheckFriendStatus = async (request: FastifyRequest, reply: FastifyReply) => {
  const { id} = request.params as { id: string };
  const { otherId } = request.query as { otherId: string };

  if (!id || !otherId) {
    return reply.status(400).send({ error: "Both UserId and otherId are required" });
  }

  try {
    const FriendStatus = await CheckFriendshipStatus(id, otherId);

    if (!FriendStatus) {
      return reply.status(200).send({ 
        status: 'none',
      });
    }

    return reply.status(200).send({ 
      status: FriendStatus.status,
      friendship: {
        id: FriendStatus.id,
        status: FriendStatus.status,
        created_at: FriendStatus.createdAT,
      }
    });
  } catch (err: Error | any) {
    console.error("CheckFriendStatus Error : ", err.message);
    return reply.status(500).send({ error: err.message });
  }
}



export const uploadAvatar = async (request: FastifyRequest, reply: FastifyReply) => {
  try {

    const { id } = request.params as { id: string };
    

    // Get file from multipart form
    const data = await request.file();
    
    if (!data) {
      return reply.status(400).send({ error: 'No file uploaded' });
    }

    // Validate field name
    if (data.fieldname !== 'avatar') {
      return reply.status(400).send({ error: 'Invalid field name. Expected "avatar".' });
    }

    // Validate file type (optional but recommended)
    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedMimeTypes.includes(data.mimetype)) {
      return reply.status(400).send({ error: 'Invalid file type. Only images allowed.' });
    }

    // Ensure upload directory exists
    const uploadDir = './uploads/avatars';
    await mkdir(uploadDir, { recursive: true });

    const oldAvatar = await getAvatar(id)

    // Delete old avatar file if exists and is not default
    if (oldAvatar && oldAvatar !== '/uploads/avatars/default.png') {
      try {
        // Remove leading slash and convert to relative path for file system operations
        const oldAvatarPath = oldAvatar.startsWith('/') ? `.${oldAvatar}` : oldAvatar;
        await fs.promises.unlink(oldAvatarPath);
      } catch (err) {
        console.error(`Error deleting old avatar ${oldAvatar}:`, err);
      }
    }

    // Create safe filename
    const filename = `${id}-${Date.now()}${path.extname(data.filename)}`;
    const saveTo = path.join(uploadDir, filename);

    // Save file using pipeline (handles backpressure and errors properly)
    await pipeline(data.file, createWriteStream(saveTo));
    
    // Update user's avatar URL in database
    const avatarUrl = `/${saveTo}`;
    await UpdateAvatar(avatarUrl, id);
    
    console.log(`✅ Avatar uploaded successfully for user ${id}: ${avatarUrl}`);
    
    return reply.status(200).send({ 
      success: true,
      message: 'Avatar uploaded successfully', 
      avatarUrl: avatarUrl
    });

  } catch (err: any) {
    console.error('Upload error:', err);
    console.error('Error stack:', err.stack);
    return reply.status(500).send({ error: err.message || 'Error uploading avatar' });
  }
};



export const newPassword = async (request: FastifyRequest, reply: FastifyReply) => {
  const { id } = request.params as { id: string };
  const { pass } = request.body as { pass: string };

  if (!pass) {
    return reply.status(400).send({ error: "Password is required" });
  }
  try {
    const salt = await bcrypt.genSalt(10);
    const hashedPass = await bcrypt.hash(pass, salt);
    await UpdatePassword(hashedPass, id)
    return reply.status(201).send({ message: "Password updated" });
  }
  catch (err: any) {
    console.error("newPassword Error : ", err.message);
    return reply.status(500).send({ error: err.message });
  }
}


export const MatchPassword = async (request: FastifyRequest, reply: FastifyReply) => {
  const { id } = request.params as { id: string };
  const { pass } = request.body as { pass: string };

  if (!pass) {
    return reply.status(400).send({ error: "Password is required" });
  }
  try {
    const user = await FindById(id);
    if (!user) {
      return reply.status(404).send({ error: "User not found" });
    }
    const isMatch = await bcrypt.compare(pass, user.password);
    if (!isMatch) {
      return reply.status(200).send({ match: false, message: "Invalid Old Password" });
    }
    return reply.status(200).send({ match: true, message: "Password matches" });
  }
  catch (err: any) {
    console.error("MatchPassword Error : ", err.message);
    return reply.status(500).send({ error: err.message });
  }
}