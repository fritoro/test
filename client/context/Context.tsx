import { Reducer } from "./Reducer";
import { createContext, useEffect, useReducer, useState } from "react";
import { AuthState, ContextType, NotState } from "@/types/types";
import { useStore } from "../store/useStore.ts";
import { setAuthToken } from "../utils/Axios";
import { toast } from "react-hot-toast";
import { NotfReducer } from "./NotfReducer";
import i18n from "@/conf/i18n";

const initialState: AuthState = {
  user: null,
  loading: false,
  error: null,
};

const initialNotifState: NotState = {
  notifications: [],
  loading: false,
  error: null,
};

export const UserContext = createContext<ContextType | null>(null);

export const ContextProvider = ({ children }) => {

  const [persist, setPersist] = useState(
    JSON.parse(localStorage.getItem("persist")) || false
  );
  // user reducer to manage user state
  const [state, dispatch] = useReducer(Reducer, initialState);

  const [notifState, notifDispatch] = useReducer(
    NotfReducer,
    initialNotifState
  );

  const { connect, disconnect, setUser } = useStore();

  // Set auth token IMMEDIATELY when state changes (synchronously)
  // This ensures the token is available before any component renders
  const accessToken = state.user?.accessToken;
  if (accessToken) {
    setAuthToken(accessToken);
  } else {
    setAuthToken(null);
  }

  useEffect(() => {
    if (state.user?.user) {
      // Small delay to ensure token is set in Axios before setUser triggers API calls
      setTimeout(() => {
        // Convert id to string if needed
        const userWithStringId = {
          ...state.user.user,
          id: String(state.user.user.id),
          createdAt: new Date().toISOString(), // Add required createdAt field
        };
        setUser(userWithStringId);
      }, 100); // Small delay to ensure token is properly set
    }
    // Depend on the entire user object to keep store updated, but socket connection only depends on ID
  }, [state.user?.user, state.user?.accessToken, setUser]);

  useEffect(() => {
    if (state.user?.user && state.user?.accessToken) {
      // Use environment variable for socket URL, fallback to localhost for development
      const socketUrl =
        import.meta.env.VITE_SOCKET_URL || "http://localhost:3000";
      // Small delay to avoid race where store not yet updated
      connect(socketUrl, {
        accessToken: state.user!.accessToken,
      });

      return () => {
        // Disconnect socket on unmount
      };
    }
    // Only depend on user ID and token, not the entire user object to avoid reconnecting on language/bio/alias changes
  }, [state.user?.user?.id, state.user?.accessToken, connect]);

  // Sync language from user DB to i18n when user logs in or language changes
  useEffect(() => {
    if (state.user?.user?.language) {
      const userLanguage = state.user.user.language;
      if (i18n.language !== userLanguage) {
        i18n.changeLanguage(userLanguage);
      }
    }
  }, [state.user?.user?.language]);

  return (
    <UserContext.Provider
      value={{
        state,
        dispatch,
        persist,
        setPersist,
        notifState,
        notifDispatch,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};
