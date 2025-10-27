import axios from "axios";
import { useAuth } from "../hooks/useAuth";
import api, { setAuthToken } from "@/utils/Axios";
import { useStore } from "../store/useStore.ts";

axios.defaults.withCredentials = true;

const useRefreshToken = () => {
  const { dispatch } = useAuth();
  const { setUser, connect } = useStore();

  const refresh = async () => {
    try {
      console.log("🔄 Refreshing token...");
      const { data } = await api.get("/token/new", { withCredentials: true });

      console.log("✅ Token refresh response received", !!data?.accessToken);

      // IMPORTANT: Set token in Axios IMMEDIATELY before any other operations
      if (data?.accessToken) {
        setAuthToken(data.accessToken);
        console.log("🔑 Token set in Axios after refresh");
      }

      // Update context state
      dispatch({ type: "Persist_Login", payload: data });

      // Initialize store to prevent null access errors
      if (data?.user) {
        const userWithStringId = {
          ...data.user,
          id: String(data.user.id),
        };
        setUser(userWithStringId);

        const socketUrl =
          import.meta.env.VITE_SOCKET_URL || "http://localhost:3000";
        connect(socketUrl, { accessToken: data.accessToken });
      }

      return data;
    } catch (err) {
      console.error("❌ Token refresh error:", err);
      throw err;
    }
  };

  return refresh;
};

export default useRefreshToken;