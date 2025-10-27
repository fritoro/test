import api from "@/utils/Axios";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
interface User {
  id: number;
  username: string;
  alias: string | null;
  avatarurl?: string | null;
  status?: string;
  inMatch?: boolean;
  inTournament?: boolean;
}

export const useUsers = () => {
  const { state : {user} } = useAuth();
  const fetchUsers = () =>
    api
      .get<{ users: User[] }>("/users",
        {
          headers: {
            'Authorization': `Bearer ${user?.accessToken}`
          }
        }
      )
      .then((response) => response.data.users);

  return useQuery<User[], Error>({
    queryKey: ["users"],
    queryFn: fetchUsers,
    staleTime: 1000 * 10 * 1000,
    enabled: !!user?.accessToken, // Only fetch when user is authenticated
  });
};
