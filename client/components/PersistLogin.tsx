import { useEffect, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import useRefreshToken from "../hooks/useRefreshToken";
import { Outlet, useLocation, Navigate } from "react-router-dom";
import { LoadingAnimation } from "./LoadingAnimation";
import { pongThemes } from "@/lib/themes";

const PersistLogin = () => {
  const [loading, setLoading] = useState(true);
  const {
    state: { user },
    persist,
  } = useAuth(); // peresit:true -> mean user still login
  const refresh = useRefreshToken();
  const currentTheme = pongThemes[0]; // Default theme

  const location = useLocation();

  useEffect(() => {
    var isMounted: boolean = true;

    const refreshToken = async () => {
      try {
        await refresh();
      } catch (err) {
        console.log(err);
      } finally {
        isMounted && setLoading(false);
      }
    };
    console.log(user?.accessToken);
    console.log(persist);
    !user?.accessToken && persist ? refreshToken() : setLoading(false);

    return () => {
      isMounted = false;
    };
  }, []);

  return loading ? (
    <div 
      className="min-h-screen flex items-center justify-center px-4"
      style={{
        background: `linear-gradient(135deg, ${currentTheme.colors.background} 0%, #1a1a2e 100%)`,
      }}
    >
      <div className="text-center bg-black/30 backdrop-blur-sm rounded-2xl p-8 border border-yellow-400/30">
        <LoadingAnimation 
          theme={currentTheme} 
          size="lg" 
          text="Initializing..."
        />
      </div>
    </div>
  ) : persist == true && user?.accessToken ? (
    <Outlet />
  ) : (
    <Navigate to="/login" state={{ from: location }} replace />
  );
};

export default PersistLogin;
