import type { FastifyInstance } from "fastify"
import {getUserById, getUsers, newAlias, NewFriendRequest, RemoveRequst, FriendRequests, SearchRequest, getUserSettings, updateRemoteTheme, AcceptRequest, uploadAvatar, newPassword, MatchPassword, CheckFriendStatus, ChangeBio, changeLang} from '../controllers/users'
import { verifyTokenAndAuthorization, verifyToken } from "../middleware/verifyToken"
import {
	getUserByIdSchema,
	getUsersSchema,
	newAliasSchema,
	getUserSettingsSchema,
	updateRemoteThemeSchema,
	newFriendRequestSchema,
	removeFriendRequestSchema,
	getFriendRequestsSchema,
	searchUsersSchema,
	newBioSchema,
	changeLangSchema,
	acceptFriendSchema,
	changeAvatarSchema,
	newPasswordSchema,
	checkPasswordSchema,
	checkFriendshipSchema
} from '../schemas/userSchemas'

interface Params {
	id: string;
}

export async function UserRoutes(fastify: FastifyInstance) {
	// Rate limiter for sensitive operations (same as auth)
	const passwordRateLimit = { config: { rateLimit: { max: 5, timeWindow: '1 minute' } } } as const;

	// users routes
	fastify.get<{ Params: Params }>(
		'/user/:id', // :id is a path parameter
		{ 
			preHandler: verifyToken,
			schema: getUserByIdSchema
		},
		getUserById);
	
	fastify.get('/', {
		preHandler: verifyToken,
		schema: getUsersSchema
	}, getUsers);

	fastify.post('/user/Newalias/:id', { 
		preHandler: verifyTokenAndAuthorization,
		schema: newAliasSchema
	}, newAlias);

	fastify.post('/user/Newbio/:id', { 
		preHandler: verifyTokenAndAuthorization,
		schema: newBioSchema
	}, ChangeBio);

	fastify.post('/user/changeLang/:id', { 
		preHandler: verifyTokenAndAuthorization,
		schema: changeLangSchema
	}, changeLang);

	// User settings routes
	fastify.get('/user/settings/:id', { 
		preHandler: verifyTokenAndAuthorization,
		schema: getUserSettingsSchema
	}, getUserSettings);
	
	fastify.put('/user/settings/:id/theme', { 
		preHandler: verifyTokenAndAuthorization,
		schema: updateRemoteThemeSchema
	}, updateRemoteTheme);

	// freindship routes
	fastify.post('/user/freindRequests/:id', { 
		preHandler: verifyTokenAndAuthorization,
		schema: newFriendRequestSchema
	}, NewFriendRequest)

	fastify.post('/user/acceptFriend/:id', { 
		preHandler: verifyTokenAndAuthorization,
		schema: acceptFriendSchema
	}, AcceptRequest)
	
	fastify.delete('/user/freindRequests/:id', { 
		preHandler: verifyTokenAndAuthorization,
		schema: removeFriendRequestSchema
	}, RemoveRequst)
	
	fastify.get('/user/freindRequests/:id', {
		preHandler: verifyTokenAndAuthorization,
		schema: getFriendRequestsSchema
	}, FriendRequests)
	
	fastify.get('/user/search', {
		preHandler: verifyToken,
		schema: searchUsersSchema
	}, SearchRequest)

	fastify.post('/user/ChangeAvatar/:id',{
		preHandler: verifyTokenAndAuthorization,
		schema: changeAvatarSchema
	}, uploadAvatar)

	fastify.post('/user/newpass/:id',{
		...passwordRateLimit,
		preHandler: verifyTokenAndAuthorization,
		schema: newPasswordSchema
	}, newPassword)

	fastify.post('/user/checkpass/:id',{
		...passwordRateLimit,
		preHandler: verifyTokenAndAuthorization,
		schema: checkPasswordSchema
	}, MatchPassword)

	fastify.get('/user/checkFriendship/:id',{
		schema: checkFriendshipSchema
	},
	CheckFriendStatus)
}

