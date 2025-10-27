import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import CustomButton from "./CustomButton";
import toast from "react-hot-toast";
import { useAuth } from "@/hooks/useAuth";
import api from "@/utils/Axios";
import { queryClient } from "@/App";
import { useBlockedUsers } from "@/store/useBlockedUsers";
import { useStore } from "@/store/useStore.ts";
import { RootStore } from "@/store/useStore";
import QRCodeModal from "./QRCodeModal";

const UserSetting = () => {
  const socket = useStore((state: RootStore) => state.socket);
  const { state, dispatch } = useAuth();
  const { t } = useTranslation();
  const [twofaMethod, setTwofaMethod] = useState<number>(0); // 0=off, 1=email, 2=authenticator
  const [initialMethod, setInitialMethod] = useState<number>(0); // Track initial state from DB
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [isUpdating2FA, setIsUpdating2FA] = useState(false);
  const {
    data: blockedUsers,
    isLoading: loadingBlocked,
    isError: errorBlocked,
  } = useBlockedUsers();

  const [alias, setAlias] = useState<string>("");
  const [bio, setBio] = useState<string>("");
  const [pass, setPass] = useState<string>("");
  const [newpass, setNewPass] = useState<string>("");

  const blockedUserCount = blockedUsers ? blockedUsers.length : 0;

  // Fetch current 2FA method on mount
  useEffect(() => {
    const currentMethod = state.user?.user?.twofa_method || 0;
    setTwofaMethod(currentMethod);
    setInitialMethod(currentMethod);
  }, [state.user]);

  const handle2FAChange = async (newMethod: number) => {
    // Prevent double calls
    if (isUpdating2FA) return;
    
    const userId = state.user?.user.id;
    const accessToken = state.user?.accessToken;
    
    if (!userId || !accessToken) {
      toast.error(t('auth.userNotAuthenticated'), {
        style: {
          background: '#1f2937',
          color: '#f9fafb',
          border: '1px solid #ef4444',
          fontWeight: '600',
        },
        iconTheme: {
          primary: '#ef4444',
          secondary: '#1f2937',
        },
        duration: 3000,
      });
      return;
    }

    setIsUpdating2FA(true);

    // If trying to select authenticator, first show QR setup
    if (newMethod === 2) {
      try {
        const response = await api.post('/2fa/setup-authenticator', 
          {},
          {
            headers: {
              Authorization: `Bearer ${accessToken}`
            }
          }
        );
        setQrCode(response.data.qrCode);
        setSecret(response.data.secret);
        setQrModalOpen(true);
        setIsUpdating2FA(false); // Reset here since modal handles the rest
        // Don't update method yet - wait for QR verification
        return;
      } catch (error: any) {
        toast.error(error.response?.data?.error || t('auth.failedSetupAuthenticator'), {
          style: {
            background: '#1f2937',
            color: '#f9fafb',
            border: '1px solid #ef4444',
            fontWeight: '600',
          },
          iconTheme: {
            primary: '#ef4444',
            secondary: '#1f2937',
          },
          duration: 3000,
        });
        setIsUpdating2FA(false);
        return;
      }
    }

    // Update method for off->email or email->off (if allowed)
    try {
      const response = await api.post('/2fa/update', 
        {
          method: newMethod
        },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        }
      );

      setTwofaMethod(newMethod);
      setInitialMethod(newMethod);
      
      toast.success(response.data.message || t('auth.twoFASettingsUpdated'), {
        style: {
          background: '#1f2937',
          color: '#f9fafb',
          border: '1px solid #10b981',
          fontWeight: '600',
        },
        iconTheme: {
          primary: '#10b981',
          secondary: '#1f2937',
        },
        duration: 3000,
      });
    } catch (error: any) {
      toast.error(error.response?.data?.error || t('auth.failedUpdate2FA'), {
        style: {
          background: '#1f2937',
          color: '#f9fafb',
          border: '1px solid #ef4444',
          fontWeight: '600',
        },
        iconTheme: {
          primary: '#ef4444',
          secondary: '#1f2937',
        },
        duration: 3000,
      });
    } finally {
      setIsUpdating2FA(false);
    }
  };

  const handleQRSuccess = () => {
    setTwofaMethod(2);
    setInitialMethod(2);
  };

  const changeAlias = async () => {
    try {
      if (!alias.trim()) {
        toast.error(t('toasts.aliasRequired') || 'Alias is required', {
          style: {
            background: '#1f2937',
            color: '#f9fafb',
            border: '1px solid #ef4444',
            fontWeight: '600',
          },
          iconTheme: {
            primary: '#ef4444',
            secondary: '#1f2937',
          },
          duration: 3000,
        });
        return;
      }

      if (alias.trim().length > 10) {
        toast.error(t('toasts.aliasTooLong') || 'Alias must be 10 characters or less', {
          style: {
            background: '#1f2937',
            color: '#f9fafb',
            border: '1px solid #ef4444',
            fontWeight: '600',
          },
          iconTheme: {
            primary: '#ef4444',
            secondary: '#1f2937',
          },
          duration: 3000,
        });
        return;
      }

      const userId = state.user?.user.id;
      const accessToken = state.user?.accessToken;

      if (!userId || !accessToken) {
        toast.error(t('toasts.userNotFound'), {
          style: {
            background: '#1f2937',
            color: '#f9fafb',
            border: '1px solid #ef4444',
            fontWeight: '600',
          },
          iconTheme: {
            primary: '#ef4444',
            secondary: '#1f2937',
          },
          duration: 3000,
        });
        return;
      }

      const response = await api.post(`/users/user/Newalias/${userId}`, {
        alias: alias.trim(),
      });

      if (response.status === 201) {
        // Changed from 200 to 201 as per server response
        dispatch({
          type: "Update_User_Alias",
          payload: alias.trim(),
        });


        toast.success(t('toasts.aliasUpdated'), {
          style: {
            background: '#1f2937',
            color: '#f9fafb',
            border: '1px solid #FFD700',
            fontWeight: '600',
          },
          iconTheme: {
            primary: '#FFD700',
            secondary: '#1f2937',
          },
          duration: 3000,
        });
        setAlias("");
      }
    } catch (error: any) {
      console.error("Error changing alias:", error);

      // Check validation errors from Fastify
      if (error.response?.status === 400) {
        const errorMsg = error.response?.data?.message || error.response?.data?.error;
        
        if (errorMsg?.includes("UNIQUE constraint failed") || errorMsg?.includes("alias")) {
          toast.error(t('toasts.aliasTaken'), {
            style: {
              background: '#1f2937',
              color: '#f9fafb',
              border: '1px solid #ef4444',
              fontWeight: '600',
            },
            iconTheme: {
              primary: '#ef4444',
              secondary: '#1f2937',
            },
            duration: 3000,
          });
        } else if (errorMsg?.includes('maxLength') || errorMsg?.includes('too long')) {
          toast.error(t('toasts.aliasTooLong') || 'Alias must be 10 characters or less', {
            style: {
              background: '#1f2937',
              color: '#f9fafb',
              border: '1px solid #ef4444',
              fontWeight: '600',
            },
            iconTheme: {
              primary: '#ef4444',
              secondary: '#1f2937',
            },
            duration: 3000,
          });
        } else {
          toast.error(errorMsg || t('toasts.aliasError'), {
            style: {
              background: '#1f2937',
              color: '#f9fafb',
              border: '1px solid #ef4444',
              fontWeight: '600',
            },
            iconTheme: {
              primary: '#ef4444',
              secondary: '#1f2937',
            },
            duration: 3000,
          });
        }
      } else if (error.response?.data?.message) {
        toast.error(error.response.data.message, {
          style: {
            background: '#1f2937',
            color: '#f9fafb',
            border: '1px solid #ef4444',
            fontWeight: '600',
          },
          iconTheme: {
            primary: '#ef4444',
            secondary: '#1f2937',
          },
          duration: 3000,
        });
      } else {
        toast.error(t('toasts.aliasError'), {
          style: {
            background: '#1f2937',
            color: '#f9fafb',
            border: '1px solid #ef4444',
            fontWeight: '600',
          },
          iconTheme: {
            primary: '#ef4444',
            secondary: '#1f2937',
          },
          duration: 3000,
        });
      }
    }
  };

  const changeBio = async () => {
    if (!bio.trim()) {
      toast.error(t('toasts.bioRequired') || 'Bio is required', {
        style: {
          background: '#1f2937',
          color: '#f9fafb',
          border: '1px solid #ef4444',
          fontWeight: '600',
        },
        iconTheme: {
          primary: '#ef4444',
          secondary: '#1f2937',
        },
        duration: 3000,
      });
      return;
    }

    if (bio.trim().length > 90) {
      toast.error(t('toasts.bioTooLong') || 'Bio must be 90 characters or less', {
        style: {
          background: '#1f2937',
          color: '#f9fafb',
          border: '1px solid #ef4444',
          fontWeight: '600',
        },
        iconTheme: {
          primary: '#ef4444',
          secondary: '#1f2937',
        },
        duration: 3000,
      });
      return;
    }

    const userId = state.user?.user.id;
    const accessToken = state.user?.accessToken;

    if (!userId || !accessToken) {
      toast.error(t('toasts.userNotFound'), {
        style: {
          background: '#1f2937',
          color: '#f9fafb',
          border: '1px solid #ef4444',
          fontWeight: '600',
        },
        iconTheme: {
          primary: '#ef4444',
          secondary: '#1f2937',
        },
        duration: 3000,
      });
      return;
    }

    try {
      const response = await api.post(`/users/user/Newbio/${userId}`, {
        bio: bio.trim(),
      });

      if (response.status === 201) {
        dispatch({
          type: "Update_User_Bio",
          payload: bio.trim(),
        });

        toast.success(t('toasts.bioUpdated') || '✨ Bio updated successfully!', {
          style: {
            background: '#1f2937',
            color: '#f9fafb',
            border: '1px solid #FFD700',
            fontWeight: '600',
          },
          iconTheme: {
            primary: '#FFD700',
            secondary: '#1f2937',
          },
          duration: 3000,
        });
        setBio("");
      }
    } catch (error: any) {
      console.error("Error changing bio:", error);
      
      // Handle validation errors
      if (error.response?.status === 400) {
        const errorMsg = error.response?.data?.message || error.response?.data?.error;
        
        if (errorMsg?.includes('maxLength') || errorMsg?.includes('too long')) {
          toast.error(t('toasts.bioTooLong') || 'Bio must be 90 characters or less', {
            style: {
              background: '#1f2937',
              color: '#f9fafb',
              border: '1px solid #ef4444',
              fontWeight: '600',
            },
            iconTheme: {
              primary: '#ef4444',
              secondary: '#1f2937',
            },
            duration: 3000,
          });
        } else {
          toast.error(errorMsg || t('toasts.bioError'), {
            style: {
              background: '#1f2937',
              color: '#f9fafb',
              border: '1px solid #ef4444',
              fontWeight: '600',
            },
            iconTheme: {
              primary: '#ef4444',
              secondary: '#1f2937',
            },
            duration: 3000,
          });
        }
      } else {
        toast.error(t('toasts.bioError') || 'Failed to update bio', {
          style: {
            background: '#1f2937',
            color: '#f9fafb',
            border: '1px solid #ef4444',
            fontWeight: '600',
          },
          iconTheme: {
            primary: '#ef4444',
            secondary: '#1f2937',
          },
          duration: 3000,
        });
      }
    }
  }

  const changePass = async () => {
    if (!pass.trim()) {
      toast.error(t('toasts.oldPasswordRequired') || 'Old password is required', {
        style: {
          background: '#1f2937',
          color: '#f9fafb',
          border: '1px solid #ef4444',
          fontWeight: '600',
        },
        iconTheme: {
          primary: '#ef4444',
          secondary: '#1f2937',
        },
        duration: 3000,
      });
      return;
    }

    if (!newpass.trim()) {
      toast.error(t('toasts.passwordRequired') || 'New password is required', {
        style: {
          background: '#1f2937',
          color: '#f9fafb',
          border: '1px solid #ef4444',
          fontWeight: '600',
        },
        iconTheme: {
          primary: '#ef4444',
          secondary: '#1f2937',
        },
        duration: 3000,
      });
      return;
    }

    if (newpass.trim().length < 8) {
      toast.error(t('toasts.passwordTooShort') || 'Password must be at least 8 characters', {
        style: {
          background: '#1f2937',
          color: '#f9fafb',
          border: '1px solid #ef4444',
          fontWeight: '600',
        },
        iconTheme: {
          primary: '#ef4444',
          secondary: '#1f2937',
        },
        duration: 3000,
      });
      return;
    }

    const userId = state.user?.user.id;
    const accessToken = state.user?.accessToken;

    if (!userId || !accessToken) {
      toast.error(t('toasts.userNotFound'), {
        style: {
          background: '#1f2937',
          color: '#f9fafb',
          border: '1px solid #ef4444',
          fontWeight: '600',
        },
        iconTheme: {
          primary: '#ef4444',
          secondary: '#1f2937',
        },
        duration: 3000,
      });
      return;
    }

    try {
      // Step 1: Check old password
      const checkRes = await api.post(`/users/user/checkpass/${userId}`, {
        pass: pass.trim(),
      });

      // Verify the old password matches
      if (!checkRes.data.match) {
        toast.error(checkRes.data.message || t('toasts.incorrectOldPassword') || 'Incorrect old password', {
          style: {
            background: '#1f2937',
            color: '#f9fafb',
            border: '1px solid #ef4444',
            fontWeight: '600',
          },
          iconTheme: {
            primary: '#ef4444',
            secondary: '#1f2937',
          },
          duration: 3000,
        });
        return;
      }

      // Step 2: If check passed, update password
      const updateRes = await api.post(`/users/user/newpass/${userId}`, {
        pass: newpass.trim(),
      });

      if (updateRes.status === 201) {
        toast.success(t('toasts.passwordUpdated'), {
          style: {
            background: '#1f2937',
            color: '#f9fafb',
            border: '1px solid #FFD700',
            fontWeight: '600',
          },
          iconTheme: {
            primary: '#FFD700',
            secondary: '#1f2937',
          },
          duration: 3000,
        });
        setPass("");
        setNewPass("");
      } else {
        toast.error(t('toasts.unexpectedError'), {
          style: {
            background: '#1f2937',
            color: '#f9fafb',
            border: '1px solid #ef4444',
            fontWeight: '600',
          },
          iconTheme: {
            primary: '#ef4444',
            secondary: '#1f2937',
          },
          duration: 3000,
        });
      }
    } catch (err: any) {
      console.error("Error changing password:", err);
      if (err.response?.data?.message) {
        toast.error(err.response.data.message, {
          style: {
            background: '#1f2937',
            color: '#f9fafb',
            border: '1px solid #ef4444',
            fontWeight: '600',
          },
          iconTheme: {
            primary: '#ef4444',
            secondary: '#1f2937',
          },
          duration: 3000,
        });
      } else {
        toast.error(t('toasts.passwordError'), {
          style: {
            background: '#1f2937',
            color: '#f9fafb',
            border: '1px solid #ef4444',
            fontWeight: '600',
          },
          iconTheme: {
            primary: '#ef4444',
            secondary: '#1f2937',
          },
          duration: 3000,
        });
      }
    }
  };

  const handleUnblockUser = async (userId: string, username: string) => {
    try {
      await api.post(`/chat/users/unblock/${userId}`);
      queryClient.invalidateQueries({ queryKey: ["blockedUsers"] });
      socket.emit("unblock_user", userId);
    } catch (error) {
      console.error("Error unblocking user:", error);
      toast.error(t('chat.unblockError'), {
				style: {
					background: '#1f2937',
					color: '#f9fafb',
					border: '1px solid #ef4444',
					fontWeight: '600',
				},
				iconTheme: {
					primary: '#ef4444',
					secondary: '#1f2937',
				},
				duration: 3000,
			});
    }
  };

  useEffect(() => {
    queryClient.invalidateQueries({ queryKey: ["blockedUsers"] });
  }, [blockedUserCount]);

  return (
    <>
      {/* Settings Info */}
      <div className="param change-Info flex flex-col row-span-2 col-span-2">
        <div className="settings-info h-[50%]">
          <div className="nickname border-b border-solid  flex items-center gap-8 h-[100%]">
            <div className="left flex flex-[1] flex-col h-full justify-around">
              <h3 className="text-[1.3rem]">{t("settings.changeInfo")}</h3>
              {/* <SwingText text="Change your nickname" /> */}
              <p className="text-[#7A7A7A] text-[0.9rem]">
                {t("settings.nicknameDescription")}
              </p>
            </div>
            <div className="p-[2px] rounded-[22.5px] bg-gradient-to-r from-[#1e293b] to-[#facc154d]">
              <input
                type="text"
                placeholder={t("settings.nicknamePlaceholder")}
                onChange={(e) => setAlias(e.target.value)}
                value={alias}
                maxLength={10}
                minLength={3}
                className="font-mono w-full h-[41px] rounded-[22.5px] bg-[#0a0a0a] text-white px-4 outline-none"
              />
            </div>
            <div className="right w-[30%]" onClick={changeAlias}>
              <CustomButton text={t("settings.nickname")} />
            </div>
          </div>
        </div>


        <div className="settings-info h-[50%]">
          <div className="nickname items-center border-b border-solid  flex  gap-8 h-[100%]">
            <div className="left flex flex-[1] flex-col h-full justify-around">
              <h3 className="text-[1.3rem]">{t("settings.changePassword")}</h3>
              <p className="text-[#7A7A7A] text-[0.9rem]">
                {t("settings.passwordDescription")}
              </p>
            </div>
            <div className="p-[2px] rounded-[22.5px] bg-gradient-to-r from-[#1e293b] to-[#facc154d]">
              <input
                type="password"
                placeholder={t("settings.oldPasswordPlaceholder")}
                onChange={(e) => setPass(e.target.value)}
                value={pass}
                minLength={8}
                className="font-mono w-full h-[41px] rounded-[22.5px] bg-[#0a0a0a] text-white px-4 outline-none"
              />
            </div>
            <div className="p-[2px] rounded-[22.5px] bg-gradient-to-r from-[#1e293b] to-[#facc154d]">
              <input
                type="password"
                placeholder={t("settings.newPasswordPlaceholder")}
                onChange={(e) => setNewPass(e.target.value)}
                value={newpass}
                minLength={8}
                className="font-mono w-full h-[41px] rounded-[22.5px] bg-[#0a0a0a] text-white px-4 outline-none"
              />
            </div>
            <div className="right w-[30%]" onClick={changePass}>
              <CustomButton text={t("settings.newPassword")} />
              {/* <button className='font-mono w-full custom-button w-fullh p-2 rounded-[2rem] border-2 border-[#1e293b] text-center'>{t('settings.newPassword')}</button> */}
            </div>
          </div>
        </div>


        <div className="settings-info h-[50%]">
          <div className="nickname border-b border-solid  flex items-center gap-8 h-[100%]">
            <div className="left flex flex-[1] flex-col h-full justify-around">
              <h3 className="text-[1.3rem]">{t("settings.changeBio")}</h3>
            </div>
            <div className="flex-[2] p-[2px] rounded-[22.5px] bg-gradient-to-r from-[#1e293b] to-[#facc154d]">
              <input
                type="text"
                placeholder={t("settings.bioPlaceholder")}
                onChange={(e) => setBio(e.target.value)}
                value={bio}
                maxLength={90}
                minLength={1}
                className="font-mono w-full h-[41px] rounded-[22.5px] bg-[#0a0a0a] text-white px-4 outline-none"
              />
            </div>
            <div className="right w-[30%]" onClick={changeBio}>
              <CustomButton text={t("settings.newBioButton")} />
            </div>
          </div>
        </div>


      </div>
      {/* Settings Info */}

      {blockedUserCount > 0 && (
        <div className="row-span-6 col-span-1 border-r p-4 select-none">
          <h3 className="text-[1.3rem] mb-8">{t("settings.blockedFriends")}</h3>

          <div className="flex overflow-y-scroll gap-4 p-4 flex-col h-[80%] w-[100%]">
            {loadingBlocked && <p>{t('toasts.loading')}</p>}
            {errorBlocked && <p>{t("settings.errorLoadingBlocked")}</p>}
            {blockedUsers?.map((user) => (
              <div
                key={user.id}
                className="friend flex gap-24 items-center h-16"
              >
                <div className="lef bg-[#161616] p-2 rounded-[1rem] flex items-center gap-4 flex-[1] h-[100%] border border-border">
                  <img
                    src={
                      user.avatarurl?.startsWith("http")
                        ? user.avatarurl
                        : `${import.meta.env.VITE_API_URL?.replace(
                            "/api",
                            ""
                          )}${user.avatarurl}`
                    }
                    className="rounded-full size-[50px]"
                  />
                  <p>{user.username}</p>
                </div>
                <div className="w-40">
                  <button
                    onClick={() => handleUnblockUser(user.id, user.username)}
                    className="w-full"
                  >
                    <CustomButton text={t("settings.unblock")} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2FA */}
      <div
        className={`row-span-6 col-span-1 p-4  ${
          blockedUserCount > 0 ? "pl-8 " : "pl-0"
        } select-none`}
      >
        <h3 className="text-[1.3rem] mb-8">{t("settings.setup2fa")}</h3>
        <div className="flex flex-col w-[80%] p-4 m-auto gap-6 h-[80%] bg-[#161616] rounded-[1rem] border border-border">
          <p className="mb-2 font-mono text-[#998c00]">
            {t("settings.securityOptions")}
          </p>
          
          {initialMethod > 0 && (
            <p className="text-xs text-yellow-400 font-mono mb-2">
              {t('auth.twoFACannotDisable')}
            </p>
          )}

          <div className="flex flex-col gap-4 w-[70%] m-auto">
            {/* Off Option */}
            <label 
              className={`w-full text-center rounded-lg border p-[0.2rem] cursor-pointer transition-all
                ${twofaMethod === 0 
                  ? 'bg-yellow-400 border-yellow-400' 
                  : initialMethod > 0 
                    ? 'bg-neutral-800 border-neutral-700 opacity-50 cursor-not-allowed'
                    : 'bg-black border-neutral-800 hover:border-[#facc154d]'
                }`}
            >
              <input
                type="radio"
                name="twofa"
                checked={twofaMethod === 0}
                onChange={() => initialMethod === 0 && handle2FAChange(0)}
                disabled={initialMethod > 0}
                className="hidden"
              />
              <span className={`font-mono text-[0.9rem] rounded-[2rem] p-2 flex w-full items-center justify-center
                ${twofaMethod === 0 ? 'text-black' : 'text-white'}`}>
                {t('auth.twoFAOff')}
              </span>
            </label>

            {/* Email Option */}
            <label 
              className={`w-full text-center rounded-lg border p-[0.2rem] cursor-pointer transition-all
                ${twofaMethod === 1 
                  ? 'bg-yellow-400 border-yellow-400' 
                  : 'bg-black border-neutral-800 hover:border-[#facc154d]'
                }
                ${isUpdating2FA ? 'opacity-50 pointer-events-none' : ''}`}
            >
              <input
                type="radio"
                name="twofa"
                checked={twofaMethod === 1}
                onChange={() => handle2FAChange(1)}
                disabled={isUpdating2FA}
                className="hidden"
              />
              <span className={`font-mono text-[0.9rem] rounded-[2rem] p-2 flex w-full items-center justify-center
                ${twofaMethod === 1 ? 'text-black' : 'text-white'}`}>
                {t('auth.twoFAEmail')}
              </span>
            </label>

            {/* Authenticator Option */}
            <label 
              className={`w-full text-center rounded-lg border p-[0.2rem] cursor-pointer transition-all
                ${twofaMethod === 2 
                  ? 'bg-yellow-400 border-yellow-400' 
                  : 'bg-black border-neutral-800 hover:border-[#facc154d]'
                }
                ${isUpdating2FA ? 'opacity-50 pointer-events-none' : ''}`}
            >
              <input
                type="radio"
                name="twofa"
                checked={twofaMethod === 2}
                onChange={() => handle2FAChange(2)}
                disabled={isUpdating2FA}
                className="hidden"
              />
              <span className={`font-mono text-[0.9rem] rounded-[2rem] p-2 flex w-full items-center justify-center
                ${twofaMethod === 2 ? 'text-black' : 'text-white'}`}>
                {t('auth.twoFAAuthenticator')}
              </span>
            </label>
          </div>

          <div className="text-center text-xs text-neutral-400 mt-4">
            {twofaMethod === 0 && t('auth.twoFADescription.off')}
            {twofaMethod === 1 && t('auth.twoFADescription.email')}
            {twofaMethod === 2 && t('auth.twoFADescription.authenticator')}
          </div>
        </div>
      </div>

      {/* QR Code Modal */}
      <QRCodeModal
        isOpen={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        userId={state.user?.user.id}
        qrCode={qrCode}
        secret={secret}
        accessToken={state.user?.accessToken || ''}
        onSuccess={handleQRSuccess}
      />
    </>
  );
};

export default UserSetting;
