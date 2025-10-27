import { GameSettings, DEFAULT_SETTINGS } from "@/lib/gameConfig";
import { useTranslation } from 'react-i18next';

interface GameSettingsProps {
  isOpen: boolean;
  onClose: () => void;
  settings: GameSettings;
  onSettingsChange: (settings: GameSettings) => void;
}

export function GameSettingsModal({
  isOpen,
  onClose,
  settings,
  onSettingsChange,
}: GameSettingsProps) {
  const { t } = useTranslation();
  
  if (!isOpen) return null;

  const updateSetting = <K extends keyof GameSettings>(
    key: K,
    value: GameSettings[K],
  ) => {
    onSettingsChange({ ...settings, [key]: value });
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 overflow-y-auto scrollbar-arcade w-full h-full" style={{ 
      zoom: '1.0',
      transform: 'scale(1.0)',
      transformOrigin: 'top left'
    }}>
      <div className="bg-gradient-to-br from-gray-900 to-black border-2 border-[#FFD700] rounded-2xl p-6 max-w-lg w-full mx-4 shadow-2xl my-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-[#FFD700] flex items-center gap-2" style={{ fontFamily: 'Zen Dots' }}>
            ⚙️ {t('gamesettings.head')}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-2xl hover:rotate-90 transition-all duration-300"
          >
            ✕
          </button>
        </div>

        <div className="space-y-8">
          {/* Ball Speed with Visual Indicators */}
          <div className="bg-black/30 p-6 rounded-xl border border-[#FFD700]/20">
            <h3 className="text-lg font-semibold text-[#FFD700] mb-4 flex items-center gap-2">
              ⚡ {t('gamesettings.speed.label')}
            </h3>
            <div className="grid grid-cols-3 gap-3">
              {(["slow", "normal", "fast"] as const).map((speed) => (
                <button
                  key={speed}
                  onClick={() => updateSetting("ballSpeed", speed)}
                  className={`p-4 rounded-lg text-sm font-medium transition-all duration-300 border-2 [&_*]:text-inherit ${
                    settings.ballSpeed === speed
                      ? "bg-[#FFD700] text-black shadow-2xl transform scale-105 border-[#FFD700]"
                      : "bg-gray-800 text-white hover:bg-gray-700 border-gray-600 hover:border-[#FFD700]/50"
                  }`}
                >
                  <div className="flex flex-col items-center gap-2">
                    <div className={`w-4 h-4 rounded-full ${
                      speed === 'slow' ? 'bg-green-500' : 
                      speed === 'normal' ? 'bg-yellow-500' : 'bg-red-500'
                    }`}></div>
                    <span className="inherit">{t(`gamesettings.speed.${speed}`)}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Canvas Shape with Visual Previews */}
          <div className="bg-black/30 p-6 rounded-xl border border-[#FFD700]/20">
            <h3 className="text-lg font-semibold text-[#FFD700] mb-4 flex items-center gap-2">
              📐 {t('gamesettings.canvashape.label')}
            </h3>
            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  { key: "rectangle", label: "rectangle", width: "32px", height: "20px" },
                  { key: "square", label: "square", width: "24px", height: "24px" },
                  { key: "wide", label: "wide", width: "40px", height: "16px" },
                ] as const
              ).map(({ key, label, width, height }) => (
                <button
                  key={key}
                  onClick={() => updateSetting("canvasShape", key)}
                  className={`p-4 rounded-lg text-sm font-medium transition-all duration-300 border-2 [&_*]:text-inherit ${
                    settings.canvasShape === key
                      ? "bg-[#FFD700] text-black shadow-2xl transform scale-105 border-[#FFD700]"
                      : "bg-gray-800 text-white hover:bg-gray-700 border-gray-600 hover:border-[#FFD700]/50"
                  }`}
                >
                  <div className="flex flex-col items-center gap-3">
                    <div 
                      className="border-2 border-current"
                      style={{ width, height }}
                    ></div>
                    <span className="inherit">{t(`gamesettings.canvashape.${label}`)}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Score Selection - Preset Options Only */}
          <div className="bg-black/30 p-6 rounded-xl border border-[#FFD700]/20">
            <h3 className="text-lg font-semibold text-[#FFD700] mb-4 flex items-center gap-2">
              🏆 {t('gamesettings.score.label')}
            </h3>
            
            {/* Preset Score Buttons Only */}
            <div className="grid grid-cols-3 gap-3">
              {([3, 5, 7] as const).map((score) => (
                <button
                  key={score}
                  onClick={() => updateSetting("scoreToWin", score)}
                  className={`p-3 rounded-lg text-sm font-medium transition-all duration-300 border-2 ${
                    settings.scoreToWin === score
                      ? "bg-[#FFD700] text-black shadow-2xl transform scale-105 border-[#FFD700]"
                      : "bg-gray-800 text-white hover:bg-gray-700 border-gray-600 hover:border-[#FFD700]/50"
                  }`}
                >
                  {score} {t('gamesettings.score.points')}
                </button>
              ))}
            </div>
          </div>

          {/* Enhanced Reset to Default */}
          <div className="pt-6 border-t border-[#FFD700]/30">
            <button
              onClick={() => onSettingsChange(DEFAULT_SETTINGS)}
              className="w-full px-6 py-4 bg-gradient-to-r from-gray-800 to-gray-900 text-[#FFD700] rounded-xl hover:from-gray-700 hover:to-gray-800 border border-[#FFD700]/50 transition-all duration-300 font-bold text-lg hover:shadow-2xl transform hover:scale-105 flex items-center justify-center gap-2"
            >
              🔄 {t('gamesettings.button')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
