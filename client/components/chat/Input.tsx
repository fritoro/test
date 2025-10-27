import { useEffect, useRef, useState } from "react";
import { RootStore, useStore } from "../../store/useStore.ts";
import send from "../../../public/assets/send.png";
import { Send, Smile } from "lucide-react";
import { EmojiPicker } from "./EmojiPicker";
import { ChatValidator } from "@/lib/validations";
import { queryClient } from "@/App.tsx";
import { useTranslation } from "react-i18next";

export const Input = ({ disabled }) => {
  const { t } = useTranslation();
  const [newMessage, setNewMessage] = useState("");
  const socket = useStore((state: RootStore) => state.socket);
  const user = useStore((state: RootStore) => state.user);
  const selectedUser = useStore((state: RootStore) => state.selectedUser);
  const isTypingRef = useRef(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const emojiRef = useRef(null);

  const onEmojiSelected = (emojiText) => {
    setNewMessage((prev) => prev + emojiText);

    if (socket && selectedUser && emojiText.trim() !== "") {
      if (!isTypingRef.current) {
        socket.emit("istyping", selectedUser.id);
        isTypingRef.current = true;
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      typingTimeoutRef.current = setTimeout(() => {
        if (socket && selectedUser) {
          socket.emit("stop_typing", selectedUser.id);
          isTypingRef.current = false;
        }
      }, 2000);
    } else if (emojiText.trim() === "" && isTypingRef.current) {
      if (socket && selectedUser) {
        socket.emit("stop_typing", selectedUser.id);
        isTypingRef.current = false;
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);

    if (socket && selectedUser && e.target.value.trim() !== "") {
      if (!isTypingRef.current) {
        socket.emit("istyping", selectedUser.id);
        isTypingRef.current = true;
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      typingTimeoutRef.current = setTimeout(() => {
        if (socket && selectedUser) {
          socket.emit("stop_typing", selectedUser.id);
          isTypingRef.current = false;
        }
      }, 2000);
    } else if (e.target.value.trim() === "" && isTypingRef.current) {
      if (socket && selectedUser) {
        socket.emit("stop_typing", selectedUser.id);
        isTypingRef.current = false;
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    }
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (emojiRef.current && !emojiRef.current.contains(event.target)) {
        setShowPicker(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [emojiRef]);

  const handleSendMessage = (
    e:
      | React.MouseEvent<HTMLButtonElement>
      | React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (newMessage.trim() === "" || !socket || !user || !selectedUser) return;
    e.preventDefault();

    if (isTypingRef.current) {
      socket.emit("stop_typing", selectedUser.id);
      isTypingRef.current = false;
    }
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    const validationResult = ChatValidator.validateMessage({
      content: newMessage,
      receiver_id: String(selectedUser.id),
    });

    socket.emit("send_message", validationResult);
    setNewMessage("");

    // Immediately invalidate to update chat users list
    queryClient.invalidateQueries({ queryKey: ["chatUsers"] });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSendMessage(e);
    }
  };

  return (
    <div className="relative bg-input_color rounded-[20px] w-full h-[52px] p-4">
      <div className=" flex items-center gap-2 w-full h-full">
        <div
          ref={emojiRef}
          className="flex items-center justify-center 
          "
        >
          <div className="flex items-center">
            {showPicker && (
              <div className="absolute bottom-[52px]">
                <EmojiPicker onEmojiSelected={onEmojiSelected} />
              </div>
            )}
          </div>
          <button
            onClick={() => setShowPicker((val) => !val)}
            className={`${
              disabled
                ? "opacity-50"
                : "hover:bg-gray_3 cursor-pointer size-[42px] rounded-full flex items-center justify-center"
            }`}
            disabled={disabled}
          >
            <Smile className=" text-white/80" size={28} strokeWidth={1.4} />
          </button>
        </div>
        <div className="flex flex-1 items-center gap-2">
          <input
            disabled={disabled}
            onKeyDown={handleKeyDown}
            value={newMessage}
            onChange={handleInputChange}
            type="text"
            className={`${
              disabled ? "opacity-50" : ""
            } placeholder-[#D1D1D1] w-full focus:outline-none bg-transparent`}
            placeholder={disabled ? t("chat.disabled") : t("chat.yourMessage")}
          />
          <button
            onClick={handleSendMessage}
            className={`shrink-0 flex items-center justify-center size-[42px] rounded-full ${
              !disabled && newMessage.trim() !== "" && "hover:bg-gray_3"
            } ${disabled || newMessage.trim() === "" ? "opacity-50" : ""}`}
            disabled={disabled || newMessage.trim() === ""}
          >
            <Send className=" text-white/80" size={28} strokeWidth={1.4} />
          </button>
        </div>
      </div>
    </div>
  );
};
