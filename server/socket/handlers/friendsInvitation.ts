import { FastifyInstance } from "fastify";
import { SocketMaps } from "./util";
import { getCurrentInvitation } from "server/models/Friendships";
import {Friendship} from "server/models/Friendships";
import { selectBlock } from "server/models/chat/BlockedUsers";
import { FindById } from "server/models/Users";

type From = {
	id: number;
	username: string;
	email: string;
	avatarurl?: string;
	status: string;
	alias: string;
	createdAt: string;
}
// async function
export async function registerFriendsInvitationHandlers(app: FastifyInstance, socket: any, maps: SocketMaps) {
	
	socket.on('invite_friend', async (p:{from:From, to:string, status:string}) => {
		const fromUserId = maps.socketToUser.get(socket.id);
		if (!fromUserId) return socket.emit('error', 'Not authenticated');
		
		// CRITICAL: Prevent inviting yourself
		if (String(fromUserId) === String(p.to)) {
			return socket.emit('error', 'Cannot send friend invite to yourself');
		}
		
		// CRITICAL: Use authenticated userId, not client-provided data
		// Prevent spoofing by ignoring p.from and using actual socket auth
		const authenticatedFromId = String(fromUserId);
		
		try{
			// Validate recipient exists
			const recipientUser = await FindById(String(p.to));
			if (!recipientUser) {
				return socket.emit('error', 'Recipient user not found');
			}
			
			// Check if users have blocked each other
			const isBlocked = await selectBlock(Number(fromUserId), Number(p.to));
			const isBlockedReverse = await selectBlock(Number(p.to), Number(fromUserId));
			
			if (isBlocked || isBlockedReverse) {
				return socket.emit('error', 'Cannot send friend invite - user is blocked');
			}
			
			const currentInvitation:Friendship = await getCurrentInvitation(authenticatedFromId, p.to);

			// Notify the recipient
			console.log(';;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;')
			console.log('Current Invitation:', currentInvitation);
		  console.log('invite_friend event received with data:', p);
		  console.log(`Forwarding friend invite from ${authenticatedFromId} to ${p.to}`);
		  console.log(';;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;')
		  app.io.to(p.to.toString()).emit('friend_invite', { from:currentInvitation , timestamp: new Date().toISOString() });
		  socket.emit('invite_sent', { to: p.to });
		} catch(e)
		{
		  console.error("invite_friend error:", (e as Error).message);
		  socket.emit('error', 'Failed to send friend invite');
		}
	  
		// Forward invite to recipient
	});

	//// ********************************************************
	// When the recipient DECLINES the invite
	socket.on('recipient_decline_invite', async (p: {from: string, to: string}) => {
		const currentUserId = maps.socketToUser.get(socket.id);
		if (!currentUserId) return socket.emit('error', 'Not authenticated');
		
		// CRITICAL: Verify the current user is actually the recipient
		if (String(currentUserId) !== String(p.to)) {
			console.log(`Unauthorized decline attempt by user ${currentUserId} for invitation to ${p.to}`);
			return socket.emit('error', 'Unauthorized: You are not the recipient');
		}
		
		try {
			const currentInvitation:Friendship = await getCurrentInvitation(p.from, p.to);
			
			if (!currentInvitation) {
				return socket.emit('error', 'Invitation not found');
			}
	
			console.log('═══════════════════════════════════════════════════════════════');
			console.log('DECLINE INVITE');
			console.log('Invitation:', currentInvitation);
			console.log('Data:', p);
			console.log(`Recipient ${p.to} declined invite from ${p.from}`);
			console.log('═══════════════════════════════════════════════════════════════');
			
			// Notify the REQUESTER that their invite was declined
			app.io.to(p.from.toString()).emit('recipient_declined_invitation', { invitation: currentInvitation, timestamp: new Date().toISOString() });
			
		} catch(e) {
			console.error("decline_invite error:", (e as Error).message);
			socket.emit('error', 'Failed to decline invite');
		}
	});
	
	// When the requester CANCELS the invite
	socket.on('requester_cancel_invite', async (p: {from:string, to:string}) => {
		const currentUserId = maps.socketToUser.get(socket.id);
		if (!currentUserId) return socket.emit('error', 'Not authenticated');
		console.log("requester_cancel_invite event data:", p);
		
		// CRITICAL: Verify the current user is the requester
		if (String(currentUserId) !== String(p.from)) {
			console.log(`Unauthorized cancel attempt by user ${currentUserId} for invitation from ${p.from} to ${p.to}`);
			return socket.emit('error', 'Unauthorized: You are not the requester');
		}
		
		try {
			const currentInvitation = await getCurrentInvitation(p.from, p.to);
			
			if (!currentInvitation) {
				console.log(`No active invitation found for cancellation from ${p.from} to ${p.to}`);
				return socket.emit('error', 'Invitation not found');
			}
	
			console.log('═══════════════════════════════════════════════════════════════');
			console.log('CANCEL INVITE');
			console.log('Invitation:', currentInvitation);
			console.log('Data:', p);
			console.log(`Requester ${p.from} canceled invite to ${p.to}`);
			console.log('═══════════════════════════════════════════════════════════════');
			
			// Notify the RECIPIENT that the invite was canceled

			app.io.to(p.to.toString()).emit('requester_invite_canceled', { invitation: currentInvitation, timestamp: new Date().toISOString() });

			
			// Confirm to the requester
			// socket.emit('cancel_invite_success', { 
			// 	recipientId: p.recipientId,
			// 	timestamp: new Date().toISOString() 
			// });
			
		} catch(e) {
			console.error("cancel_invite error:", (e as Error).message);
			socket.emit('error', 'Failed to cancel invite');
		}
	});

	socket.on('accept_friend', async (p:{from:string, to:string}) => {
		const currentUserId = maps.socketToUser.get(socket.id);
		if (!currentUserId) return socket.emit('error', 'Not authenticated');
		
		// CRITICAL: Verify the current user is actually the recipient
		if (String(currentUserId) !== String(p.to)) {
			console.log(`Unauthorized accept attempt by user ${currentUserId} for invitation to ${p.to}`);
			return socket.emit('error', 'Unauthorized: You are not the recipient');
		}
		
		try {
			const currentInvitation:Friendship = await getCurrentInvitation(p.from, p.to);

			if (!currentInvitation) {
				return socket.emit('error', 'Invitation not found');
			}
			
			// Check if users have blocked each other
			const isBlocked = await selectBlock(Number(p.from), Number(p.to));
			const isBlockedReverse = await selectBlock(Number(p.to), Number(p.from));
			
			if (isBlocked || isBlockedReverse) {
				return socket.emit('error', 'Cannot accept friend invite - user is blocked');
			}
	
			console.log('═══════════════════════════════════════════════════════════════');
			console.log('ACCEPT INVITE');
			console.log('Invitation:', currentInvitation);
			console.log('Data:', p);
			console.log(`User ${p.to} accepted invite from ${p.from}`);
			console.log('═══════════════════════════════════════════════════════════════');
			
			// Notify the REQUESTER that their invite was accepted
			app.io.to(p.from.toString()).emit('friend_invite_accepted', { invitation: currentInvitation, timestamp: new Date().toISOString() });
			
		} catch(e) {
			console.error("accept_friend error:", (e as Error).message);
			socket.emit('error', 'Failed to accept invite');
		}
	});
}
