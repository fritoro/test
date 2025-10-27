export type User = {
  id: number;
  username: string;
  email: string;
  alias: string;
  avatarurl?: string;
  status: string;
  inMatch: boolean;
  inTournament: boolean;
  last_seen?: string | null;
  refreshToken?: string;
  createdAt: string;
};

export type Message = {
  id: number;
  sender_id: number;
  receiver_id: number;
  content: string;
  timestamp: string;
  conversation_id: number;
};

export type UResponse = {
	msg: string;
	user: {
		id:number,
		username:string,
		email: string;
		avatarurl?: string | null;
		status: string;
		alias: string | null;
		bio: string;
		language: string;
		twofa_method?: number;
		twofa_secret?: string | null;
	};
	accessToken: string;
}

export type AuthState = {
	user: UResponse | null;
	loading: boolean;
	error: string | null;
};

export type Action = 
  | { type: 'Start_Login'}
  | { type: 'Success_Login', payload: UResponse }
  | { type: 'Failed_Login', payload: string }
  | { type: 'Persist_Login', payload: UResponse}
  | { type: 'Update_User_Bio' , payload: string }
  | { type: 'Update_User_Alias', payload: string }
  | { type: 'Update_User_Avatar', payload: string }
  | { type: 'CHANGE_LANG', payload: string }
  | { type: 'LOGOUT' }


export type ContextType = {
	state: AuthState,
	dispatch: React.Dispatch<Action>,
	persist: boolean,
	setPersist: React.Dispatch<React.SetStateAction<boolean>>,
	notifState: NotState,
	notifDispatch: React.Dispatch<NotAction>,
}

/// notifications ***************

export type notification = {
	id: string, // notification id
	requester_id: string,
	receiver_id: string,
	username: string,
	status: string,
	avatarurl: string,
	seen: number
}

export type NotState = {
	notifications: notification[],
	loading: false,
	error: string | null,
};

export type NotAction = | {type:'Add_Notification', payload: notification}
						| {type:'Remove_Notification', payload: string}
						| {type:'Clear_Notifications'}
						| {type:'Failed_Notification', payload: string}
            | {type:'SET_NOTIFICATIONS', payload: notification[]}

/// notifications ***************