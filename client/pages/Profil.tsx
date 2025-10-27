import LineCart from "@/components/charts/LineChart";
import PiePadding from "@/components/charts/PiePadding";
import React, { useEffect, useState } from "react";
import PaginatedTable from "@/components/Table";
import { GoPerson } from "react-icons/go";
import { useAuth } from "@/hooks/useAuth";
import api from "@/utils/Axios";
import { useParams, useNavigate } from "react-router-dom";
import { Skeleton } from "@mui/material";
import toast from "react-hot-toast";
import { useStore } from "@/store/useStore";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";

interface Record {
  wins: number;
  losses: number;
}

interface User {
  id: number;
  username: string;
  alias: string;
  email: string;
  avatarurl: string;
  password: string;
  status: string;
  bio?: string;
  language?: string;
}

interface UserResponse {
  user: User;
}

interface FriendStatus {
  id: number;
  requester_id: number;
  receiver_id: number;
  status: "pending" | "accepted" | "initial"; // or string if you want
  seen: number;
  createdAT: string;
}

interface FriendStatusResponse {
  status: string;
  friendship?: {
    id: number;
    status: string;
    created_at?: string;
  };
}

type UserRank = {
  user_id: number;
  rank: number;
};

const Profil = () => {
  const { state } = useAuth();
  const userId = state.user?.user.id;
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [user, setUser] = useState(state.user?.user);
  const [rank, setRank] = useState<number | null>(null);
  const [friendship_status, setFriendshipStatus] =
    useState<FriendStatus | null>(null);
  const [userNotFound, setUserNotFound] = useState(false);

  const { id } = useParams();
  const { socket } = useStore();
  const location = useLocation();

  console.log("Profile user ID from params:", id);
  const [data, setData] = useState<{
    total: number;
    wins: number;
    losses: number;
  }>({ total: 0, wins: 0, losses: 0 });

  useEffect(() => {
    const fetchChartData = async () => {
      try {
        const response = await api.get<Record>(
          `/system/stats/winloss?userId=${user.id}`
        );
        console.log("Fetched pie chart data:", response.data);

        const total = response.data.wins + response.data.losses;
        // Handle division by zero for new accounts with no games
        const winRate = total > 0 ? ((response.data.wins / total) * 100).toFixed(2) : "0";
        const lossRate = total > 0 ? ((response.data.losses / total) * 100).toFixed(2) : "0";

        setData({ total, wins: Number(winRate), losses: Number(lossRate) });
      } catch (error) {
        console.error("Error fetching chart data:", error);
        setData({ total: 0, wins: 0, losses: 0 });
      }
    };

    fetchChartData();

    const fetchCurrentUser = async () => {
      if (Number(id) === state.user?.user.id || !id) {
        setUser(state.user?.user);
        setUserNotFound(false);
        return;
      }
      try {
        const response = await api.get<User>(`/users/user/${id}`);
        setUser({
          ...response.data,
          avatarurl:
            import.meta.env.VITE_SERVER_URL + "" + response.data.avatarurl,
          bio: response.data.bio || "",
          language: response.data.language || "en",
        });
        setUserNotFound(false);
      } catch (error: any) {
        console.error("Error fetching user data:", error);
        // If user not found (404), redirect to 404 page
        if (error.response?.status === 404) {
          setUserNotFound(true);
          navigate('/404', { replace: true });
        }
      }
    };

    fetchCurrentUser();

    const checkFriendStatus = async () => {
      if (Number(id) === state.user?.user.id || !id) {
        return;
      }
      try {
        const response = await api.get<FriendStatusResponse>(
          `/users/user/checkFriendship/${state.user?.user.id}?otherId=${id}`
        );
        console.log("Friend status data:", response.data);
        
        // Map the new response structure to the old FriendStatus format
        if (response.data.friendship) {
          setFriendshipStatus({
            id: response.data.friendship.id,
            status: response.data.friendship.status as "pending" | "accepted" | "initial",
            requester_id: 0, // These fields aren't in the new response
            receiver_id: 0,
            seen: 0,
            createdAT: response.data.friendship.created_at || '',
          });
        } else {
          setFriendshipStatus(null);
        }
      } catch (error) {
        console.error("Error fetching friend status:", error);
      }
    };

    checkFriendStatus();
  }, [user.id, id]);

  useEffect(() => {
    const fetchUserRank = async () => {
      try {
        const response = await api.get<UserRank[]>(
          `/system/stats/userRank?userId=${user.id}`
        );
        setRank(
          response.data.filter(
            (item: UserRank) => item.user_id === Number(user.id)
          )[0]?.rank
        );
        console.log("Fetched user rank:", response.data);
        console.log("Fetched user rank:", response.data);
        console.log("Fetched user rank:", response.data);
        console.log("Fetched user rank:", response.data);
        console.log("Fetched user rank:", response.data);
        console.log("Fetched user rank:", response.data);
        console.log("Fetched user rank:", response.data);
        console.log("Fetched user rank:", response.data);
        console.log("Fetched user rank:", response.data);
        console.log("Fetched user rank:", response.data);
        console.log("Fetched user rank:", response.data);
        console.log("Fetched user rank:", response.data);
        console.log("Fetched user rank:", response.data);
        console.log("Fetched user rank:", response.data);
        console.log("Fetched user rank:", response.data);
        console.log("Fetched user rank:", response.data);
        console.log("Fetched user rank:", response.data);
        console.log("Fetched user rank:", response.data);
        console.log("Fetched user rank:", response.data);
        console.log("Fetched user rank:", response.data);
      } catch (error) {
        console.error("Error fetching user rank:", error);
      }
    };
    fetchUserRank();
  }, [user.id, id]);

  const InviteFriend = (userId: string) => {
    if (!state.user?.user) return;

    // Prevent self-invite
    if (Number(userId) === state.user.user.id) {
      toast.error(t('toasts.cannotInviteSelf') || 'You cannot send a friend request to yourself', {
        style: {
          background: '#1f2937',
          color: '#f9fafb',
          border: '1px solid #ef4444',
          fontWeight: '600',
        },
        iconTheme: {
          primary: '#ef4444',
          secondary: '#1f2937',
        },
        duration: 3000,
      });
      return;
    }

    api.post(`/users/user/freindRequests/${state.user.user.id}`, {
      recvId: userId,
    })
    .then((invitationData) => {
      toast.success(t('toasts.friendRequestSent'), {
        style: {
          background: '#1f2937',
          color: '#f9fafb',
          border: '1px solid #10b981',
          fontWeight: '600',
        },
        iconTheme: {
          primary: '#10b981',
          secondary: '#1f2937',
        },
        duration: 3000,
      });
      setFriendshipStatus((prev) => ({ ...prev, status: "pending" } as FriendStatus));
      
      // Emit socket event for real-time notification
      if (socket) {
        socket.emit('invite_friend', {
          from: state.user.user,
          to: userId,
          status: 'pending'
        });
      }
    })
    .catch((e: any) => {
      console.error("InviteFriend error:", e.message);
      if (e.response?.data?.message) {
        toast.error(e.response.data.message, {
          style: {
            background: '#1f2937',
            color: '#f9fafb',
            border: '1px solid #ef4444',
            fontWeight: '600',
          },
          iconTheme: {
            primary: '#ef4444',
            secondary: '#1f2937',
          },
          duration: 3000,
        });
      } else {
        toast.error(t('toasts.friendRequestError'), {
          style: {
            background: '#1f2937',
            color: '#f9fafb',
            border: '1px solid #ef4444',
            fontWeight: '600',
          },
          iconTheme: {
            primary: '#ef4444',
            secondary: '#1f2937',
          },
          duration: 3000,
        });
      }
    });
  };

  return (
    <div className="h-[90%] bg-black text-white flex flex-col">
      {userNotFound ? (
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <h2 className="text-2xl font-bold mb-4">{t('errors.userNotFound', 'User Not Found')}</h2>
            <p className="text-gray-400">{t('errors.userNotFoundDescription', 'The user you are looking for does not exist.')}</p>
          </div>
        </div>
      ) : (
      <div className="select-none container dashboard h-full">
        {/************ Header ************/}
        <div className="header-card p-4 relative">
          <div className="header-content bg-gradient-to-r from-[#FFEA00] to-[#998C00] rounded-[1rem] h-[25rem]">
            <div className="stat-section border-[1px] border-[#161616] flex justify-between bg-[#161616bf] rounded-[1rem] p-4 absolute w-[102%] left-1/2 bottom-4 -translate-x-1/2 h-32">
              <div className="stats flex items-center gap-4">
                <div className="stat flex flex-col items-center gap-4">
                  <div className="stat-label">{t("profile.totalGames")}</div>
                  <div className="stat-value">{data.total}</div>
                </div>
                <div className="h-full w-[1px] bg-[white]"></div>
                <div className="stat flex flex-col items-center gap-4">
                  <div className="stat-label">{t("profile.win")}</div>
                  <div className="stat-value">{data.wins}%</div>
                </div>
                <div className="h-full w-[1px] bg-[white]"></div>
                <div className="stat flex flex-col items-center gap-4">
                  <div className="stat-label">{t("profile.loss")}</div>
                  <div className="stat-value">{data.losses}%</div>
                </div>
              </div>

              <div className="rank self-center flex gap-[1rem]">
                <span>{t("profile.ranked")}</span>
                {!rank ? (
                  <Skeleton
                    variant="text"
                    width={40} // adjust to your layout
                    height={24}
                    sx={{ bgcolor: "grey.800" }}
                  />
                ) : (
                  <span>{rank}</span>
                )}
              </div>
            </div>

            <div className="profile-section absolute w-fit -translate-x-1/2 -translate-y-1/2 left-1/2 top-[60%] flex flex-col items-center gap-4">
              <img
                src={user.avatarurl}
                className="rounded-full w-[10rem] h-[10rem]"
                alt=""
              />
              <div className="profile-info">
                <h2>{user.username}</h2>
              </div>
            </div>
          </div>
        </div>

        <div className="content-grid grid grid-cols-5 grid-rows-6 h-[60%] gap-4 mt-8">
          {/* About */}
          <div className="break-all card bg-[#161616] p-[1rem] rounded-[1rem] flex flex-col items-center justify-center gap-12 row-span-3">
            <div className="flex gap-4 items-center self-start">
              <GoPerson className="text-2xl" />
              <h3 className="">{t("profile.about")}</h3>
            </div>
            <div className="about-text">{user.bio}</div>
            {userId !== Number(id) &&
              location.pathname !== "/profile" &&
              (friendship_status?.status === "accepted" ? (
                <button className="play-button p-4 bg-gradient-to-br from-[#EBCA24] to-[#854914] cursor-none rounded-xl w-full">
                  {t("profile.friend")}
                </button>
              ) : friendship_status?.status === "pending" ? (
                <button className="play-button p-4 bg-gradient-to-br from-[#EBCA24] to-[#854914] cursor-none rounded-xl w-full opacity-50">
                  {t("profile.pending")}
                </button>
              ) : !friendship_status ? (
                <button
                  className="play-button p-4 bg-gradient-to-br from-[#EBCA24] to-[#854914] rounded-xl w-full"
                  onClick={() => InviteFriend(id)}
                >
                  {t("profile.addFriend")}
                </button>
              ) : null)}
          </div>

          {/* Win Rate */}
          <div className="card win-rate-card bg-[#161616] rounded-[1rem] col-span-2 row-span-3 p-4 flex flex-col justify-end items-center">
            <PiePadding title={t("profile.winRate")} userId={user.id} />
          </div>

          {/* Game History */}
          <div className="card history-card bg-[#161616] row-span-6 rounded-[1rem] col-span-2 flex flex-col gap-8">
            {/* <h3><span className="icon"></span>game history</h3> */}
            <PaginatedTable userId={user.id} />
          </div>

          {/* XP Card */}
          <div className="card xp-card bg-[#161616] row-span-3 rounded-[1rem] col-span-3">
            <LineCart userId={user.id} />
            {/* <div className="xp-value">69,455 XP</div>
                    <div className="wave-chart">
                        <svg className="wave" viewBox="0 0 400 80">
                            <path className="wave-path" d="M0,40 Q50,20 100,30 T200,35 T300,45 T400,50" />
                        </svg>
                    </div>
                    <div className="streak-info">
                        <span className="streak-label">streak</span>
                        <span className="streak-value">+8.34%</span>
                    </div> */}
          </div>
        </div>
      </div>
      )}
    </div>
  );
};

export default Profil;
