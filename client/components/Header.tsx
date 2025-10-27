import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LanguageSelector } from "./LanguageSelector";
import { IoSearch } from "react-icons/io5";
import api from "@/utils/Axios";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "react-hot-toast";
import { IoMdNotificationsOutline } from "react-icons/io";
import { useStore } from "@/store/useStore";
import Badge from "@mui/material/Badge";
import { FaUserCircle } from "react-icons/fa";
import { queryClient } from "@/App";

type UserFriendShip = {
  id: string; // other user id
  username: string;
  requester_id: string;
  receiver_id: string;
  avatarurl: string;
  alias: string;
  status: string;
  friendship_status: string;
};

interface SearchResult {
  id: string;
  username: string;
  alias?: string;
  avatarurl: string;
  status: string;
  friendship_status?: string;
  requester_id: string;
  receiver_id: string;
}

type invits = {
  id: string; // friendships id
  username: string;
  requester_id: string;
  receiver_id: string;
  avatarurl: string;
  status: string;
  seen: number;
};

type search = {
  id: string; // other user id
  requester_id: string;
  receiver_id: string;
  status: string;
  username: string;
  avatarurl: string;
};

type FriendsRequest = {
  friends: invits[];
};

interface HeaderProps {
  hideLanguageSelector?: boolean;
  is404Page?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  hideLanguageSelector = false,
  is404Page = false,
}) => {
  const [searchResult, setSearchResult] = useState<SearchResult[]>([]);
  const location = useLocation();
  const { t } = useTranslation();
  const { state, dispatch, setPersist, notifDispatch, notifState } = useAuth();
  const [notfN, setNotfN] = useState<number>(0);
  const [showNotifPanel, setShowNotifPanel] = useState<boolean>(false);
  const [searchPanel, setSearchPanel] = useState<boolean>(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const { socket } = useStore();

  const notfRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLDivElement | null>(null);
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);

  // Check if we're on the login/auth pages
  const isLoginPage = location.pathname === "/login";
  const isVerifyEmailPage = location.pathname === "/verify-email";
  const isVerifyOTPPage = location.pathname === "/verify-login-otp";
  const isAuthPage = isLoginPage || isVerifyEmailPage || isVerifyOTPPage;

  // ✅ Toggle panel only when clicking the icon
  const handleToggleNotf = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowNotifPanel((prev) => !prev);
  };

  // ✅ Handle click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      e.stopPropagation();

      if (notfRef.current && !notfRef.current.contains(e.target as Node)) {
        setShowNotifPanel(false);
      }
      if (searchRef.current && e.target === searchRef.current) {
        setSearchPanel(false);
        searchInputRef.current!.value = "";
        setSearchResult([]);
      }

      // Check if clicked on any of the linkRefs (profile link)
      const clickedLink = linkRefs.current.some(
        (ref) => ref && ref === e.target
      );
      if (clickedLink) {
        console.log("✅ Clicked on a linkRef element");
        searchInputRef.current!.value = "";
        setSearchResult([]);
        setSearchPanel(false);
      }
    }

    document.addEventListener("click", handleClickOutside);
    return () => {
      document.removeEventListener("click", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    // Fetch initial friend requests
    const requestedFriends = async () => {
      if (!state.user?.user?.id || !state.user?.accessToken) {
        console.log(
          "User ID or access token not available yet, skipping friend requests fetch"
        );
        return;
      }

      // Ensure token is set in axios before making the call
      if (!api.defaults.headers.common["Authorization"]) {
        return;
      }

      try {
        const { data } = await api.get<FriendsRequest>(
          `/users/user/freindRequests/${state.user.user.id}`
        );

        // Sum the 'seen' values using reduce
        const n = data.friends.reduce(
          (acc: number, friend: invits) => acc + friend.seen,
          0
        );
        setNotfN(n);

        notifDispatch({ type: "Clear_Notifications" });
        notifDispatch({ type: "SET_NOTIFICATIONS", payload: data.friends });
      } catch (err: any) {
        console.error("requestedFriends error:", err.message);
        // Clear notifications on error to avoid showing stale data
        notifDispatch({ type: "Clear_Notifications" });
        setNotfN(0);
      }
    };

    // Small delay to ensure token is set in axios first
    const timeoutId = setTimeout(() => {
      requestedFriends();
    }, 150);

    return () => clearTimeout(timeoutId);
  }, [state.user?.user?.id, state.user?.accessToken]);

  useEffect(() => {
    if (!socket) return;

    const handleFriendInvite = (data: { from: invits }) => {
      toast.success(
        t("toasts.friendRequestReceived", { username: data.from.username }),
        {
          style: {
            background: "#1f2937",
            color: "#f9fafb",
            border: "1px solid #10b981",
            fontWeight: "600",
          },
          iconTheme: {
            primary: "#10b981",
            secondary: "#1f2937",
          },
          duration: 3000,
        }
      );
      notifDispatch({ type: "Add_Notification", payload: data.from });

      setSearchResult((prev) =>
        prev.map((user) =>
          user.id === data.from.requester_id
            ? {
                ...user,
                friendship_status: "pending",
                receiver_id: data.from.receiver_id,
                requester_id: data.from.requester_id,
              }
            : user
        )
      );

      setNotfN((prev) => prev + 1);
    };

    const handleInviteDeclined = (data: { invitation: invits }) => {
      toast.error(
        t("toasts.friendRequestDeclined", {
          username: data.invitation.username,
        }),
        {
          style: {
            background: "#1f2937",
            color: "#f9fafb",
            border: "1px solid #ef4444",
            fontWeight: "600",
          },
          iconTheme: {
            primary: "#ef4444",
            secondary: "#1f2937",
          },
          duration: 3000,
        }
      );

      setSearchResult((prev) =>
        prev.map((user) =>
          user.id === data.invitation.receiver_id
            ? { ...user, friendship_status: null }
            : user
        )
      );
      notifDispatch({
        type: "Remove_Notification",
        payload: data.invitation.receiver_id,
      });
    };

    const handleInviteCanceled = (data: { invitation: invits }) => {
      notifDispatch({
        type: "Remove_Notification",
        payload: data.invitation.requester_id,
      });
      toast.error(
        t("toasts.friendRequestCanceled", {
          username: data.invitation.username,
        }),
        {
          style: {
            background: "#1f2937",
            color: "#f9fafb",
            border: "1px solid #ef4444",
            fontWeight: "600",
          },
          iconTheme: {
            primary: "#ef4444",
            secondary: "#1f2937",
          },
          duration: 3000,
        }
      );

      setSearchResult((prev) =>
        prev.map((user) =>
          user.id === data.invitation.requester_id
            ? { ...user, friendship_status: null }
            : user
        )
      );

      setNotfN((prev) => (prev > 0 ? prev - 1 : 0));
    };

    const handleInviteAccepted = (data: { invitation: invits }) => {
      toast.success(
        t("toasts.friendRequestAccepted", {
          username: data.invitation.username,
        }),
        {
          style: {
            background: "#1f2937",
            color: "#f9fafb",
            border: "1px solid #10b981",
            fontWeight: "600",
          },
          iconTheme: {
            primary: "#10b981",
            secondary: "#1f2937",
          },
          duration: 3000,
        }
      );

      setSearchResult((prev) =>
        prev.map((user) =>
          user.id === data.invitation.receiver_id
            ? { ...user, friendship_status: "accepted" }
            : user
        )
      );
    };

    // Register all socket listeners
    socket.on("friend_invite", handleFriendInvite);
    socket.on("recipient_declined_invitation", handleInviteDeclined);
    socket.on("requester_invite_canceled", handleInviteCanceled);
    socket.on("friend_invite_accepted", handleInviteAccepted);

    // 🧹 Cleanup ALL listeners
    return () => {
      socket.off("friend_invite", handleFriendInvite);
      socket.off("recipient_declined_invitation", handleInviteDeclined);
      socket.off("requester_invite_canceled", handleInviteCanceled);
      socket.off("friend_invite_accepted", handleInviteAccepted);
    };
  }, [socket, t, notifDispatch]); // Added t and notifDispatch to dependencies

  const navigationItems = [
    {
      id: "home",
      pageLabel: t("pages.home"),
      path: "/",
    },
    {
      id: "tournaments",
      pageLabel: t("pages.tournaments"),
      path: "/events",
    },
    {
      id: "tournamentResults",
      pageLabel: t("tournamentResults.title"),
      path: "/tournament",
    },
    {
      id: "matchmaking",
      pageLabel: "Online Game",
      path: "/matchmaking",
    },
    {
      id: "localgame",
      pageLabel: t("localgame.title"),
      path: "/localgame",
    },
    {
      id: "chat",
      pageLabel: t("pages.messages"),
      path: "/chat",
    },
    {
      id: "games",
      pageLabel: t("pages.games"),
      path: "/play",
    },
    {
      id: "settings",
      pageLabel: t("pages.settings"),
      path: "/settings",
    },
    {
      id: "profile",
      pageLabel: t("pages.profile"),
      path: "/profile",
    },
    {
      id: "cli",
      pageLabel: t("pages.cli"),
      path: "/authcli",
    },
  ];

  // Get current page name based on location
  const getCurrentPageName = () => {
    const currentItem = navigationItems.find((item) => {
      if (item.path === "/" && location.pathname === "/") return true;
      if (item.path !== "/" && location.pathname.startsWith(item.path))
        return true;
      // Special case for profile pages (both /profile and /users/:id)
      if (item.id === "profile" && location.pathname.startsWith("/users/"))
        return true;
      return false;
    });
    return currentItem?.pageLabel || t("pages.dashboard");
  };

  function debounce<T extends (...args: any[]) => void>(
    fn: T,
    delay: number
  ): (...args: Parameters<T>) => void {
    let timer: ReturnType<typeof setTimeout>;
    return function (...args: Parameters<T>) {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delay);
    };
  }

  const handleSearchKeyUp = debounce(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      searchByUsername((e.target as HTMLInputElement).value);
    },
    500
  );

  // Search users by username
  const searchByUsername = async (username: string): Promise<void> => {
    if (username.trim() === "") {
      setSearchResult([]);
      return;
    }

    try {
      const { data } = await api.get<
        Array<{
          id: number;
          username: string;
          alias?: string;
          avatarurl?: string;
          status?: string;
          friendship_status?: string;
          requester_id?: number;
          receiver_id?: number;
        }>
      >(`/users/user/search?q=${username}`, {});
      // Convert number IDs to strings for consistency with the rest of the component
      const convertedData: SearchResult[] = data.map((user) => ({
        ...user,
        id: user.id.toString(),
        avatarurl: user.avatarurl || "",
        status: user.status || "",
        requester_id: user.requester_id?.toString() || "",
        receiver_id: user.receiver_id?.toString() || "",
      }));
      setSearchResult(convertedData);
    } catch (err: any) {
      setSearchResult([]);
      console.error("searchByUsername error:", err.message);
    }
  };

  const RequesterDeclineInvitation = async (friendship: search) => {
    socket.emit("requester_cancel_invite", {
      from: friendship.requester_id,
      to: friendship.receiver_id,
    });
    try {
      const { data } = await api.delete<UserFriendShip>(
        `/users/user/freindRequests/${state.user?.user.id}`,
        {
          data: { otherId: friendship.id },
        }
      );
      setSearchResult((prev) => [
        ...prev.map((user) => {
          if (user.id === friendship.id) {
            return { ...user, friendship_status: null };
          }
          return user;
        }),
      ]);
      console.log("RequesterDeclineInvitation: ", friendship);
      // requester ID
      notifDispatch({
        type: "Remove_Notification",
        payload: friendship.requester_id,
      });
    } catch (err: any) {
      console.error("declineInvitation error:", err.message);
    }
  };

  const AcceptInvitation = async (friendship: search, case_2?: number) => {
    // case_2 is for notif panel, because notf id is not the same as friendship id
    if (case_2 && case_2 === 1) {
      friendship.id = friendship.requester_id;
    }
    try {
      const { data } = await api.post(
        `/users/user/acceptFriend/${state.user?.user.id}`,
        {
          otherId: friendship.id,
        }
      );
      setSearchResult((prev) => [
        ...prev.map((user) => {
          if (user.id === friendship.id) {
            return { ...user, friendship_status: "accepted" };
          }
          return user;
        }),
      ]);
      socket.emit("accept_friend", {
        from: friendship.requester_id,
        to: friendship.receiver_id,
      });
      // refresh friends list
      socket.emit("user_online", String(state.user?.user.id));

      console.log("AcceptInvitation: ", data);
      // requester ID
      notifDispatch({
        type: "Remove_Notification",
        payload: friendship.requester_id,
      });
      setNotfN((prev) => (prev > 0 ? prev - 1 : 0));
      console.log("AcceptInvitation: ", data);
    } catch (err: any) {
      console.error("AcceptInvitation error:", err.message);
    }
  };

  const RecipientDeclineInvitation = async (
    friendship: search,
    case_2?: number
  ) => {
    if (case_2 && case_2 === 1) {
      friendship.id = friendship.requester_id;
    }
    socket.emit("recipient_decline_invite", {
      from: friendship.requester_id,
      to: friendship.receiver_id,
    });
    try {
      const { data } = await api.delete(
        `/users/user/freindRequests/${state.user?.user.id}`,
        {
          data: { otherId: friendship.id },
        }
      );
      setSearchResult((prev) => [
        ...prev.map((user) => {
          if (user.id === friendship.id) {
            return { ...user, friendship_status: null };
          }
          return user;
        }),
      ]);

      // requester ID
      notifDispatch({
        type: "Remove_Notification",
        payload: friendship.requester_id,
      });
      setNotfN((prev) => (prev > 0 ? prev - 1 : 0));
      console.log("declineInvitation: ", data);
    } catch (err: any) {
      console.error("declineInvitation error:", err.message);
    }
  };

  const InviteFriend = async (Id: string) => {
    console.log("Inviting friend with IDDDDDDDDDDDDDDDD: ", state.user?.user);
    var current = state.user?.user;
    const { id, avatarurl, username, ...rest } = current;

    const invitationData = {
      from: current,
      to: Id,
    };
    try {
      const { data } = await api.post(
        `/users/user/freindRequests/${state.user?.user.id}`,
        { recvId: Id },
        {
          headers: { Authorization: `Bearer ${state.user?.accessToken}` },
        }
      );
      setSearchResult((prev) => [
        ...prev.map((user) => {
          if (user.id === Id) {
            console.log("Userrrrrrrrrrrr : ", user);
            return {
              ...user,
              friendship_status: "pending",
              receiver_id: data.friendships.receiver_id,
              requester_id: data.friendships.requester_id,
            };
          }
          return user;
        }),
      ]);
      socket.emit("invite_friend", invitationData);
      // back

      console.log("InviteFriend: ", invitationData);
    } catch (e: any) {
      console.error("InviteFriend error:", e.message);
      if (e.response?.data?.message) {
        toast.error(e.response.data.message, {
          style: {
            background: "#1f2937",
            color: "#f9fafb",
            border: "1px solid #ef4444",
            fontWeight: "600",
          },
          iconTheme: {
            primary: "#ef4444",
            secondary: "#1f2937",
          },
          duration: 3000,
        });
      } else {
        toast.error(t("toasts.friendRequestError"), {
          style: {
            background: "#1f2937",
            color: "#f9fafb",
            border: "1px solid #ef4444",
            fontWeight: "600",
          },
          iconTheme: {
            primary: "#ef4444",
            secondary: "#1f2937",
          },
          duration: 3000,
        });
      }
    }
  };

  return (
    <div className="h-16 bg-[#1a1a1a] border-b-2 border-yellow-400 flex items-center justify-between px-6 w-full">
      <div className="flex items-center">
        {/* Logo */}
        <div className="flex-shrink-0 w-12 h-12 bg-black rounded-full border-2 border-yellow-400 flex items-center justify-center">
          <span className="text-white text-sm font-bold">NTX</span>
        </div>

        {/* Page Name */}
        <span className="ml-4 text-white font-semibold text-lg">
          {is404Page
            ? "404"
            : isLoginPage
            ? t("navbar.authentication")
            : isVerifyEmailPage
            ? t("navbar.emailVerification")
            : isVerifyOTPPage
            ? t("navbar.twoFactorAuth")
            : getCurrentPageName()}
        </span>
      </div>

      {/* Conditional rendering: Hide search/profile/notif on login page and 404 page */}
      {!isAuthPage && !is404Page && (
        <>
          {/* Search Bar */}
          <div
            ref={searchRef}
            className={`search-panel absolute w-full h-full top-0 left-0 bg-[hsla(215,15%,40%,0.5)] backdrop-blur-sm z-[51] font-mono transition duration-300 ease-in-out ${
              searchPanel ? "open" : "close"
            }`}
          >
            {
              // searchResult.length > 0 &&
              <div className="search_results flex flex-col border-[1px] border-[rgb(250_204_21_/_42%)] max-w-[651px] shadow-[0px_4px_16px_hsla(200,10%,4%,0.2)] rounded-[12px] border-[rgb(55_65_81)] mx-auto mt-[10rem] max-h-48 overflow-y-auto  z-[2] bg-[#161616bf] w-[50rem] min-h-[30rem] p-4">
                <div className="bg-transparent border-b-[1px] border-[#1616168a] focus-within:border-[rgb(250_204_21_/_42%)] outline-none rounded-[1rem] relative">
                  <IoSearch className="text-[1.5rem] text-white absolute left-3 top-1/2 -translate-y-1/2 text-xl" />
                  <input
                    ref={searchInputRef}
                    id="search"
                    type="text"
                    className="font-mono w-full  px-8 py-2 pl-12 bg-transparent text-white outline-none"
                    placeholder={t("navbar.searchPlaceholder")}
                    autoComplete="off"
                    onKeyUp={(e) => handleSearchKeyUp(e)}
                  />
                </div>

                <div className="search-users flex-1 mt-[2rem]">
                  {searchResult?.map((user, i) => {
                    console.log("------------------ user: ", user);
                    return user.friendship_status !== "blocked" ? (
                      <div
                        key={user.id}
                        className="flex gap-3 p-4 justify-between font-mono border border-transparent hover:border-[rgb(250_204_21_/_42%)] rounded-[1rem] items-center"
                      >
                        <Link
                          ref={(el) => (linkRefs.current[i] = el)}
                          to={`/users/${user.id}`}
                          className="text-white hover:underline font-mono"
                        >
                          {user.username}
                        </Link>

                        {user.friendship_status === "pending" &&
                        user?.requester_id == state.user.user.id.toString() ? (
                          <button
                            className="font-mono border border-[rgb(244_97_104)]  text-[rgb(244_97_104)] p-[5px] rounded-[5px] w-fit"
                            onClick={() => RequesterDeclineInvitation(user)}
                          >
                            {t("navbar.remove")}
                          </button>
                        ) : user.friendship_status === "pending" ? (
                          <div className="flex gap-4">
                            <button
                              className="font-mono border border-[rgb(244_97_104)] text-[rgb(244_97_104)] p-[5px] rounded-[5px] w-fit"
                              onClick={() => RecipientDeclineInvitation(user)}
                            >
                              {t("navbar.delete")}
                            </button>
                            <button
                              className="font-mono border border-[rgb(51_191_56)] text-[rgb(51_191_56)] p-[5px] rounded-[5px] w-fit"
                              onClick={() => AcceptInvitation(user)}
                            >
                              {t("navbar.confirm")}
                            </button>
                          </div>
                        ) : user.friendship_status === null ? (
                          <button
                            className="font-mono border border-[rgb(51_191_56)] text-[rgb(51_191_56)] p-[5px] rounded-[5px] w-fit"
                            onClick={() => InviteFriend(user.id)}
                          >
                            {t("navbar.invite")}
                          </button>
                        ) : user.friendship_status === "accepted" ? (
                          <span className="font-mono text-[rgb(2_136_209)] border border-[rgb(2_136_209)] p-[5px] rounded-[5px] w-fit flex justify-center select-none">
                            {t("navbar.friend")}
                          </span>
                        ) : (
                          ""
                        )}
                      </div>
                    ) : null;
                  })}
                </div>
              </div>
            }
          </div>

          {/* Language Selector */}
          <div className="relative right flex items-center gap-4">
            <Link
              to={`/users/${state.user?.user?.id}`}
              className="border rounded-full border-[rgb(55_65_81)] p-[0.3rem]"
            >
              <FaUserCircle className="text-white text-2xl cursor-pointer" />
            </Link>

            <div
              onClick={() => setSearchPanel(true)}
              className="search cursor-pointer flex gap-2 items-center p-2 border border-[rgb(55_65_81)] rounded-md w-60 select-none"
            >
              <IoSearch className="text-white text-xl" />
              <span className="flex-1 text-[0.7rem]">
                {t("navbar.searchPlaceholder")}
              </span>
            </div>

            <div className="notifications" ref={notfRef}>
              {/* Future notifications can go here */}
              <Badge
                badgeContent={notfN}
                onClick={handleToggleNotf}
                sx={{
                  "& .MuiBadge-badge": {
                    backgroundColor: "#EBCA24",
                    color: "#000000",
                  },
                }}
                className="text-white text-xl cursor-pointer p-[0.6rem] border border-[rgb(55_65_81)] rounded-md flex items-center justify-center"
              >
                <IoMdNotificationsOutline className="text-xl" />
              </Badge>
              <div
                className={`notif-panel ${
                  showNotifPanel ? "open" : ""
                } h-80 flex-col z-[1]  !bg-[#161616bf] text-white text-xs flex top-12 overflow-y-scroll`}
              >
                <div className="notif-list mt-4">
                  {notifState?.notifications &&
                    notifState.notifications.length === 0 && (
                      <div className="text-center p-4 text-gray-400">
                        {t("navbar.noNotifications") || "No notifications"}
                      </div>
                    )}
                  {notifState?.notifications.map((notf) => {
                    console.log(
                      "notf:====:::::::::::::::::::::::::::::: ",
                      notf
                    );
                    return (
                      <div
                        key={notf.id}
                        className="notf flex items-center justify-between mb-4 border-b p-4 border-b-[#1616168a]"
                      >
                        <div className="user-notf flex items-center gap-4 ">
                          <img
                            src={
                              import.meta.env.VITE_SERVER_URL +
                              "" +
                              notf.avatarurl
                            }
                            alt="profile_pic"
                            className="w-8 rounded-[50%]"
                          />
                          <p className="text-white">{notf?.username}</p>
                        </div>

                        <div className="actions flex gap-4">
                          <button
                            className="font-mono border hover:border-[rgb(244_97_104)] border-[rgb(244_97_104_/_28%)] text-[rgb(244_97_104_/_28%)] hover:text-[rgb(244_97_104)] p-[5px] rounded-[5px] w-fit"
                            onClick={() => RecipientDeclineInvitation(notf, 1)}
                          >
                            {t("navbar.delete")}
                          </button>
                          <button
                            className="font-mono border hover:border-[rgb(51_191_56)] border-[rgb(51_191_56_/_28%)] text-[rgb(51_191_56_/_28%)] hover:text-[rgb(51_191_56)] p-[5px] rounded-[5px] w-fit"
                            onClick={() => AcceptInvitation(notf, 1)}
                          >
                            {t("navbar.confirm")}
                          </button>
                        </div>
                      </div>
                    );
                    // }
                  })}
                </div>
              </div>
            </div>
            <LanguageSelector />
          </div>
        </>
      )}

      {/* Show only Language Selector on login page (unless explicitly hidden) */}
      {isAuthPage && !hideLanguageSelector && (
        <div className="relative right flex items-center gap-4">
          <LanguageSelector />
        </div>
      )}

      {/* Show only Language Selector on 404 page */}
      {is404Page && (
        <div className="relative right flex items-center gap-4">
          <LanguageSelector />
        </div>
      )}
    </div>
  );
};

export default Header;
