import api from "@/utils/Axios";
import { InfiniteData, useInfiniteQuery } from "@tanstack/react-query";
import { useStore, RootStore } from "./useStore";
import type { Conversation } from "@/lib/validations";

const MESSAGES_PAGE_SIZE = 20;

export const useMessages = (userId: string) => {
  const user = useStore((state: RootStore) => state.user);
  const socketState = useStore((state: RootStore) => state.socketState);

  return useInfiniteQuery<
    Conversation[],
    Error,
    InfiniteData<Conversation[]>,
    string[],
    number
  >({
    queryKey: ["messages", userId],
    queryFn: async ({ pageParam = 0 }) => {
      try {
        const response = await api.get(
          `/chat/messages/conversation/${userId}?limit=${MESSAGES_PAGE_SIZE}&offset=${pageParam}`
        );
        return response.data.conversation;
      } catch (error) {
        console.error("Failed to load messages:", error);
      }
    },
    getNextPageParam: (lastPage, allPages) => {
      if (
        !lastPage ||
        lastPage.length === 0 ||
        lastPage.length < MESSAGES_PAGE_SIZE
      ) {
        return undefined;
      }
      return allPages.flat().length;
    },
    initialPageParam: 0,
    staleTime: 1000 * 10,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    enabled: !!user?.id && socketState === 'joined',
  });
};
