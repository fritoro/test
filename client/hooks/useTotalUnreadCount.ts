import { useChatUsers } from "@/store/useChatUsers";
import { useMemo } from "react";

/**
 * Custom hook to calculate total unread messages count across all chat users
 * @returns Total number of unread messages
 */
export const useTotalUnreadCount = (): number => {
  const { data: chatUsersData } = useChatUsers();

  const totalUnreadCount = useMemo(() => {
    if (!chatUsersData?.pages) return 0;

    // Flatten all pages and sum up unread_count
    return chatUsersData.pages.flat().reduce((total, user) => {
      const unreadCount =
        typeof user.unread_count === "number"
          ? user.unread_count
          : parseInt(String(user.unread_count || 0), 10);
      return total + unreadCount;
    }, 0);
  }, [chatUsersData]);

  return totalUnreadCount;
};
