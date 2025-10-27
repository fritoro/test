import { useState, useEffect } from "react";
import { useStore } from "../store/useStore.ts";
import { toast } from "react-hot-toast";
import { PongTheme } from "@/lib/themes";
import { useTranslation } from "react-i18next";
import { queryClient } from "@/App.tsx";

interface InviteData {
  inviter: {
    id: string;
    username: string;
    email: string;
    avatarurl: string;
  };
  inviterId: string;
  inviteId: string;
  type?: "game" | "tournament";
}

export const InviteNotification = () => {
  const [pendingInvite, setPendingInvite] = useState<InviteData | null>(null);
  const [closing, setClosing] = useState(false);
  const currentTheme = useStore((state) => state.remoteTheme);
  const socket = useStore((state) => state.socket);
  const { t } = useTranslation();

  const dismiss = () => {
    if (!pendingInvite || !socket) return;

    setClosing(true);

    // Notify server that invite was dismissed
    socket.emit("invite_dismiss", {
      inviterId: pendingInvite.inviterId,
      inviteId: pendingInvite.inviteId,
    });

    toast.success(t("invites.dismissed"), {
      style: {
        background: "#1f2937",
        color: "#f9fafb",
        border: "1px solid #6b7280",
        fontWeight: "600",
      },
      iconTheme: {
        primary: "#6b7280",
        secondary: "#1f2937",
      },
      duration: 2000,
    });

    setTimeout(() => {
      setPendingInvite(null);
      setClosing(false);
    }, 180);
  };

  useEffect(() => {
    if (!socket) return;

    const handleReceive = (data: InviteData) => {
      setPendingInvite(data);
      setClosing(false);
    };

    const handleClear = (payload: { inviteId: string; reason?: string }) => {
      const { inviteId, reason } = payload;
      if (pendingInvite && pendingInvite.inviteId === inviteId) {
        setClosing(true);
        setTimeout(() => {
          setPendingInvite(null);
          setClosing(false);
        }, 400);
      }
    };

    socket.on("receive_invite", handleReceive);
    socket.on("invite_cleared", handleClear);

    return () => {
      socket.off("receive_invite", handleReceive);
      socket.off("invite_cleared", handleClear);
    };
  }, [socket, pendingInvite]);

  const handleAccept = () => {
    if (!pendingInvite || !socket) return;
    // Prevent double accept across tabs
    const inviteToAccept = pendingInvite;
    setPendingInvite(null);

    socket.emit("accept_invite", { inviterId: inviteToAccept.inviterId });
    toast.success(t("invites.accepted"), {
      style: {
        background: "#1f2937",
        color: "#f9fafb",
        border: "1px solid #10b981",
        fontWeight: "600",
      },
      iconTheme: {
        primary: "#10b981",
        secondary: "#1f2937",
      },
      duration: 3000,
    });
    // Don't call dismiss() here - it shows the "dismissed" toast
  };

  const handleDecline = () => {
    if (!pendingInvite || !socket) return;
    const inviteToDecline = pendingInvite;
    setPendingInvite(null);

    socket.emit("decline_invite", { inviterId: inviteToDecline.inviterId });
    toast.error(t("invites.declined"), {
      style: {
        background: "#1f2937",
        color: "#f9fafb",
        border: "1px solid #ef4444",
        fontWeight: "600",
      },
      iconTheme: {
        primary: "#ef4444",
        secondary: "#1f2937",
      },
      duration: 3000,
    });
    // Don't call dismiss() here either
  };

  if (!pendingInvite) return null;

  return (
    <div className="fixed z-[9999] bottom-4 right-4 w-72 sm:w-80">
      <div
        className={`rounded-xl overflow-hidden shadow-2xl border transition-all ${
          closing
            ? "opacity-0 translate-y-2 scale-[0.97]"
            : "opacity-100 translate-y-0"
        } duration-200`}
        style={{
          background: `linear-gradient(135deg, ${currentTheme.colors.background} 0%, #1a1a2e 100%)`,
          borderColor: `${currentTheme.colors.accent}40`,
          boxShadow: `0 20px 25px -5px rgba(0, 0, 0, 0.3), 0 0 30px ${currentTheme.colors.accent}20`,
        }}
      >
        <div className="p-4 flex gap-3">
          <img
            src={
              pendingInvite.inviter.avatarurl?.startsWith("http")
                ? pendingInvite.inviter.avatarurl
                : `${import.meta.env.VITE_API_URL?.replace("/api", "")}${
                    pendingInvite.inviter.avatarurl
                  }`
            }
            alt={pendingInvite.inviter.username}
            className="w-14 h-14 rounded-lg object-cover"
            style={{
              border: `2px solid ${currentTheme.colors.accent}30`,
              boxShadow: `0 0 10px ${currentTheme.colors.accent}20`,
            }}
          />
          <div className="flex flex-col min-w-0 flex-1">
            <div
              className="text-sm font-medium"
              style={{ color: currentTheme.colors.text }}
              title={pendingInvite.inviter.username}
            >
              {pendingInvite.inviter.username.length > 10
                ? pendingInvite.inviter.username.substring(0, 10)
                : pendingInvite.inviter.username}
            </div>
            <div
              className="text-xs font-semibold mb-1"
              style={{ color: currentTheme.colors.accent }}
            >
              {pendingInvite.type === "tournament"
                ? t("invites.tournamentInvitation")
                : t("invites.gameInvitation")}
            </div>
            <p
              className="text-xs mb-3 leading-snug opacity-80"
              style={{ color: currentTheme.colors.text }}
            >
              {pendingInvite.type === "tournament"
                ? t("invites.wantsToInvite")
                : t("invites.wantsToChallenge")}
            </p>
            <div className="flex gap-2">
              <button
                onClick={handleAccept}
                className="flex-1 py-1.5 text-xs font-semibold rounded-md text-white transition-all duration-200 hover:scale-105"
                style={{
                  backgroundColor: "#10b981", // emerald-500
                  boxShadow: "0 0 15px #10b98130",
                }}
              >
                {t("invites.accept")}
              </button>
              <button
                onClick={handleDecline}
                className="flex-1 py-1.5 text-xs font-semibold rounded-md text-white transition-all duration-200 hover:scale-105"
                style={{
                  backgroundColor: "#ef4444",
                  boxShadow: "0 0 15px #ef444430",
                }}
              >
                {t("invites.decline")}
              </button>
              <button
                onClick={dismiss}
                className="px-2 py-1 text-xs rounded-md transition-all duration-200 hover:scale-105"
                style={{
                  backgroundColor: `${currentTheme.colors.text}20`,
                  color: currentTheme.colors.text,
                }}
                aria-label={t("invites.dismiss")}
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
