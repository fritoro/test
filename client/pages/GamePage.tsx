import { useLocation, useNavigate } from 'react-router-dom';
import { PongTable } from '@/components/PongTable';
import { pongThemes, getThemeById, PongTheme } from '@/lib/themes';
import { GameSettings, DEFAULT_SETTINGS } from '@/lib/gameConfig';
import { useLocalGame } from '@/hooks/useLocalGame';
import { useGameInput } from '@/hooks/useGameInput';
import { useStore } from '@/store/useStore.ts';
import { useTranslation } from 'react-i18next';
import { LoadingAnimation } from '@/components/LoadingAnimation';

export default function GamePage() {
  const location = useLocation(); 
  const navigate = useNavigate();
  const store = useStore();
  const { t } = useTranslation();
  const { theme, settings } = (location.state as { theme: PongTheme; settings: GameSettings }) || { theme: pongThemes[0], settings: DEFAULT_SETTINGS };
  const currentTheme = theme || pongThemes[0];
  const gameSettings = settings || DEFAULT_SETTINGS;
  const { gameStarted, gameState, connectionStatus, roomId, error, startGame, retry } = useLocalGame({ theme: currentTheme, settings: gameSettings });
  useGameInput(store.socket);

  const handleStartGame = startGame;
  const handleRetry = retry;

  // Show error state
  if (connectionStatus === 'error' || error) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 overflow-y-auto scrollbar-golden w-full" 
           style={{ 
             background: `linear-gradient(135deg, ${currentTheme.colors.background} 0%, #1a1a2e 100%)`,
             zoom: '1.0',
             transform: 'scale(1.0)',
             transformOrigin: 'top left'
           }}>
        <div className="text-center max-w-md">
          <h1 className="text-2xl font-bold mb-4" style={{ color: currentTheme.colors.text }}>
            ❌ {t('game.connectionError', 'Connection Error')}
          </h1>
          <p className="mb-6" style={{ color: currentTheme.colors.text }}>
            {error || t('game.failedToConnect', 'Failed to connect to game server')}
          </p>
          <div className="space-y-3">
            <button
              onClick={handleRetry}
              className="px-6 py-3 rounded-lg font-semibold transition-all duration-300 hover:scale-105"
              style={{
                backgroundColor: currentTheme.colors.paddle,
                color: currentTheme.id === "pacman" || currentTheme.id === "space" ? "#000000" : "#ffffff",
              }}
            >
              🔄 {t('game.retryConnection', 'Retry Connection')}
            </button>
            <button
              onClick={() => navigate("/home")}
              className="block mx-auto px-4 py-2 rounded border-2 transition-all duration-300 hover:scale-105"
              style={{
                borderColor: currentTheme.colors.accent,
                color: currentTheme.colors.text,
                backgroundColor: "transparent",
              }}
            >
              ← {t('navigation.returnHome', 'Back to Home')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Show loading state
  if (connectionStatus === 'connecting' && !gameState) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 overflow-y-auto scrollbar-golden w-full" 
           style={{ 
             background: `linear-gradient(135deg, ${currentTheme.colors.background} 0%, #1a1a2e 100%)`,
             zoom: '1.0',
             transform: 'scale(1.0)',
             transformOrigin: 'top left'
           }}>
        <div className="text-center">
          <LoadingAnimation size="large" className="mb-4" />
          <h1 className="text-2xl font-bold mb-2" style={{ color: currentTheme.colors.text }}>
            🎮 {t('game.connecting', 'Connecting to Game')}...
          </h1>
          <p style={{ color: currentTheme.colors.text }}>
            {t('game.settingUpMatch', 'Setting up your Pong match')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen transition-all duration-700 ease-in-out px-4 py-8 overflow-y-auto scrollbar-golden w-full"
      style={{
        background:
          currentTheme.id === "space"
            ? `linear-gradient(135deg, ${currentTheme.colors.background} 0%, #1a1a2e 50%, #16213e 100%)`
            : currentTheme.id === "moroccan"
              ? `linear-gradient(135deg, ${currentTheme.colors.background} 0%, #1e40af 100%)`
              : currentTheme.id === "arcade"
                ? `linear-gradient(135deg, ${currentTheme.colors.background} 0%, #0f172a 100%)`
                : currentTheme.id === "pacman"
                  ? currentTheme.colors.background
                  : `linear-gradient(135deg, ${currentTheme.colors.background} 0%, #f7fafc 100%)`,
        zoom: '1.0',
        transform: 'scale(1.0)',
        transformOrigin: 'top left'
      }}
    >
      <div className="max-w-6xl mx-auto">
        {/* Header with back button */}
        <div className="flex justify-between items-center mb-8">
          <button
            onClick={() => navigate("/home")}
            className={`
              px-4 py-2 rounded-lg font-semibold transition-all duration-300
              hover:scale-105 active:scale-95 ${currentTheme.fontFamily}
            `}
            style={{
              backgroundColor: currentTheme.colors.paddle,
              color:
                currentTheme.id === "pacman" || currentTheme.id === "space"
                  ? "#000000"
                  : "#ffffff",
            }}
          >
            {t('navigation.returnHome', 'Back to Home')}
          </button>
          <h1
            className={`
              text-3xl sm:text-4xl lg:text-5xl font-bold transition-all duration-300
              ${currentTheme.fontFamily}
            `}
            style={{
              color: currentTheme.colors.text,
            }}
          >
            🎮 {t('game.title', 'PONG')} {currentTheme.centerSymbol}
          </h1>
          <div className="w-24"></div>
        </div>

        {/* Player Display for Local Game */}
        <div className="mb-6">
          <div className="flex justify-between items-center max-w-4xl mx-auto">
            <div className="text-center">
              <div 
                className="text-lg font-bold mb-2"
                style={{ color: currentTheme.colors.accent }}
              >
                {t('game.player1', 'Player 1')}
              </div>
              <div 
                className="text-sm opacity-80"
                style={{ color: currentTheme.colors.text }}
              >
                {t('game.controls.wasd', 'W/S Keys')}
              </div>
            </div>
            
            <div className="text-center">
              <div 
                className="text-2xl font-bold"
                style={{ color: currentTheme.colors.text }}
              >
                VS
              </div>
            </div>
            
            <div className="text-center">
              <div 
                className="text-lg font-bold mb-2"
                style={{ color: currentTheme.colors.accent }}
              >
                {t('game.player2', 'Player 2')}
              </div>
              <div 
                className="text-sm opacity-80"
                style={{ color: currentTheme.colors.text }}
              >
                {t('game.controls.arrows', 'Arrow Keys')}
              </div>
            </div>
          </div>
        </div>

        {/* Pong Table */}
        <div className="mb-8 flex justify-center">
          {gameState ? (
            <PongTable 
              gameState={gameState} 
              theme={currentTheme}
              enableInterpolation={true}
            />
          ) : (
            <div className="w-80 h-60 border-2 border-dashed border-gray-400 flex items-center justify-center"
                 style={{ borderColor: currentTheme.colors.accent }}>
              <p style={{ color: currentTheme.colors.text }}>Waiting for game state...</p>
            </div>
          )}
        </div>

        {/* Game Controls */}
        {!gameStarted && (!gameState || !gameState.gameOver) && (
          <div className="text-center">
            <button
              onClick={handleStartGame}
              disabled={connectionStatus !== 'connected' || !gameState}
              className={`
                px-8 py-4 rounded-lg font-semibold text-lg transition-all duration-300
                hover:scale-105 active:scale-95 ${currentTheme.fontFamily}
                ${currentTheme.glowEffect ? "hover:animate-glow" : ""}
                ${connectionStatus !== 'connected' || !gameState ? 'opacity-50 cursor-not-allowed' : ''}
              `}
              style={{
                backgroundColor: currentTheme.colors.paddle,
                color:
                  currentTheme.id === "pacman" || currentTheme.id === "space"
                    ? "#000000"
                    : "#ffffff",
                boxShadow: currentTheme.glowEffect
                  ? `0 0 20px ${currentTheme.colors.paddle}40`
                  : "0 4px 6px rgba(0, 0, 0, 0.1)",
              }}
            >
              {connectionStatus === 'connected' ? 
                (gameState ? t('game.startGame', 'Start Game') : t('game.preparing', 'Preparing...')) : 
                t('game.connecting', 'Connecting...')
              }
            </button>
          </div>
        )}

        {/* Game Over Popup */}
        {gameState && gameState.gameOver && (
          <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
            <div 
              className="bg-opacity-95 backdrop-blur-sm rounded-xl p-8 max-w-md w-full mx-4 text-center border-2"
              style={{
                backgroundColor: currentTheme.colors.background,
                borderColor: currentTheme.colors.accent,
                boxShadow: `0 0 30px ${currentTheme.colors.accent}50`
              }}
            >
              <h2 className={`text-3xl font-bold mb-4 ${currentTheme.fontFamily}`}
                  style={{ color: currentTheme.colors.accent }}>
                🏆 {t('game.gameOver', 'Game Over')}!
              </h2>
              
              <div className="mb-6">
                <div 
                  className={`text-2xl font-bold mb-2 ${currentTheme.fontFamily}`}
                  style={{ color: currentTheme.colors.text }}
                >
                  {gameState.endReason === 'disconnected' || gameState.endReason === 'exited'
                    ? (gameState.score.p1 > gameState.score.p2 
                        ? `${t('game.player1', 'Player 1')} ${t('game.wins', 'Wins')}!` 
                        : `${t('game.player2', 'Player 2')} ${t('game.wins', 'Wins')}!`)
                    : (gameState.score.p1 > gameState.score.p2 
                        ? `${t('game.player1', 'Player 1')} ${t('game.wins', 'Wins')}!` 
                        : `${t('game.player2', 'Player 2')} ${t('game.wins', 'Wins')}!`)}
                </div>
                <div 
                  className={`text-lg ${currentTheme.fontFamily}`}
                  style={{ color: currentTheme.colors.text }}
                >
                  {t('game.finalScore', 'Final Score')}: {gameState.score.p1} - {gameState.score.p2}
                </div>
                {(gameState.endReason === 'disconnected' || gameState.endReason === 'exited') && (
                  <div 
                    className="text-sm mt-2 opacity-70"
                    style={{ color: currentTheme.colors.text }}
                  >
                    ({t('game.opponentLeft', 'Opponent left the game')})
                  </div>
                )}
              </div>
              
              <div className="space-y-3">
                <button
                  onClick={() => navigate('/play', { 
                    state: { 
                      theme: currentTheme,
                      settings: gameSettings 
                    } 
                  })}
                  className={`
                    w-full px-6 py-3 rounded-lg font-semibold text-lg transition-all duration-300
                    hover:scale-105 active:scale-95 ${currentTheme.fontFamily}
                  `}
                  style={{
                    backgroundColor: currentTheme.colors.paddle,
                    color:
                      currentTheme.id === "pacman" || currentTheme.id === "space"
                        ? "#000000"
                        : "#ffffff",
                  }}
                >
                  {t('game.playAgain', 'Play Again')}
                </button>
                <button
                  onClick={() => navigate("/home")}
                  className={`
                    w-full px-4 py-2 rounded border-2 transition-all duration-300
                    hover:scale-105 ${currentTheme.fontFamily}
                  `}
                  style={{
                    borderColor: currentTheme.colors.accent,
                    color: currentTheme.colors.text,
                    backgroundColor: "transparent",
                  }}
                >
                  {t('navigation.returnHome', 'Back to Home')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Game Status */}
        {gameStarted && gameState && !gameState.gameOver && (
          <div className="text-center mt-6">
            <p className={`text-lg ${currentTheme.fontFamily}`}
               style={{ color: currentTheme.colors.text }}>
              {t('game.gameInProgress', 'Game in Progress')} - {t('game.firstTo', 'First to')} {gameState.settings.scoreToWin} {t('game.wins', 'wins')}!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}