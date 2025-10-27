import { Link } from "react-router-dom";
import { useOnlineFriends } from "@/store/useOnlineFriends.ts";
import { RootStore, useStore } from "@/store/useStore.ts";
import { Users } from "lucide-react";
import { formatStartedSince } from "@/utils/chat/FormatStartedChatTime";
import { User } from "@/lib/validations/chat.ts";
import { useTranslation } from "react-i18next";
import { useUsers } from "@/store/useUsers";

export const ChatRightSidebar = ({ startedSince }) => {
  const { t } = useTranslation();
  const selectedUser = useStore((state: RootStore) => state.selectedUser);
  const setSelectedUser = useStore((state: RootStore) => state.setSelectedUser);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
    error,
  } = useOnlineFriends();

  const allFriends = data?.pages.flat() ?? [];

  return (
    <div
      className={`flex flex-col space-y-[32px] h-[829px] w-[295px] ${
        isError || (isLoading && "bg-gray_3/80 px-4 rounded-[20px]")
      }`}
    >
      {isError ? (
        <div className="flex items-center justify-center h-full w-full">
          <span className="text-red-500">Error: {error.message}</span>
        </div>
      ) : isLoading ? (
        <div className="flex items-center justify-center h-full w-full">
          <div className="animate-spin rounded-full size-10 border-4 border-white/70 border-t-transparent"></div>
        </div>
      ) : (
        <>
          {selectedUser && (
            <div className="flex flex-col items-center bg-gray_3/80 rounded-[20px] w-[295px] h-[280px] space-y-[50px]">
              <span className="mt-4 block text-[20px] w-full text-center">
                {t("chat.chatInfo")}
              </span>
              <div className="flex flex-col w-[240px] space-y-4">
                <div className="">
                  <span className=" text-[14px] w-[250px] h-[17px]">
                    {t("chat.conversationStarted")}
                  </span>
                </div>
                {startedSince ? (
                  <div className="flex w-full">
                    <span className="self-end text-[14px] text-end w-full h-[17px]">
                      {formatStartedSince(startedSince)}
                    </span>
                  </div>
                ) : (
                  <span className=" text-[14px] w-full h-[17px] text-end">
                    {t("chat.notStartedYet")}
                  </span>
                )}
              </div>

              <Link to={`/users/${selectedUser?.id}`}>
                <div className="flex items-center justify-center  bg-profile_link hover:bg-yellow_1/50 rounded-[15px] w-[240px] h-[38px]">
                  <button>
                    <span className="text-[16px] h-[19px]">
                      {t("chat.profileLink")}
                    </span>
                  </button>
                </div>
              </Link>
            </div>
          )}
          <div
            className={`flex-1 flex flex-col items-center bg-gray_3/80 rounded-[20px] w-[295px] ${
              selectedUser ? "h-[494px]" : "h-full"
            }`}
          >
            {allFriends?.length === 0 ? (
              <div className="flex flex-col justify-center items-center text-white/70 p-4 gap-4 h-full">
                <Users size={40} />
                <span className=" text-[16px] w-115px] text-center">
                  {t("chat.noFriendsOnline")}
                </span>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-center mt-6 w-[209px] h-[24px]">
                  <span className=" text-[20px]    ">
                    <span className="text-yellow_4">
                      {allFriends[0].online_friends}
                    </span>{" "}
                    {allFriends[0].online_friends > 1
                      ? t("chat.onlineFriends")
                      : t("chat.onlineFriend")}
                  </span>
                </div>

                <div className="overflow-y-auto scrollbar-hidden self-start h-full w-full my-4 px-4">
                  <div className="space-y-2">
                    {allFriends?.map((friend: User) => (
                      <div
                        onClick={() => setSelectedUser(friend)}
                        key={friend.id}
                        className="relative flex items-center rounded-[15px] hover:bg-gray_1 transition-colors cursor-pointer h-[75px]"
                      >
                        <div className="flex items-center gap-4 pl-4">
                          <img
                            src={
                              friend.avatarurl?.startsWith("http")
                                ? friend.avatarurl
                                : `${import.meta.env.VITE_API_URL?.replace(
                                    "/api",
                                    ""
                                  )}${friend.avatarurl}`
                            }
                            alt={friend.username}
                            className="rounded-full size-[50px]"
                          />
                          <div className="w-[160px] h-[19px]">
                            <span className="block text-[16px] truncate">
                              {friend.username}
                            </span>
                          </div>
                        </div>
                        <div className="absolute size-[10px] rounded-full bg-green-500 bottom-3 left-14" />
                      </div>
                    ))}
                  </div>
                  {hasNextPage && (
                    <div className="py-4 flex items-center justify-center">
                      <button
                        onClick={() => fetchNextPage()}
                        disabled={isFetchingNextPage}
                      >
                        {isFetchingNextPage ? (
                          <div className="flex items-center justify-center h-full">
                            <div className="animate-spin rounded-full size-6 border-4 border-white/70 border-t-transparent"></div>
                          </div>
                        ) : (
                          <span className="block text-[16px] text-white/70 hover:text-white">
                            {t("chat.more")}
                          </span>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
};
