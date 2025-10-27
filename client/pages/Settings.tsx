import React, {useState, useEffect, useRef} from 'react'
import { CiCamera } from "react-icons/ci";
import { PongTheme, pongThemes, getThemeById } from "@/lib/themes";
import { useTranslation } from "react-i18next";
import { AvatarUpload } from '@/components/ff';
import api from '@/utils/Axios';
import { useAuth } from '@/hooks/useAuth';
import UserSetting  from '@/components/ProfileUserSettings';
import GameSetting from '@/components/ProfileGameSettings';
import { Link, Outlet } from 'react-router-dom';


const Settings = () => {
	const { t } = useTranslation();
	
	const [activeP, setActiveP] = useState<string>('user');

	const [avatarPanel, setAvatarPanel] = useState(false)
	const [error, setError] = useState<string | null>(null);
	const [selectedFile, setSelectedFile] = useState<File | null>(null);
	const [preview, setPreview] = useState<string | null>(null);
	const [uploading, setUploading] = useState(false);
	const [success, setSuccess] = useState<string | null>(null);

	const avatarPanelRef = useRef(null);
	const { state, dispatch } = useAuth();
	const user = state?.user?.user;

	// Get the current avatar URL from the user context (which gets updated by dispatch)
	const currentAvatarUrl = user?.avatarurl;

	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			if (avatarPanelRef.current && event.target === avatarPanelRef.current) {
				setAvatarPanel(false);
				// Reset states when closing
				setSelectedFile(null);
				setPreview(null);
				setError(null);
				setSuccess(null);
			}
		}
		document.addEventListener('click', handleClickOutside)

		return () => {
			document.removeEventListener('click', handleClickOutside)
		}
	},[])

	
	const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		
		if (!file) return;
	
		// Validate file type
		const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
		if (!allowedTypes.includes(file.type)) {
		  setError(t('settings.invalidFileType'));
		  return;
		}
	
		// Validate file size (e.g., max 5MB)
		const maxSize = 5 * 1024 * 1024; // 5MB
		if (file.size > maxSize) {
		  setError(t('settings.fileTooLarge'));
		  return;
		}
	
		setSelectedFile(file);
		setError(null);
	
		// Creates a reader to access file contents
		const reader = new FileReader();
		// Runs when file is done reading
		reader.onloadend = () => {
		  // Stores preview to show it in UI
		  setPreview(reader.result as string);
		};
		// Converts the file to Base64 for preview
		reader.readAsDataURL(file);
	  };


	const handleUpload = async () => {
		if (!selectedFile) {
			setError(t('settings.selectFile'));
			return;
		}

		setUploading(true);
		setError(null);
		setSuccess(null);

		try {
			const formData = new FormData();
			formData.append('avatar', selectedFile);
			const res = await api.post(`/users/user/ChangeAvatar/${user.id}`,
				formData)

			const newAvatarUrl = `${import.meta.env.VITE_SERVER_URL}${res.data.avatarUrl}`;
			
			// Update the context immediately so profile updates without refresh
			dispatch({
				type: 'Update_User_Avatar',
				payload: newAvatarUrl
			});

			setSuccess(t('settings.avatarUploaded'));
			
			// Close the panel and reset states after a short delay to show success message
			setTimeout(() => {
				setAvatarPanel(false);
				setSelectedFile(null);
				setPreview(null);
				setSuccess(null);
			}, 1000);

		} catch (err: any) {
			console.error('Avatar upload error:', err);
			const errorMessage = err.response?.data?.error || err.message || t('settings.uploadFailed');
			setError(errorMessage);
		} finally {
			setUploading(false);
		}
	};

  return (
	<>
	<div className="h-[90%] bg-black text-white flex flex-col">
		{avatarPanel &&
			<div ref={avatarPanelRef} className='select-none avatar-panel absolute w-full h-full top-0 left-0 bg-[hsla(215,15%,40%,0.5)] backdrop-blur-sm z-[51] font-mono transition duration-300 ease-in-out open'>
				<div className='avatar_div flex flex-col border-[1px] items-center justify-around border-[rgb(250_204_21_/_42%)] max-w-[651px] shadow-[0px_4px_16px_hsla(200,10%,4%,0.2)] rounded-[12px] border-[rgb(55_65_81)] mx-auto mt-[10rem] max-h-48 overflow-y-auto  z-[2] bg-[#161616bf] w-[50rem] min-h-[30rem] p-4'>
					
					<div className=''>
						<label htmlFor="avatar-input"
						className="border-[1px] font-mono border-[#ffd700] w-fit px-4 py-2 bg-transparent text-white text-center rounded cursor-pointer hover:bg-[#ffd700] hover:text-[black] transition"
						>
						{t('settings.chooseAvatar')}
						</label>
						<input id="avatar-input" type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={handleFileSelect} className="hidden"/>
					</div>

					{/* Preview */}
					{preview ? (
						<div className="mb-4">
						<img 
							src={preview} 
							alt={t('settings.avatarPreview')}
							className="w-32 h-32 rounded-full object-cover mx-auto"
						/>
						<p className="font-mono text-center text-sm text-gray-600 mt-2">
							{selectedFile?.name}
						</p>
						</div>
					):
					<div className="mb-4">
					<img 
						src="/assets/avatar.png" 
						alt={t('settings.avatarPreview')}
						className="w-32 h-32 rounded-full object-cover mx-auto"
						/>
						<p className="font-mono text-center text-sm text-gray-600 mt-2">
							avatar
						</p>
					</div>
					}

					{/* Error/Success Messages */}
					{error && (
						<div className="text-red-500 text-sm text-center mb-2">
							{error}
						</div>
					)}
					{success && (
						<div className="text-green-500 text-sm text-center mb-2">
							{success}
						</div>
					)}

					{/* Upload Button */}
						<button
							onClick={handleUpload}
							disabled={!selectedFile || uploading}
							className="border-[1px] font-mono border-[#ffd700] w-fit px-4 py-2 bg-[#ffd700] text-black  disabled:text-white rounded disabled:bg-[#000000]  disabled:cursor-not-allowed transition"
						>
						{uploading ? t('settings.uploading') : t('settings.uploadAvatar')}
					</button>
				</div>
			</div>
		}
		<div className="container grid grid-rows-[1fr_2fr] profile-settings h-full">

			{/************ Header ************/}
            <div className="header-card p-4 relative">
				
                <div className="header-content bg-gradient-to-r from-[#FFEA00] to-[#998C00] rounded-[1rem] h-[15rem]">
                    
                    <div className='stat-section flex justify-between bg-[#161616bf] rounded-[1rem] p-4 absolute w-[102%] left-1/2 bottom-24 -translate-x-1/2 h-24'>
                    </div>
                    
                    <div className="profile-section absolute w-fit -translate-x-1/2 -translate-y-1/2 left-[10%] top-[42.2%] flex flex-col items-center gap-4">
					
						<div className="relative overflow-hidden rounded-full">
							<img 
								src={currentAvatarUrl} 
								key={currentAvatarUrl} 
								className="rounded-full w-40 h-40" 
								alt="avatar" 
							/>
							<span onClick={()=> setAvatarPanel(true)} className="cursor-pointer absolute bottom-0 left-0 w-full h-[3rem] bg-[#161616bf] flex items-center justify-center">
								<CiCamera className="text-white text-[1.7rem]" />
							</span>
						</div>
						
						<div className="profile-info">
							<h2>{user.username}</h2>
						</div>
                    
					</div>
                    
                </div>
            </div>

			{/* <AvatarUpload /> */}

			<div className='settings-layout h-[50rem] grid grid-rows-8 grid-cols-2'>
				
				<nav className='col-span-2'>
					<ul className='flex items-center justify-center gap-16'>
						<li ><Link onClick={()=> setActiveP('game')} className={`${activeP == 'game' ? '!text-black !bg-[#facc15]' : ''} font-mono p-4 rounded-lg border border-[#facc154d] text-white hover:text-black hover:bg-[#facc15] transition duration-300`} to="game">{t('settings.gameSettings')}</Link></li>
						{/* <li><Link to="security">Security Settings</Link></li> */}
						<li><Link onClick={()=> setActiveP('user')} className={` ${activeP == 'user' ? '!text-black !bg-[#facc15]' : ''} font-mono p-4 rounded-lg border border-[#facc154d] text-white hover:text-black hover:bg-[#facc15] transition duration-300`} to="user">{t('settings.userSettings')}</Link></li>
					</ul>
				</nav>
				{/* <UserSetting/> */}

				{/* <GameSetting /> */}
				<Outlet />
				

			</div>

			</div>
			
		</div>

		{/* Remote Game Theme Section (below main grid)
		<div className="container mx-auto px-8 pb-8 mt-8">

		</div> */}
	</>
  )
}
export default Settings
