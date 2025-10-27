import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next';
import { PongTheme, pongThemes, getThemeById } from "@/lib/themes";
import { ThemeSelector } from "@/components/ThemeSelector";
import { useAuth } from '@/hooks/useAuth';
import { useStore } from '@/store/useStore';

const GameSetting = () => {
	const { t } = useTranslation();
	const { state } = useAuth();
	const userId = state?.user?.user?.id;
	
	// Use store for theme management
	const remoteTheme = useStore(state => state.remoteTheme);
	const isLoading = useStore(state => state.isThemeLoading);
	const saveRemoteTheme = useStore(state => state.saveRemoteTheme);
	
	const [leftPaddleY, setLeftPaddleY] = useState(50);
	const [rightPaddleY, setRightPaddleY] = useState(50);

	useEffect(() => {
		const interval = setInterval(() => {
			const time = Date.now() / 1000;
			setLeftPaddleY(50 + Math.sin(time) * 20);
			setRightPaddleY(50 + Math.sin(time + Math.PI / 2) * 20);
		}, 50);

		return () => clearInterval(interval);
	}, []);

	const handleRemoteThemeChange = async (theme: PongTheme) => {
		if (userId) {
			try {
				await saveRemoteTheme(Number(userId), theme.id);
			} catch (err) {
				// Error already logged in store
			}
		}
	};

	return (
		<>
			<div className="col-span-2 row-span-7 bg-gradient-to-br from-gray-800/50 to-black/50 backdrop-blur-sm rounded-2xl p-6 border border-yellow-400/30 shadow-2xl">
				<h2 className="text-2xl font-bold text-yellow-400 mb-6 text-center flex items-center justify-center gap-3" style={{ fontFamily: 'Zen Dots' }}>
					<span>🌐</span> {t('settings.remoteGameTheme')}
				</h2>

				<div className="flex gap-8">
					{/* Left Side - Preview */}
					<div className="flex-[2] flex flex-col">
						<div className="relative w-4/5 h-80 mx-auto rounded-2xl overflow-hidden border-2 border-yellow-400/50 shadow-2xl" 
							style={{
								background: remoteTheme?.colors?.background || '#1a1a2e',
								boxShadow: `0 0 30px ${remoteTheme?.colors?.accent || '#FFD700'}30`
							}}>
							
							{/* Center Line */}
							<div 
								className="absolute left-1/2 top-0 bottom-0 w-1 transform -translate-x-1/2 opacity-70"
								style={{ 
									background: `linear-gradient(to bottom, transparent, ${remoteTheme?.colors?.accent || '#FFD700'}, transparent)` 
								}}
							></div>
							
							{/* Left Paddle */}
							<div 
								className="absolute w-4 h-20 rounded-full transition-all duration-100 shadow-lg"
								style={{
									left: "15px",
									top: `${Math.max(10, Math.min(90, leftPaddleY))}%`,
									transform: "translateY(-50%)",
									backgroundColor: remoteTheme?.colors?.paddle || '#00ff88',
									boxShadow: `0 0 20px ${remoteTheme?.colors?.paddle || '#00ff88'}60`
								}}
							></div>
							
							{/* Right Paddle */}
							<div 
								className="absolute w-4 h-20 rounded-full transition-all duration-100 shadow-lg"
								style={{
									right: "15px",
									top: `${Math.max(10, Math.min(90, rightPaddleY))}%`,
									transform: "translateY(-50%)",
									backgroundColor: remoteTheme?.colors?.paddle || '#00ff88',
									boxShadow: `0 0 20px ${remoteTheme?.colors?.paddle || '#00ff88'}60`
								}}
							></div>
							
							{/* Ball */}
							<div 
								className="absolute w-4 h-4 rounded-full transition-all duration-75"
								style={{
									left: `50%`,
									top: `50%`,
									transform: "translate(-50%, -50%)",
									backgroundColor: remoteTheme?.colors?.ball || remoteTheme?.colors?.accent || '#FFD700',
									boxShadow: `0 0 25px ${remoteTheme?.colors?.ball || remoteTheme?.colors?.accent || '#FFD700'}80`
								}}
							></div>
							
							{/* Score */}
							<div className="absolute top-4 left-1/2 transform -translate-x-1/2">
								<div className="flex items-center gap-8 text-2xl font-bold" style={{ color: remoteTheme?.colors?.accent || '#FFD700' }}>
									<span>0</span>
									<span>•</span>
									<span>0</span>
								</div>
							</div>
						</div>

						{/* Theme Description */}
						<div className="mt-8 p-6 bg-gradient-to-br from-black/40 to-gray-800/40 backdrop-blur-sm rounded-xl border border-yellow-400/30 shadow-lg w-4/5 mx-auto">
							<div className="flex items-center gap-3 mb-3">
								<div className="text-3xl">{remoteTheme?.centerSymbol || '⚡'}</div>
								<div>
									<h3 className="text-yellow-400 font-bold text-xl" style={{ fontFamily: 'Zen Dots' }}>
										{remoteTheme?.name || 'Default'} {t('home.theme')}
									</h3>
									<div className="flex items-center gap-4 mt-1">
										<div className="flex items-center gap-2">
											<div className="w-3 h-3 rounded-full" style={{ backgroundColor: remoteTheme?.colors?.ball || '#FFD700' }}></div>
											<span className="text-xs text-gray-400">Ball</span>
										</div>
										<div className="flex items-center gap-2">
											<div className="w-3 h-3 rounded-full" style={{ backgroundColor: remoteTheme?.colors?.paddle || '#00ff88' }}></div>
											<span className="text-xs text-gray-400">Paddles</span>
										</div>
										<div className="flex items-center gap-2">
											<div className="w-3 h-3 rounded-full" style={{ backgroundColor: remoteTheme?.colors?.accent || '#FFD700' }}></div>
											<span className="text-xs text-gray-400">Accents</span>
										</div>
									</div>
								</div>
							</div>
							<p className="text-gray-300 text-sm leading-relaxed">
								{t('settings.themeDescription')}
							</p>
						</div>
					</div>

					{/* Right Side - Theme Selector */}
					<div className="flex-[1]">
						<div className="bg-gradient-to-br from-gray-800/50 to-black/50 backdrop-blur-sm rounded-2xl p-6 border border-yellow-400/30 shadow-2xl">
							<h2 className="text-xl font-bold text-yellow-400 mb-4 text-center flex items-center justify-center gap-2" style={{ fontFamily: 'Zen Dots' }}>
								🎨 {t('settings.themeSelection')}
							</h2>
							<div className="space-y-3">
								<ThemeSelector
									currentTheme={remoteTheme}
									onThemeChange={handleRemoteThemeChange}
								/>
							</div>
						</div>
					</div>
				</div>
			</div>
		</>
	)
}

export default GameSetting