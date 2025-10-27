import { useEffect, useRef, useState } from "react";
import { RootStore, useStore } from "@/store/useStore.ts";
import api from "@/utils/Axios";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";

const menu = "/assets/menu.png";

export const ChatMenu = () => {
  const { t } = useTranslation();
  const socket = useStore((state: RootStore) => state.socket);
  const selectedUser = useStore((state: RootStore) => state.selectedUser);
  const isBlocked = useStore((state: RootStore) => state.isBlocked);
  const setIsBlocked = useStore((state: RootStore) => state.setIsBlocked);
  const [isToggle, setToggle] = useState(false);
  const [isLoading, setLoading] = useState(false);
  const ensureJoined = useStore((state) => state.ensureJoined);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const isBlockedByThem = useStore((state: RootStore) => state.isBlockedByThem);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        setToggle(false);
      }
    }

    if (isToggle) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isToggle]);

  const gameInvite = () => {
    if (!selectedUser || !socket) return;
    setTimeout(() => {
      ensureJoined();
    }, 500);
    socket.emit("send_invite", selectedUser);
    setToggle(!isToggle);
  };

  const blockUser = async () => {
    try {
      setLoading(true);
      const res = await api.post(`/chat/users/block/${selectedUser.id}`);
      setLoading(false);
      setIsBlocked(true);
      socket.emit("block_user", selectedUser.id);
    } catch (error) {
      console.error("Error blocking user:", error);
      toast.error(t("settings.blockError"), {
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
      setLoading(false);
      return;
    }
    setToggle(!isToggle);
  };

  const unblockUser = async () => {
    try {
      setLoading(true);
      const res = await api.post(`/chat/users/unblock/${selectedUser.id}`);
      setLoading(false);
      setIsBlocked(false);
      socket.emit("unblock_user", selectedUser.id);
    } catch (error) {
      console.error("Error unblocking user:", error);
      toast.error(t("settings.unblockError"), {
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
      setLoading(false);
      return;
    }
    setToggle(!isToggle);
  };

  return (
    <>
      <div className="relative flex-shrink-0 mt-4">
        <div className="flex items-center">
          <div className="flex justify-center w-full">
            <span className="block text-[24px] text-center truncate w-[194px] h-[29px]">
              {selectedUser?.username}
            </span>
          </div>
          <div className="absolute right-10 flex items-center justify-center size-[42px] rounded-full hover:bg-gray_1 cursor-pointer">
            <button ref={buttonRef} onClick={() => setToggle((prev) => !prev)}>
              <img src={menu} alt="menu" className="w-[33px] h-[33px]" />
            </button>
          </div>
        </div>
        <hr className="border-t-1 mt-4 border-white [695px] h-[0px]" />

        {isToggle && (
          <div
            ref={menuRef}
            className={`absolute right-[45px] top-[40px] bg-gray_3 flex z-40 rounded-[12px] w-[164px] h-[92px]`}
          >
            <div className="flex flex-col items-center justify-center w-full h-full">
              <div
                className={`flex items-center h-full justify-center  hover:rounded-t-[12px] w-full ${
                  isBlocked ? "opacity-50" : "cursor-pointer hover:bg-gray_1"
                }`}
              >
                { isBlocked ? (
                  <span className="text-base opacity-50">{t("chat.play")}</span>
                ) : (
                <button onClick={() => gameInvite()}>
                  <span className="text-base">{t("chat.play")}</span>
                </button>
                )}
              </div>
              <hr className="border-t-1 border-white w-[163px]" />
              <div
                className={`flex items-center text-base h-full justify-center  rounded-b-[12px] hover:rounded-b-[12px]"
                w-full  ${
                  isBlockedByThem
                    ? "opacity-50"
                    : "hover:bg-gray_1 cursor-pointer"
                }`}
              >
                {isLoading ? (
                  <div className="w-full h-full flex items-center justify-center">
                    <span>{t("chat.blocking") + "..."}</span>
                  </div>
                ) : isBlocked ? (
                  <>
                  { !isBlockedByThem ? (
                  <button onClick={unblockUser}>
                    <span>{t("chat.unblock")}</span>
                  </button>
                  ) : (
                  <span className="text-base opacity-50">{t("chat.unblock")}</span>
                  )}
                  </>
                ) : (
                  <button onClick={blockUser}>
                    <span>{t("chat.block")}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};
