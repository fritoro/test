import { RootStore, useStore } from "@/store/useStore.ts";
import api from "@/utils/Axios";
import { Ban, Search, Users } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SearchQuerySchema, type ChatUser } from "@/lib/validations/chat";
import { useTranslation } from "react-i18next";
import { formatLastSeen } from "@/utils/chat/lastSeenFormat";

export const ChatSearch = () => {
  const { t } = useTranslation();
  const setSelectedUser = useStore((state: RootStore) => state.setSelectedUser);

  const [loadedChatUsers, setLoadedChatUsers] = useState<ChatUser[]>([]);
  const [isLoadingChatUsers, setIsLoadingChatUsers] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const searchChatRef = useRef<HTMLDivElement>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchChatRef.current &&
        !searchChatRef.current.contains(event.target as Node)
      ) {
        setCollapsed(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [searchChatRef]);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.toLowerCase();
    setSearchTerm(value);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (value !== "") {
      setCollapsed(true);
      setIsLoadingChatUsers(true);

      debounceTimerRef.current = setTimeout(() => {
        searchByUsername(value);
      }, 500);
    } else {
      setCollapsed(false);
      setLoadedChatUsers([]);
      setIsLoadingChatUsers(false);
    }
  };

  const handleSelectedUser = (user: ChatUser) => {
    setSelectedUser({
      id: user.id,
      username: user.username,
      avatarurl: user.avatarurl,
    });
    setLoadedChatUsers([]);
    setCollapsed(false);
    setSearchTerm("");
  };

  const searchByUsername = (query: string) => {
    try {
      const validatedQuery = SearchQuerySchema.parse({ query });

      api
        .get(`/chat/users/searchChatUsers?query=${validatedQuery.query}`)
        .then(({ data }) => {
          setLoadedChatUsers(data.users);
          setIsLoadingChatUsers(false);
        })
        .catch((error) => {
          console.error("Search API error or validation failed:", error);
          setIsLoadingChatUsers(false);
          setLoadedChatUsers([]);
        });
    } catch (validationError) {
      console.error("Search query validation failed:", validationError);
      setIsLoadingChatUsers(false);
      setLoadedChatUsers([]);
    }
  };

  return (
    <div className="z-40 relative bg-gray_2 rounded-[10px]  ">
      <div className="relative flex w-full items-center p-2">
        <Search className="absolute left-2 text-white h-5 w-5" />
        <input
          onChange={(e) => handleSearch(e)}
          type="text"
          value={searchTerm}
          placeholder={t("chat.search")}
          className="placeholder-white w-full pl-8 pr-2 py-1 text-sm focus:outline-none bg-transparent"
        />
      </div>
      {collapsed && (
        <div
          ref={searchChatRef}
          className="absolute bg-gray_2 shrink-0 flex flex-col text-white text-sm w-full  max-h-[300px] rounded-[10px] overflow-auto scrollbar-hidden items-center mt-2"
        >
          {isLoadingChatUsers ? (
            <div className="flex items-center justify-center h-full p-4">
              <span className="text-white/70 text-center text-[16px]">
                {t("toasts.loading")}
              </span>
            </div>
          ) : loadedChatUsers.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 h-full p-4">
              <Users className="text-white/70" size={40} />
              <span className="text-white/70  text-center text-[16px]">
                {t("chat.noFriendsFound")}
              </span>
            </div>
          ) : (
            loadedChatUsers?.map((user: ChatUser, index: number) => {
              return (
                <div className="w-full" key={user.id}>
                  <div
                    onClick={() => handleSelectedUser(user)}
                    className="flex shrink-0 items-center justify-around  hover:bg-gray_3  cursor-pointer w-full h-[60px]"
                  >
                    <img
                      src={
                        user.avatarurl?.startsWith("http")
                          ? user.avatarurl
                          : `${import.meta.env.VITE_API_URL?.replace(
                              "/api",
                              ""
                            )}${user.avatarurl}`
                      }
                      alt={user.username}
                      className="rounded-full size-[40px]"
                    />
                    <span className="block  w-[100px] text-start truncate">
                      {user.username}
                    </span>
                    <div
                      className={`flex items-center ${
                        user.is_blocked_by_me
                          ? "justify-between"
                          : "justify-end"
                      } gap-2 w-[50px]`}
                    >
                      {user.status === "online" ? (
                        <span className="size-[10px] bg-green-500 rounded-full"></span>
                      ) : (
                        <span className="text-[10px]">
                          {formatLastSeen(user.last_seen, t)}
                        </span>
                      )}
                      {user.is_blocked_by_me && (
                        <Ban size={20} className="text-red-500/80 m-0" />
                      )}
                    </div>
                  </div>
                  {index !== loadedChatUsers.length - 1 && (
                    <hr className="border-t border-white/10 bottom-0" />
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
