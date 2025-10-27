import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PongTable } from '@/components/PongTable';
import { useRemoteGame } from '@/hooks/useRemoteGame';
import { useUsers } from '@/store/useUsers.ts';

export default function RemoteGamePage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { theme: currentTheme, roomId, playerId, matchType, p1Name, p2Name, p1Id, p2Id, gameState, gameStarted, connectionStatus, error, exitGame } = useRemoteGame(navigate);
  const { data: users } = useUsers();
  const userMap = (users||[]).reduce<Record<string,{username:string;alias?:string|null}>>((acc,u)=>{acc[String(u.id)]={username:u.username, alias:(u as any).alias}; return acc;},{});
  const isTournament = matchType && matchType !== 'remote' && matchType !== 'matchmaking';
  const displayName = (uid?: string, fallback?: string) => {
    if (!uid) return fallback || 'Player';
    const r = userMap[uid];
    const username = r?.username || fallback || uid;
    const alias = r?.alias;
    if (isTournament) {
      if (alias) return `${alias} (#${username})`;
      return `#${username}`;
    }
    return fallback || username;
  };
  // Determine if this tab owns the game (stored when remote_room_joined originally fired)
  const isOwnerTab = (() => { try { const info = sessionStorage.getItem('remoteGameInfo'); if (!info) return false; const parsed = JSON.parse(info); return parsed?.playerId === 'p1'; } catch { return false; } })();
  const showRejoin = !!roomId && connectionStatus !== 'connected' && connectionStatus !== 'connecting' && !error && isOwnerTab;

  if (error) {
    const isDuplicateTab = error.includes('Another tab is already connected') || error.includes('Multiple tabs detected');
    return (
      <div 
        className="min-h-screen flex flex-col items-center justify-center p-4 overflow-y-auto scrollbar-golden w-full"
        style={{ 
          backgroundColor: currentTheme.colors.background,
          zoom: '1.0',
          transform: 'scale(1.0)',
          transformOrigin: 'top left'
        }}
      >
        <div className="text-center max-w-md">
          <h1 
            className={`text-4xl font-bold mb-4 ${currentTheme.fontFamily}`}
            style={{ color: currentTheme.colors.accent }}
          >
            {isDuplicateTab ? t('errors.roomInUse', 'Room Already in Use') : t('game.connectionError')}
          </h1>
          <p 
            className={`text-xl mb-8 max-w-md text-center ${currentTheme.fontFamily}`}
            style={{ color: currentTheme.colors.text }}
          >
            {isDuplicateTab 
              ? t('errors.duplicateTab', 'This game room is already being accessed from another tab or browser. Only one connection is allowed per player.')
              : t('game.failedToConnect')
            }
          </p>
          <button
            onClick={() => navigate("/chat")}
            className={`
              px-6 py-3 rounded-lg font-semibold transition-all duration-300
              hover:scale-105 active:scale-95 ${currentTheme.fontFamily}
            `}
            style={{
              backgroundColor: currentTheme.colors.paddle,
              color: currentTheme.id === "pacman" || currentTheme.id === "space" ? "#000000" : "#ffffff",
            }}
          >
            {t('navigation.returnHome', 'Return to Chat')}
          </button>
        </div>
      </div>
    );
  }

  if (connectionStatus === 'connecting') {
    return (
      <div 
        className="min-h-screen flex flex-col items-center justify-center p-4 overflow-y-auto scrollbar-golden w-full"
        style={{ 
          backgroundColor: currentTheme.colors.background,
          zoom: '1.0',
          transform: 'scale(1.0)',
          transformOrigin: 'top left'
        }}
      >
        <div className="text-center">
          <h1 
            className={`text-4xl font-bold mb-4 ${currentTheme.fontFamily}`}
            style={{ color: currentTheme.colors.accent }}
          >
            {t('game.connecting')}
          </h1>
          <p 
            className={`text-xl mb-8 ${currentTheme.fontFamily}`}
            style={{ color: currentTheme.colors.text }}
          >
            {t('game.settingUpMatch')}
          </p>
          <div 
            className="animate-spin rounded-full h-32 w-32 border-b-4 mx-auto"
            style={{ borderColor: currentTheme.colors.accent }}
          ></div>
        </div>
      </div>
    );
  }

  if (connectionStatus === 'disconnected') {
    return (
      <div 
        className="min-h-screen flex flex-col items-center justify-center p-4 overflow-y-auto scrollbar-golden w-full"
        style={{ 
          backgroundColor: currentTheme.colors.background,
          zoom: '1.0',
          transform: 'scale(1.0)',
          transformOrigin: 'top left'
        }}
      >
        <div className="text-center">
          <h1 
            className={`text-4xl font-bold mb-4 ${currentTheme.fontFamily}`}
            style={{ color: currentTheme.colors.accent }}
          >
            {t('game.connectionError')}
          </h1>
          <p 
            className={`text-xl mb-8 ${currentTheme.fontFamily}`}
            style={{ color: currentTheme.colors.text }}
          >
            {t('game.failedToConnect')}
          </p>
          <button
            onClick={() => navigate("/chat")}
            className={`
              px-6 py-3 rounded-lg font-semibold transition-all duration-300
              hover:scale-105 active:scale-95 ${currentTheme.fontFamily}
            `}
            style={{
              backgroundColor: currentTheme.colors.paddle,
              color: currentTheme.id === "pacman" || currentTheme.id === "space" ? "#000000" : "#ffffff",
            }}
          >
            {t('navigation.returnHome')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-4 overflow-y-auto scrollbar-golden w-full"
      style={{ 
        backgroundColor: currentTheme.colors.background,
        zoom: '1.0',
        transform: 'scale(1.0)',
        transformOrigin: 'top left'
      }}
    >
      <div className="w-full max-w-6xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="w-24"></div>
          <h1 
            className={`
              text-4xl md:text-5xl font-bold text-center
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

        {/* Player Display for Remote Game */}
        <div className="mb-6">
          <div className="flex justify-between items-center max-w-4xl mx-auto">
            <div className="text-center">
              <div 
                className="text-lg font-bold mb-2"
                style={{ color: currentTheme.colors.accent }}
              >
                {isTournament ? displayName(p1Id, p1Name) : (p1Name || t('game.player1'))}
              </div>
              <div 
                className="text-sm opacity-80"
                style={{ color: currentTheme.colors.text }}
              >
                {playerId === 'p1' && `${t('game.controls.you')}: ${t('game.controls.wsOrArrow')}`}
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
                {isTournament ? displayName(p2Id, p2Name) : (p2Name || t('game.player2'))}
              </div>
              <div 
                className="text-sm opacity-80"
                style={{ color: currentTheme.colors.text }}
              >
                {playerId === 'p2' && `${t('game.controls.you')}: ${t('game.controls.wsOrArrow')}`}
              </div>
            </div>
          </div>
        </div>

        {/* Game Container */}
        <div className="mb-8 flex justify-center">
          {gameState ? (
            <PongTable gameState={gameState} theme={currentTheme} enableInterpolation={true} />
          ) : (
            <div className="w-80 h-60 border-2 border-dashed flex items-center justify-center"
                 style={{ borderColor: currentTheme.colors.accent }}>
              <p style={{ color: currentTheme.colors.text }}>{t('common.loading')}...</p>
            </div>
          )}
        </div>

        {/* Status Display */}
        {!gameState?.gameOver && (
          <div className="text-center mb-6">
            <p
              className={`text-lg font-semibold ${currentTheme.fontFamily}`}
              style={{ color: currentTheme.colors.text }}
            >
              {gameStarted ? t('game.gameInProgress') : 
               (connectionStatus === 'connected' ? t('game.preparing') : t('game.connecting'))}
            </p>
          </div>
        )}

        {/* Exit Game Button */}
        <div className="text-center">
          <button
            onClick={exitGame}
            className={`
              px-6 py-3 rounded-lg font-semibold transition-all duration-300
              hover:scale-105 active:scale-95 ${currentTheme.fontFamily}
            `}
            style={{
              backgroundColor: 'transparent',
              color: currentTheme.colors.accent,
              border: `2px solid ${currentTheme.colors.accent}`
            }}
          >
            {t('navigation.goBack')}
          </button>
          {showRejoin && (
            <button
              onClick={() => navigate('/remote')}
              className={`
                ml-4 px-6 py-3 rounded-lg font-semibold transition-all duration-300
                hover:scale-105 active:scale-95 ${currentTheme.fontFamily}
              `}
              style={{
                backgroundColor: currentTheme.colors.paddle,
                color: currentTheme.id === "pacman" || currentTheme.id === "space" ? "#000000" : "#ffffff",
              }}
            >
              {t('game.retryConnection', 'Rejoin')}
            </button>
          )}
        </div>

        {/* Game Over Popup Modal */}
        {gameState?.gameOver && (
          <div 
            className="fixed inset-0 z-50 flex items-center justify-center"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.8)' }}
          >
            <div 
              className="relative p-8 rounded-lg border max-w-md w-full mx-4 text-center"
              style={{
                backgroundColor: currentTheme.colors.background,
                borderColor: currentTheme.colors.accent,
                color: currentTheme.colors.text,
                boxShadow: `0 0 30px ${currentTheme.colors.accent}50`
              }}
            >
              <h2 
                className={`text-3xl font-bold mb-4 ${currentTheme.fontFamily}`}
                style={{ color: currentTheme.colors.accent }}
              >
                🏆 {t('game.gameOver')}!
              </h2>
              
              <div className="mb-6">
                <div 
                  className={`text-2xl font-bold mb-2 ${currentTheme.fontFamily}`}
                  style={{ color: currentTheme.colors.text }}
                >
                  {gameState.endReason === 'disconnected' || gameState.endReason === 'exited'
                    ? (playerId === 'p1' 
                        ? (gameState.score.p1 >= gameState.settings.scoreToWin ? `${t('game.wins')}! (${t('game.opponentLeft')})` : `${t('game.opponentLeft')}, ${t('game.wins')}!`)
                        : (gameState.score.p2 >= gameState.settings.scoreToWin ? `${t('game.wins')}! (${t('game.opponentLeft')})` : `${t('game.opponentLeft')}, ${t('game.wins')}!`))
                    : (gameState.score.p1 > gameState.score.p2 
                        ? (playerId === 'p1' ? `${t('game.wins')}!` : `${isTournament ? displayName(p1Id, p1Name) : (p1Name || t('game.player1'))} ${t('game.wins')}!`)
                        : (playerId === 'p2' ? `${t('game.wins')}!` : `${isTournament ? displayName(p2Id, p2Name) : (p2Name || t('game.player2'))} ${t('game.wins')}!`))
                  }
                </div>
                <div 
                  className={`text-lg ${currentTheme.fontFamily}`}
                  style={{ color: currentTheme.colors.text }}
                >
                  {t('game.finalScore')}: {gameState.score.p1} - {gameState.score.p2}
                </div>
              </div>
              
              <button
                onClick={exitGame}
                className={`
                  w-full px-6 py-3 rounded-lg font-semibold text-lg transition-all duration-300
                  hover:scale-105 active:scale-95 ${currentTheme.fontFamily}
                `}
                style={{
                  backgroundColor: currentTheme.colors.paddle,
                  color: currentTheme.id === "pacman" || currentTheme.id === "space" ? "#000000" : "#ffffff",
                }}
              >
                {matchType && matchType !== 'remote' && matchType !== 'matchmaking' ? 
                  t('navigation.returnHome', 'Back to Tournament') : 
                  matchType === 'matchmaking' ?
                  t('navigation.returnHome', 'Return to Home') :
                  t('navigation.returnHome', 'Return to Chat')
                }
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
