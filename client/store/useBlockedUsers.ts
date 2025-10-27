import { useQuery } from "@tanstack/react-query";
import api from "@/utils/Axios";

interface BlockedUser {
  id: string;
  username: string;
  avatarurl: string;
  blocked_at: string;
}

interface BlockedUsersResponse {
  blockedUsers: BlockedUser[];
}

export const useBlockedUsers = () => {
  return useQuery({
    queryKey: ["blockedUsers"],
    queryFn: async (): Promise<BlockedUser[]> => {
      const response = await api.get<BlockedUsersResponse>(
        "/chat/users/blocked"
      );
      return response.data.blockedUsers;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: false,
  });
};
