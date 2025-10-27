import api from "@/utils/Axios";
import { InfiniteData, useInfiniteQuery } from "@tanstack/react-query";
import type { ChatUser } from "@/lib/validations";
import { RootStore, useStore } from "./useStore";

const CHAT_USERS_PAGE_SIZE = 10;

export const useChatUsers = () => {
  const user = useStore((state: RootStore) => state.user);
  const socketState = useStore((state: RootStore) => state.socketState);

  return useInfiniteQuery<
    ChatUser[],
    Error,
    InfiniteData<ChatUser[]>,
    string[],
    number
  >({
    queryKey: ["chatUsers", socketState],
    queryFn: async ({ pageParam = 0 }) => {
      try {
        const response = await api.get(
          `/chat/users/chatUsers?limit=${CHAT_USERS_PAGE_SIZE}&offset=${pageParam}`
        );
        return response.data.users;
      } catch (error) {
        console.error("Failed to load chat users:", error);
        throw error;
      }
    },
    getNextPageParam: (lastPage, allPages) => {
      if (!lastPage || lastPage.length < CHAT_USERS_PAGE_SIZE) {
        return undefined;
      }
      return allPages.flat().length + 1;
    },
    initialPageParam: 0,
    staleTime: 1000 * 10,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    enabled: !!user?.id && socketState === "joined",
  });
};
