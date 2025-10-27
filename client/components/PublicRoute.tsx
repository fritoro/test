import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useState, useEffect } from "react";
import useRefreshToken from "../hooks/useRefreshToken";

/**
 * PublicRoute wrapper - redirects authenticated users to /home
 * Used for routes like /login, /landing that shouldn't be accessible when logged in
 */
const PublicRoute = () => {
  const { state, persist } = useAuth();
  const [isChecking, setIsChecking] = useState(false);
  const refresh = useRefreshToken();

  useEffect(() => {
    let isMounted = true;

    const checkAuth = async () => {
      // Only check if persist is enabled AND we don't have a token yet
      if (persist && !state.user?.accessToken) {
        setIsChecking(true);
        try {
          await refresh();
        } catch (err) {
          console.log("PublicRoute: Failed to refresh token", err);
        } finally {
          if (isMounted) {
            setIsChecking(false);
          }
        }
      }
    };

    checkAuth();

    return () => {
      isMounted = false;
    };
  }, []);

  // If currently checking auth, show nothing (brief moment)
  if (isChecking) {
    return null;
  }

  // If user is logged in, redirect to home
  if (state.user?.accessToken) {
    return <Navigate to="/home" replace />;
  }

  // Otherwise, render the public route
  return <Outlet />;
};

export default PublicRoute;
