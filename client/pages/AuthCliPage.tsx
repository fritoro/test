import { useEffect, useState } from "react";
import { useStore } from "@/store/useStore.ts";
import { useAuth } from "@/hooks/useAuth";
import { ChevronRight, Copy, DollarSign } from "lucide-react";
import { useTranslation } from "react-i18next";
import { FaAnglesLeft } from "react-icons/fa6";

const STORAGE_KEY = "cliTokenInfo";

interface CliTokenInfo {
  token: string;
  expiresAt: number;
  issuedAt: number;
  socketId?: string;
}

const AuthCliPage = () => {
  const { socket, isConnected } = useStore();
  const { state } = useAuth();
  const [info, setInfo] = useState<CliTokenInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [isCmdCopied, setCmdCopied] = useState(false);
  const { t } = useTranslation();

  const handleCopy = () => {
    if (info) {
      navigator.clipboard.writeText(info.token);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 1000);
    }
  };

  useEffect(() => {
    if (!isConnected && info) {
      localStorage.removeItem(STORAGE_KEY);
      setInfo(null);
    }
  }, [isConnected, info]);

  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        setInfo(parsed);
      } catch {}
    }
  }, []);

  const isTokenValid = !!(
    info &&
    info.socketId === socket?.id &&
    Date.now() < info.expiresAt &&
    isConnected
  );
  const [remainingMin, setRemainingMin] = useState(0);

  useEffect(() => {
    if (isTokenValid) {
      const update = () => {
        if (info) {
          const mins = Math.max(
            0,
            Math.floor((info.expiresAt - Date.now()) / 60000)
          );
          setRemainingMin(mins);
        }
      };
      update();
      const interval = setInterval(update, 1000);
      return () => clearInterval(interval);
    } else {
      setRemainingMin(0);
    }
  }, [isTokenValid, info]);

  const authorize = async () => {
    if (!socket || !socket.id) {
      setError("Socket not connected");
      return;
    }
    if (isTokenValid) {
      revoke();

      return;
    }
    setLoading(true);
    setError(null);
    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      const res = await fetch(`${apiUrl}/authcli/authorize`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${state.user?.accessToken}`,
        },
        body: JSON.stringify({ socketId: socket.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Failed");
      const newInfo: CliTokenInfo = {
        token: data.cliToken,
        expiresAt: Date.now() + (60 * 60 * 1000), // 1 hour from now
        issuedAt: Date.now(),
        socketId: socket.id,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newInfo));
      setInfo(newInfo);
      if (socket && state.user?.user?.id) {
        socket.emit("join", state.user.user.id);
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const revoke = async () => {
    if (!info) return;
    setLoading(true);
    setError(null);
    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      await fetch(`${apiUrl}/authcli/revoke`, {
        method: "POST",
        headers: { Authorization: `Bearer ${info.token}` },
      });
    } catch {
    } finally {
      setLoading(false);
      localStorage.removeItem(STORAGE_KEY);
      setInfo(null);
    }
  };

  useEffect(() => {
    if (info && socket?.id && info.socketId && info.socketId !== socket.id) {
      localStorage.removeItem(STORAGE_KEY);
      setInfo(null);
    }
  }, [socket?.id, info]);

  const handleCmdCopy = () => {
    const cmd = `npx @aait-lha/pong-cli --token ${info?.token}`;
    navigator.clipboard.writeText(cmd);
    setCmdCopied(true);
    setTimeout(() => setCmdCopied(false), 1000);
  };

  return (
    <>
      <div className="w-full mt-[100px]">
        <div className="flex my-0 mx-auto flex-col space-y-20 items-center p-4 text-white w-[825px] h-[319px]">
          <span className="text-[30px] font-bold text-white text-[40px] w-[691px] h-[48px] block text-center">
            {t("cliPage.subTitle")}{" "}
            <span
              style={{
                background: "linear-gradient(to right, #ebca24, #857214)",
                WebkitBackgroundClip: "text",
                color: "transparent",
              }}
            >
              {t("cliPage.subTitle2")}
            </span>
          </span>
          <div className="p-6 bg-gray_3/70 rounded-[29px]">
            <strong className="text-[25px]">
              {t("cliPage.disclaimer")}
              <span className="text-yellow_4 ml-2">!</span>
            </strong>
            <ul className="mt-2 font-extralight text-white text-[18px] leading-10">
              {t("cliPage.disclaimerText")}
              <li>
                <span className="size-2 bg-yellow_4 rounded-full inline-block mr-4"></span>
                {t("cliPage.first")}
              </li>
              <li>
                <span className="size-2 bg-yellow_4 rounded-full inline-block mr-4"></span>
                {t("cliPage.second")}
              </li>
              <li>
                <span className="size-2 bg-yellow_4 rounded-full inline-block mr-4"></span>
                {t("cliPage.third")}
              </li>
              <li>
                <span className="size-2 bg-yellow_4 rounded-full inline-block mr-4"></span>
                {t("cliPage.fourth")}
              </li>
              <li>
                <span className="size-2 bg-yellow_4 rounded-full inline-block mr-4"></span>
                {t("cliPage.fifth")}
              </li>
              <li>
                <span className="size-2 bg-yellow_4 rounded-full inline-block mr-4"></span>
                {t("cliPage.sixth")}
              </li>
            </ul>
          </div>
          {error && (
            <div className="text-red_1/80">{t("cliPage.notConnected")}</div>
          )}
          {!isConnected && (
            <div className="">
              <span className="text-[14px] text-yellow_4/80">
                {t("cliPage.disconnected")}
              </span>
            </div>
          )}
          <div className="flex gap-8 items-center justify-between w-full">
            <div
              onClick={authorize}
              className={`flex items-center justify-center cursor-pointer ${
                isTokenValid ? "gradient_red" : "gradient_yellow"
              } gradient_yellow text-white rounded-[15px] p-4 w-[314px] h-[56px] duration-300 ease-in-out hover:scale-110 `}
            >
              <span className="text-center text-white">
                {isTokenValid
                  ? `${t("cliPage.revoke")}`
                  : loading
                  ? `${t("cliPage.authorizing")}...`
                  : `${t("cliPage.authorize")} CLI`}
              </span>
            </div>
            <div
              onClick={handleCopy}
              className={`${
                !info ||
                (!isTokenValid ? "cursor-not-allowed" : "cursor-pointer")
              } flex items-center justify-center bg-gray_2 p-4 rounded-[15px] w-[314px] h-[56px] ${
                info
                  ? "transition-all  duration-300 ease-in-out hover:scale-110"
                  : "text-white/50 cursor-not-allowed bg-gray_1"
              }`}
            >
              {!isCopied ? (
                <span>
                  {t("cliPage.copy1")}&nbsp;
                  <span className={`${info && "text-yellow_4"}`}>
                    {t("cliPage.copy2")}
                  </span>
                </span>
              ) : (
                <span className="text-yellow_4">
                  {t("cliPage.copied") + "!"}
                </span>
              )}
            </div>
          </div>
          {info && (
            <div className="w-full">
              <p className="text-end text-white/80">
                {t("cliPage.valid")}{" "}
                <span className="text-yellow_4">{remainingMin}</span> min{" "}
              </p>
              <div className="mt-4 border border-gray_3 p-3 rounded break-words text-xs w-full">
                <code>{info.token}</code>
              </div>
            </div>
          )}
          <div className="relative bg-gray_3/70 text-white w-full p-6 rounded-[29px]">
            <span className="text-[20px] font-bold">{t("cliPage.usage")}</span>
            <div className="mt-4 flex items-center justify-between bg-black rounded-[10px] p-4 text-[20px]">
              <div className="flex items-center gap-2">
                <div className="flex items-center -space-x-1">
                  <DollarSign className="text-white/80" size={30} />
                  <ChevronRight className="text-white/80" size={30} />
                </div>
                <div className="text-white/80">
                  <span>npx </span>
                  <span> @aait-lha/pong-cli </span>
                  <span>-t </span>
                  <span>&lt;TOKEN&gt;</span>
                </div>
              </div>
              {info?.token && (
                <Copy
                  className="text-white/80 cursor-pointer hover:text-yellow_4/80"
                  size={30}
                  onClick={handleCmdCopy}
                />
              )}
            </div>
            {isCmdCopied && (
              <div className="absolute right-6 top-6 text-yellow_4/80">
                {t("cliPage.copiedToClipboard")}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default AuthCliPage;
