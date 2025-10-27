export const formatLastSeen = (
  lastSeenTimestamp: string | undefined,
  t
): string => {
  if (!lastSeenTimestamp) {
    return t("chat.never");
  }

  const lastSeenDate = new Date(lastSeenTimestamp);
  const now = new Date();

  const isSameDay = (d1: Date, d2: Date) =>
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate();

  if (isSameDay(lastSeenDate, now)) {
    return lastSeenDate.toLocaleTimeString(t.language, {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(lastSeenDate, yesterday)) {
    return t("chat.yesterday");
  }

  const daysDiff = Math.floor(
    (now.getTime() - lastSeenDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (daysDiff < 7) {
    return t(
      `chat.days.${lastSeenDate.toLocaleDateString("en-US", {
        weekday: "short",
      })}`
    );
  }

  return lastSeenDate.toLocaleDateString(t.language, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
};
