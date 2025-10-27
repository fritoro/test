import { AuthState, Action } from "@/types/types";
import i18n from "@/conf/i18n";

export const Reducer = (state:AuthState, action:Action) => {
	switch(action.type)
	{
		case 'Start_Login':
			return {user:null, loading:true, error:null}
		case 'Success_Login':
			// Set language immediately when user logs in
			if (action.payload.user?.language) {
				i18n.changeLanguage(action.payload.user.language);
			}
			return {user:{...action.payload, user : {...action.payload.user,
														avatarurl: import.meta.env.VITE_SERVER_URL+""+action.payload.user.avatarurl}
											}, loading:false, error:null}
		case 'Failed_Login':
			return {user:null, loading:false, error:action.payload}
		case 'Persist_Login':
			// Set language immediately when restoring session
			if (action.payload.user?.language) {
				i18n.changeLanguage(action.payload.user.language);
			}
			return {...state, user:{...action.payload, user : {...action.payload.user,
				avatarurl: import.meta.env.VITE_SERVER_URL+""+action.payload.user.avatarurl}
			}}
	case 'Update_User_Alias':
		return {...state, user: {...state.user!, user: {...state.user!.user, alias: action.payload}}}
	case 'Update_User_Bio':
		return {...state, user: {...state.user!, user: {...state.user!.user, bio: action.payload}}}
	case 'Update_User_Avatar':
		return {...state, user: {...state.user!, user: {...state.user!.user, avatarurl: action.payload}}}
	case 'CHANGE_LANG':
		if (!state.user) return state;
		// Update language immediately
		i18n.changeLanguage(action.payload);
		return {...state, user: {...state.user, user: {...state.user.user, language: action.payload}}}
	case 'LOGOUT':
		return {user: null, loading: false, error: null}
	default :
		return state
	}
}

// import.meta.env.VITE_SERVER_URL