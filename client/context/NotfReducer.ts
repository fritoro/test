import { NotAction, NotState } from "@/types/types";

export const NotfReducer = (state: NotState, action: NotAction) => {
	switch(action.type)
	{
		case 'Add_Notification':
			return {...state, notifications: [...state.notifications, action.payload]};
		case 'Remove_Notification':
			return {...state, notifications: state.notifications.filter((notf) => notf.requester_id !== action.payload)};
		// Or better - add a new action type:
		case 'SET_NOTIFICATIONS':
			return {...state, notifications: action.payload};
		case 'Clear_Notifications':
			return {...state, notifications: []};
		default:
			return state;
	}
}
