import { useEffect } from "react";
import { RootStore, useStore } from "../../store/useStore.ts";
import { queryClient } from "@/App";
import { Ban, MessageCircleWarning } from "lucide-react";
import { formatLastSeen } from "@/utils/chat/lastSeenFormat.ts";
import { ChatSearch } from "./ChatSearch";
import { ChatUser } from "@/lib/validations/chat.ts";
import { useTranslation } from "react-i18next";
interface dataProps {
  hasNextPage: boolean;
  fetchNextPage: () => void;
  isFetchingNextPage: boolean;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
}

export const ChatLeftSidebar = ({
  chatUsersData,
  typedUserId,
}: {
  chatUsersData: dataProps;
  typedUserId: string;
}) => {
  const { t } = useTranslation();
  const user = useStore((state: RootStore) => state.user);
  const socket = useStore((state: RootStore) => state.socket);
  const chatUsers = useStore((state: RootStore) => state.chatUsers);
  const selectedUser = useStore((state: RootStore) => state.selectedUser);
  const setSelectedUser = useStore((state: RootStore) => state.setSelectedUser);
  const updateUser = useStore((state: RootStore) => state.updateUser);

  useEffect(() => {
    const currentSelectedUser = localStorage.getItem("selectedUser");
    if (currentSelectedUser) {
      const parsedUser = JSON.parse(currentSelectedUser);
      if (parsedUser && parsedUser.id) {
        setSelectedUser(parsedUser);
      }
    }
  }, [setSelectedUser]);

  const filteredUsers = chatUsers?.filter(
    (u) => String(u.id) !== String(user?.id)
  );


  return (
    <div className="flex flex-col w-[370px] h-[829px] ">
      <ChatSearch />

      <div
        className={`flex flex-col bg-gray_3/80 rounded-[20px] p-3 overflow-y-auto custom-scrollbar mt-[21px] h-[764px] gap-3${
          chatUsersData.isLoading || chatUsersData.isError
            ? "items-center justify-center"
            : ""
        } `}
      >
        {chatUsersData.isError ? (
          <div className="text-red-500">
            Error: {chatUsersData.error?.message}
          </div>
        ) : chatUsersData.isLoading ? (
          <div className="flex items-center justify-center h-full ">
            <div className="animate-spin rounded-full size-8 border-4 border-white/70 border-t-transparent"></div>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-4 h-full">
            <MessageCircleWarning className="text-white/70" size={40} />
            <span className="text-white/70  w-[200px] text-center text-[16px]">
              {t("chat.noUsersAvailable")}
            </span>
          </div>
        ) : (
          <>
            {filteredUsers?.map((u: ChatUser) => {
              return (
                <div
                  key={u.id}
                  className={`flex items-center shrink-0 rounded-[20px] cursor-pointer transition-colors px-6 duration-200 hover:bg-gray_1 h-[100px]  ${
                    selectedUser?.id === u.id && "bg-gray_1"
                  }`}
                  onClick={() => setSelectedUser(u)}
                >
                  <div className="relative flex items-center justify-between w-full">
                    <div className="flex flex-1 items-center justify-between gap-4">
                      <img
                        src={
                          u?.avatarurl?.startsWith("http")
                            ? u.avatarurl
                            : `${import.meta.env.VITE_API_URL?.replace(
                                "/api",
                                ""
                              )}${u?.avatarurl}`
                        }
                        alt="Profile"
                        className="rounded-full size-[50px]"
                      />
                      {u.status === "online" && (
                        <div className="absolute size-[10px] rounded-full bg-green-500 left-10 bottom-0 border-4 border-transparent"></div>
                      )}
                      <div className="flex flex-col space-y-2 flex-grow">
                        <div className="w-full h-[18px]">
                          <span className="block truncate text-[15px] w-[140px]">
                            {u.username}
                          </span>
                        </div>
                        <div className="w-[140px] h-[18px]">
                          <span className="block text-white/80 truncate text-[12px]">
                            {typedUserId &&
                            String(u?.id) === String(typedUserId) ? (
                              <span className="block text-yellow_4 truncate text-[12px]">
                                {t("chat.typing")}
                              </span>
                            ) : u.id === u.last_message_sender_id ? (
                              `${u.last_message_content}`
                            ) : (
                              `${t("chat.you")} : ${u.last_message_content}`
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div
                      className={`flex flex-col items-end justify-center ${
                        (u.is_blocked_by_me || Number(u.unread_count) > 0) &&
                        "gap-3"
                      }`}
                    >
                      {u.status === "online" ? (
                        <span className="text-[12px] w-[100px] text-end text-green-500">
                          {t("chat.online")}
                        </span>
                      ) : (
                        <span className="text-[11px] w-[100px] text-end truncate">
                          {formatLastSeen(u.last_seen, t)}{" "}
                        </span>
                      )}
                      {Number(u.unread_count) > 0 ? (
                        <div
                          className={`size-[20px] bg-yellow_4 rounded-full flex items-center justify-center`}
                        >
                          <span
                            className={`m-0 text-black  ${
                              Number(u.unread_count) > 9
                                ? "text-[10px]"
                                : "text-[12px]"
                            } font-bold`}
                          >
                            {Number(u.unread_count) > 9 ? "+9" : u.unread_count}
                          </span>
                        </div>
                      ) : null}
                      {u.is_blocked_by_me ? (
                        <Ban size={20} className="text-red-500/80 m-0" />
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </>
        )}
        {chatUsersData.hasNextPage && (
          <div className="flex items-center justify-center p-3">
            <button
              onClick={() => chatUsersData.fetchNextPage()}
              disabled={chatUsersData.isFetchingNextPage}
            >
              {chatUsersData.isFetchingNextPage ? (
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
    </div>
  );
};
