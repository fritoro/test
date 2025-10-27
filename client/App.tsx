import "./global.css";

import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import GamePage from "./pages/GamePage";
import RemoteGamePage from "./pages/RemoteGamePage";
import NotFound from "./pages/NotFound";
import Login from "./pages/Login";
import VerifyEmail from "./pages/VerifyEmail";
import VerifyLoginOTP from "./pages/VerifyLoginOTP";
import LandingPage from "./pages/LandingPage";
import PersistLogin from "./components/PersistLogin";
import PublicRoute from "./components/PublicRoute";
import MatchmakingPage from "./pages/MatchmakingPage";
import EventsPage from "./pages/EventsPage";
import TournamentPage from "./pages/TournamentPage";
import LocalGameSettingsPage from "./pages/LocalGameSettingsPage";
import AuthCliPage from "./pages/AuthCliPage";
import Settings from "./pages/Settings";
import { useRef } from "react";

// live chat imports
import { Toaster } from "react-hot-toast";
import { ChatPage } from "@/pages/ChatPage";
import { ContextProvider } from "./context/Context";
import { InviteNotification } from "@/components/InviteNotification";
import { TournamentInviteCards } from "@/components/TournamentInviteCards";
import { CliNavigator } from "@/components/CliNavigator";
import { VerticalSidebar } from "@/components/VerticalSidebar";
import { SidebarProvider } from "@/components/SidebarProvider";
import { Header } from "@/components/Header";
import { X } from "lucide-react";
import {
  eventListners,
  cleanupChatSocketListeners,
} from "@/services/chatSocketService";

export const queryClient = new QueryClient();

import "@/conf/i18n";
import HomePag from "./pages/HomePag";
import Profil from "./pages/Profil";
import { useStore } from "./store/useStore.ts";
import { useEffect } from "react";
import { User } from "@/lib/validations/chat.ts";
import ProfileGameSettings from "./components/ProfileGameSettings.tsx";
import ProfileUserSettings from "./components/ProfileUserSettings.tsx";

const App = () => {
  const socket = useStore((state) => state.socket);
  const user = useStore((state) => state.user);
  const isInChat = useStore((state) => state.isInChat);
  const loggedUser: User = {
    id: user?.id,
    username: user?.username,
    avatarurl: user?.avatarurl,
  };
  const addMessage = useStore((state) => state.addMessage);
  const selectedUser = useStore((state) => state.selectedUser);
  const chatUsers = useStore((state) => state.chatUsers);
  const socketState = useStore((state) => state.socketState);
  const currentPathRef = useRef<string>("/");
  const setIsBlockedByThem = useStore((state) => state.setIsBlockedByThem);
  const setIsBlocked = useStore((state) => state.setIsBlocked);

  useEffect(() => {
    if (!socket || !user) {
      console.log("Socket or user not available");
      return;
    }

    const chatSocketService = eventListners({
      socket,
      loggedUser,
      selectedUser,
      chatUsers,
      addMessage,
      isInChat,
      setIsBlockedByThem,
      setIsBlocked,
    });

    return () => {
      cleanupChatSocketListeners(socket);
    };
  }, [
    socket,
    loggedUser,
    selectedUser,
    chatUsers,
    addMessage,
    isInChat,
    setIsBlockedByThem,
    setIsBlocked,
  ]);

  return (
    <ContextProvider>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <LocationTracker currentPathRef={currentPathRef} />
          <ConditionalLayout />
          <InviteNotification />
          <TournamentInviteCards />
          <CliNavigator />
        </BrowserRouter>
        <Toaster position="top-center" reverseOrder={false} />
      </QueryClientProvider>
    </ContextProvider>
  );
};

function LocationTracker({
  currentPathRef,
}: {
  currentPathRef: React.MutableRefObject<string>;
}) {
  const location = useLocation();

  useEffect(() => {
    currentPathRef.current = location.pathname;
  }, [location.pathname, currentPathRef]);

  return null;
}

function ConditionalLayout() {
  const location = useLocation();

  // Pages that should not show Header and Sidebar
  const noLayoutPages = ["/", "/landing"];
  // Pages that should not show language selector in header
  const noLanguageSelectorPages = [
    "/login",
    "/verify-email",
    "/verify-login-otp",
  ];

  const shouldHideLayout = noLayoutPages.includes(location.pathname);
  const shouldHideLanguageSelector = noLanguageSelectorPages.includes(
    location.pathname
  );

  // Check if it's a 404 page (any non-matched route)
  const is404Page =
    ![
      "/",
      "/login",
      "/verify-email",
      "/verify-login-otp",
      "/home",
      "/play",
      "/settings",
      "/settings/game",
      "/settings/user",
      "/localgame",
      "/remote",
      "/matchmaking",
      "/events",
      "/tournament",
      "/chat",
      "/profile",
      "/authcli",
      "/invite",
    ].includes(location.pathname) && !location.pathname.startsWith("/users/");

  return (
    <SidebarProvider>
      {!shouldHideLayout && !is404Page && (
        <Header
          hideLanguageSelector={shouldHideLanguageSelector}
          is404Page={false}
        />
      )}
      {is404Page && <Header hideLanguageSelector={true} is404Page={true} />}
      {!shouldHideLayout && !is404Page && <VerticalSidebar />}

      <Routes>
        {/* Public routes - redirect to /home if logged in */}
        <Route element={<PublicRoute />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
        </Route>

        {/* Public routes that are accessible even when logged in */}
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/verify-login-otp" element={<VerifyLoginOTP />} />

        {/* Protected routes - require authentication */}
        <Route element={<PersistLogin />}>
          <Route path="/home" element={<HomePag />} />
          <Route path="/play" element={<GamePage />} />

          <Route path="/settings" element={<Settings />}>
            <Route index element={<ProfileUserSettings />} />
            <Route path="game" element={<ProfileGameSettings />} />
            <Route path="user" element={<ProfileUserSettings />} />
          </Route>

          <Route path="/localgame" element={<LocalGameSettingsPage />} />
          <Route path="/remote" element={<RemoteGamePage />} />
          <Route path="/matchmaking" element={<MatchmakingPage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/tournament" element={<TournamentPage />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/users/:id" element={<Profil />} />
          <Route path="/profile" element={<Profil />} />
          <Route path="/authcli" element={<AuthCliPage />} />
          <Route
            path="/invite"
            element={
              <div className="bg-gray-300 flex items-center justify-center text-lg text-gray-500" />
            }
          />
        </Route>

        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </SidebarProvider>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
