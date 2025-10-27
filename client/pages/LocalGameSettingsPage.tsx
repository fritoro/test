import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";  
import { ThemeSelector } from "@/components/ThemeSelector";
import { GameSettingsModal } from "@/components/GameSettings";
import { pongThemes, PongTheme } from "@/lib/themes";
import { GameSettings, DEFAULT_SETTINGS } from "@/lib/gameConfig";
import { useNavigate } from "react-router-dom";

export default function LocalGameSettingsPage() {
  const { t } = useTranslation();
  const [currentTheme, setCurrentTheme] = useState<PongTheme>(pongThemes[0]);
  const [gameSettings, setGameSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const [showSettings, setShowSettings] = useState(false);
  const [ballX, setBallX] = useState(50);
  const [ballY, setBallY] = useState(50);
  const [ballVX, setBallVX] = useState(2);
  const [ballVY, setBallVY] = useState(0.8);
  const [leftPaddleY, setLeftPaddleY] = useState(50);
  const [rightPaddleY, setRightPaddleY] = useState(50);
  const navigate = useNavigate();

  // Simple animation: static ball in center, only paddles move (faster)
  useEffect(() => {
    // Set ball to center and keep it there
    setBallX(50);
    setBallY(50);
    setBallVX(0);
    setBallVY(0);
    
    const interval = setInterval(() => {
      // Only animate paddles - much faster movement (tripled speed)
      const time = Date.now() / 1000; // 3x faster (was 3000, now 1000)
      setLeftPaddleY(50 + Math.sin(time) * 20);
      setRightPaddleY(50 + Math.sin(time + Math.PI / 2) * 20); // Different phase
    }, 50);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className=" container bg-black text-white pt-16 relative overflow-y-auto scrollbar-arcade w-full h-[calc(100svh-300px)]" style={{ 
      zoom: '1.0',
      transform: 'scale(1.0)',
      transformOrigin: 'top left'
    }}>
      {/* Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-black via-gray-900 to-black opacity-50"></div>
      
      <div className="relative h-full flex flex-col px-8">
        {/* Enhanced Header */}
        <div className="text-center py-6">
          <h1 className="text-4xl font-bold text-white mb-2 drop-shadow-2xl" style={{ fontFamily: 'Zen Dots' }}>
             {t('localgame.title')}
          </h1>
          <p className="text-lg text-gray-300">{t('localgame.subtitle')}</p>
        </div>
        
        {/* Main Layout - Larger and More Visual */}
        <div className="flex-1 flex gap-8 max-w-full mx-auto w-full">
          
          {/* Left Side - Enhanced Game Preview (Bigger) */}
          <div className="flex-[2] flex flex-col min-h-0">
            <div className="bg-gradient-to-br from-gray-800/50 to-black/50 backdrop-blur-sm rounded-2xl p-6 border border-yellow-400/30 shadow-2xl h-full">
              <h2 className="text-2xl font-bold text-yellow-400 mb-6 text-center flex items-center justify-center gap-3" style={{ fontFamily: 'Zen Dots' }}>
                <span>🎯</span> {t('localgame.preview')} <span>🎯</span>
              </h2>
              
              {/* Larger Game Preview Container */}
              <div className="relative w-4/5 h-80 mx-auto rounded-2xl overflow-hidden border-2 border-yellow-400/50 shadow-2xl" 
                   style={{
                     background: currentTheme?.colors?.background || '#1a1a2e',
                     boxShadow: `0 0 30px ${currentTheme?.colors?.accent || '#FFD700'}30`
                   }}>
                
                {/* Enhanced Center Line */}
                <div 
                  className="absolute left-1/2 top-0 bottom-0 w-1 transform -translate-x-1/2 opacity-70"
                  style={{ 
                    background: `linear-gradient(to bottom, transparent, ${currentTheme?.colors?.accent || '#FFD700'}, transparent)` 
                  }}
                ></div>
                
                {/* Enhanced Left Paddle */}
                <div 
                  className="absolute w-4 h-20 rounded-full transition-all duration-100 shadow-lg"
                  style={{
                    left: "15px",
                    top: `${Math.max(10, Math.min(90, leftPaddleY))}%`,
                    transform: "translateY(-50%)",
                    backgroundColor: currentTheme?.colors?.paddle || '#00ff88',
                    boxShadow: `0 0 20px ${currentTheme?.colors?.paddle || '#00ff88'}60`
                  }}
                ></div>
                
                {/* Enhanced Right Paddle */}
                <div 
                  className="absolute w-4 h-20 rounded-full transition-all duration-100 shadow-lg"
                  style={{
                    right: "15px",
                    top: `${Math.max(10, Math.min(90, rightPaddleY))}%`,
                    transform: "translateY(-50%)",
                    backgroundColor: currentTheme?.colors?.paddle || '#00ff88',
                    boxShadow: `0 0 20px ${currentTheme?.colors?.paddle || '#00ff88'}60`
                  }}
                ></div>
                
                {/* Enhanced Ball with Trail Effect */}
                <div 
                  className="absolute w-4 h-4 rounded-full transition-all duration-75"
                  style={{
                    left: `${ballX}%`,
                    top: `${ballY}%`,
                    transform: "translate(-50%, -50%)",
                    backgroundColor: currentTheme?.colors?.ball || currentTheme?.colors?.accent || '#FFD700',
                    boxShadow: `0 0 25px ${currentTheme?.colors?.ball || currentTheme?.colors?.accent || '#FFD700'}80`
                  }}
                ></div>
                
                {/* Score Display */}
                <div className="absolute top-4 left-1/2 transform -translate-x-1/2">
                  <div className="flex items-center gap-8 text-2xl font-bold" style={{ color: currentTheme?.colors?.accent || '#FFD700' }}>
                    <span>0</span>
                    <span>•</span>
                    <span>0</span>
                  </div>
                </div>
              </div>
              
              {/* Enhanced Theme Description - Lower position and richer content */}
              <div className="mt-8 p-6 bg-gradient-to-br from-black/40 to-gray-800/40 backdrop-blur-sm rounded-xl border border-yellow-400/30 shadow-lg">
                <div className="flex items-center gap-3 mb-3">
                  <div className="text-3xl">{currentTheme?.centerSymbol || '⚡'}</div>
                  <div>
                    <h3 className="text-yellow-400 font-bold text-xl" style={{ fontFamily: 'Zen Dots' }}>
                      {currentTheme?.name || 'Default'} Theme
                    </h3>
                    <div className="flex items-center gap-4 mt-1">
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: currentTheme?.colors?.ball || '#FFD700' }}
                        ></div>
                        <span className="text-xs text-gray-400">{t('localgame.colors.ball')}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: currentTheme?.colors?.paddle || '#00ff88' }}
                        ></div>
                        <span className="text-xs text-gray-400">{t('localgame.colors.paddles')}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: currentTheme?.colors?.accent || '#FFD700' }}
                        ></div>
                        <span className="text-xs text-gray-400">{t('localgame.colors.accents')}</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <p className="text-gray-300 text-sm leading-relaxed">
                    {t('localgame.themeDescription', { themeName: currentTheme?.name || 'Default' })}
                  </p>
                  <div className="flex items-center gap-4 text-xs text-gray-400 pt-2 border-t border-gray-700/50">
                    <div className="flex items-center gap-1">
                      <span>🎨</span>
                      <span>{t('localgame.features.visualStyle')}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>✨</span>
                      <span>{t('localgame.features.enhancedEffects')}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>🎯</span>
                      <span>{t('localgame.features.optimizedGameplay')}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          {/* Right Side - Enhanced Theme Selection & Settings */}
          <div className="flex-[1] flex flex-col gap-6">
            
            {/* Enhanced Theme Selector */}
            <div className="bg-gradient-to-br from-gray-800/50 to-black/50 backdrop-blur-sm rounded-2xl p-6 border border-yellow-400/30 shadow-2xl">
              <h2 className="text-xl font-bold text-yellow-400 mb-4 text-center flex items-center justify-center gap-2" style={{ fontFamily: 'Zen Dots' }}>
                🎨 {t('localgame.themeSelection')}
              </h2>
              <div className="space-y-3">
                <ThemeSelector
                  currentTheme={currentTheme}
                  onThemeChange={setCurrentTheme}
                />
              </div>
            </div>

            {/* Visual Game Settings Preview */}
            <div className="bg-gradient-to-br from-gray-800/50 to-black/50 backdrop-blur-sm rounded-2xl p-6 border border-yellow-400/30 shadow-2xl">
              <h3 className="text-lg font-bold text-yellow-400 mb-4 text-center flex items-center justify-center gap-2">
                ⚙️ {t('localgame.currentSettings')}
              </h3>
              <div className="space-y-4 text-sm">
                
                {/* Ball Speed Visual */}
                <div className="flex justify-between items-center p-3 bg-black/30 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <span className="text-gray-300">{t('localgame.ballSpeed')}:</span>
                    <div className="flex space-x-1">
                      {['slow', 'normal', 'fast'].map((speed, index) => (
                        <div 
                          key={speed}
                          className={`w-3 h-3 rounded-full ${gameSettings.ballSpeed === speed ? 'ring-2 ring-yellow-400' : ''}`}
                          style={{ 
                            backgroundColor: speed === 'slow' ? '#22c55e' : speed === 'normal' ? '#eab308' : '#ef4444' 
                          }}
                        ></div>
                      ))}
                    </div>
                  </div>
                  <span className="font-medium capitalize bg-yellow-400 px-2 py-1 rounded" style={{ color: '#000000' }}>{gameSettings.ballSpeed}</span>
                </div>

                {/* Canvas Shape Visual */}
                <div className="flex justify-between items-center p-3 bg-black/30 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <span className="text-gray-300">{t('localgame.canvasShape')}:</span>
                    <div className="flex items-center space-x-2">
                      <div 
                        className={`border-2 ${gameSettings.canvasShape === 'rectangle' ? 'border-yellow-400' : 'border-gray-600'}`}
                        style={{
                          width: gameSettings.canvasShape === 'rectangle' ? '20px' : gameSettings.canvasShape === 'square' ? '16px' : '24px',
                          height: gameSettings.canvasShape === 'square' ? '16px' : '12px'
                        }}
                      ></div>
                    </div>
                  </div>
                  <span className="font-medium capitalize bg-yellow-400 px-2 py-1 rounded" style={{ color: '#000000' }}>{gameSettings.canvasShape}</span>
                </div>
                
                {/* Win Score */}
                <div className="flex justify-between items-center p-3 bg-black/30 rounded-lg">
                  <span className="text-gray-300">{t('localgame.winScore')}:</span>
                  <span className="text-yellow-400 font-medium">{gameSettings.scoreToWin}</span>
                </div>
              </div>
            </div>

            {/* Enhanced Action Buttons */}
            <div className="space-y-4">
              <button
                onClick={() => navigate("/play", { 
                  state: { 
                    theme: currentTheme,
                    settings: gameSettings 
                  } 
                })}
                className="w-full bg-gradient-to-r from-yellow-500 via-yellow-400 to-yellow-500 text-black font-bold py-4 px-6 rounded-xl text-lg hover:from-yellow-400 hover:to-yellow-300 transition-all duration-300 transform hover:scale-105 active:scale-95 shadow-2xl"
                style={{ fontFamily: 'Zen Dots' }}
              >
                🚀 {t('localgame.startGame')}
              </button>
              
              <button
                onClick={() => setShowSettings(true)}
                className="w-full bg-transparent border-2 border-yellow-400 text-yellow-400 font-bold py-4 px-6 rounded-xl text-lg hover:bg-yellow-400/10 hover:border-yellow-300 transition-all duration-300 transform hover:scale-105 active:scale-95 shadow-xl"
                style={{ fontFamily: 'Zen Dots' }}
              >
                ⚙️ {t('localgame.advancedSettings')}
              </button>
            </div>
          </div>
        </div>

        {/* Enhanced Settings Modal */}
        <GameSettingsModal
          isOpen={showSettings}
          onClose={() => setShowSettings(false)}
          settings={gameSettings}
          onSettingsChange={setGameSettings}
        />
      </div>
    </div>
  );
}
