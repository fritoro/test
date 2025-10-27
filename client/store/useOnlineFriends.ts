import api from "@/utils/Axios";
import { InfiniteData, useInfiniteQuery } from "@tanstack/react-query";
import { RootStore, useStore } from "./useStore";
import type { User } from "@/lib/validations";

const FRIENDS_PAGE_SIZE = 10;

export const useOnlineFriends = () => {
  const user = useStore((state: RootStore) => state.user);
  const socketState = useStore((state: RootStore) => state.socketState);

  return useInfiniteQuery<
    User[],
    Error,
    InfiniteData<User[]>,
    string[],
    number
  >({
    queryKey: ["friends", socketState],
    queryFn: async ({ pageParam = 0 }) => {
      try {        
        const response = await api.get(
          `/chat/users/friends?limit=${FRIENDS_PAGE_SIZE}&offset=${pageParam}`
        );

        return response.data.onlineFriends;
      } catch (error) {
        console.error("Failed to load online friends:", error);
        throw error;
      }
    },
    getNextPageParam: (lastPage, allPages) => {
      if (!lastPage || lastPage.length < FRIENDS_PAGE_SIZE) {
        return undefined;
      }
      return allPages.flat().length + 1;
    },
    initialPageParam: 0,
    staleTime: 1000 * 10,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    enabled: !!user?.id && socketState === 'joined',
  });
};