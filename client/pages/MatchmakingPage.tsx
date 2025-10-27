import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useStore } from '@/store/useStore.ts';
import { useSidebar } from '@/hooks/useSidebar';

export default function MatchmakingPage() {
  const { socket, isConnected } = useStore();
  const [status, setStatus] = useState<'idle'|'queued'|'matched'|'timeout'|'error'>('idle');
  const [message, setMessage] = useState<string>('');
  const [ballPosition, setBallPosition] = useState(0);
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { isVisible: sidebarVisible } = useSidebar();

  // Ball animation with consistent movement
  useEffect(() => {
    const animationInterval = setInterval(() => {
      setBallPosition(prev => (prev + 0.5) % 100); // Slightly slower for smoother movement
    }, 16); // ~60fps

    return () => clearInterval(animationInterval);
  }, []);

  // Calculate ball position - improved curve with better boundaries
  const getBallPosition = () => {
    const progress = ballPosition / 100; // 0 to 1
    const direction = Math.floor(ballPosition / 50) % 2; // 0 or 1 for alternating
    const normalizedProgress = (ballPosition % 50) / 50; // 0 to 1 within each direction
    
    // Smoother easing function for better visual flow
    const easedProgress = normalizedProgress < 0.5 
      ? 2 * normalizedProgress * normalizedProgress 
      : 1 - 2 * (1 - normalizedProgress) * (1 - normalizedProgress);
    
    // Curved upward arc - consistent trajectory
    const verticalCurve = Math.sin(normalizedProgress * Math.PI) * 6; // Reduced arc height for smoother movement
    
    // Adjusted boundaries to prevent ball from going outside visible area
    const leftEdge = 25; // Left boundary
    const rightEdge = 75; // Right boundary
    
    let x, y;
    if (direction === 0) {
      // Moving left to right with upward arc
      x = leftEdge + (easedProgress * (rightEdge - leftEdge));
      y = 50 - verticalCurve; // Upward arc
    } else {
      // Moving right to left - same upward arc trajectory
      x = rightEdge - (easedProgress * (rightEdge - leftEdge));
      y = 50 - verticalCurve; // Same upward arc
    }
    
    // Ensure ball stays within bounds
    x = Math.max(10, Math.min(90, x));
    y = Math.max(20, Math.min(80, y));
    
    return { x, y };
  };

  useEffect(() => {
    if (!socket) return;

    const onStatus = ({ status }: { status: string }) => {
      if (status === 'queued') { 
        setStatus('queued'); 
        setMessage(t('matchmaking.searching')); 
      }
      if (status === 'left') { 
        setStatus('idle'); 
        setMessage(''); 
      }
    };
    
    const onTimeout = () => { 
      setStatus('timeout'); 
      setMessage(t('matchmaking.timeout')); 
    };
    
    const onError = (err: string) => { 
      setStatus('error'); 
      setMessage(err); 
    };
    
    const onMatched = ({ opponent, roomId }: { opponent: string; roomId: string }) => {
      setStatus('matched');
      setMessage(`${t('matchmaking.matched')} ${t('matchmaking.startingGame')}`);
    };

    socket.on('matchmaking_status', onStatus);
    socket.on('matchmaking_timeout', onTimeout);
    socket.on('matchmaking_error', onError);
    socket.on('matchmaking_matched', onMatched);

    return () => {
      socket.off('matchmaking_status', onStatus);
      socket.off('matchmaking_timeout', onTimeout);
      socket.off('matchmaking_error', onError);
      socket.off('matchmaking_matched', onMatched);
    };
  }, [socket, t]);

  useEffect(() => {
    if (!socket) return;
    if (isConnected) {
      socket.emit('matchmaking_join');
    }
    return () => {
      try { socket?.emit('matchmaking_leave'); } catch {}
    };
  }, [socket, isConnected]);

  const getStatusMessage = () => {
    switch (status) {
      case 'queued': return t('matchmaking.searching');
      case 'matched': return t('matchmaking.matched');
      case 'timeout': return ''; // Don't show message, will show custom UI
      case 'error': return ''; // Don't show message, will show custom UI  
      default: return t('matchmaking.preparing');
    }
  };

  const getLoadingText = () => {
    switch (status) {
      case 'timeout': return 'No Opponent Found';
      case 'error': return 'Already in Match';
      case 'matched': return t('matchmaking.matched');
      default: return t('matchmaking.loading');
    }
  };

  const isLocked = status === 'matched';

  return (
    <div className="h-[calc(100svh_-_64px)] bg-black text-white pt-14 overflow-hidden">
      <div className="flex flex-col items-center justify-center h-full px-8 py-4">
        
        {/* Top Section - Status-aware text */}
        <div className="mb-4">
          <h1 
            className="text-5xl font-bold text-[#FFD700] text-center"
            style={{ 
              fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Consolas, "Liberation Mono", Menlo, monospace',
              textShadow: '0 0 20px rgba(255, 215, 0, 0.5)'
            }}
          >
            {t('matchmaking.title')}
          </h1>
        </div>

        {/* Subheading - Status Message */}
        {getStatusMessage() && (
          <div className="mb-8">
            <p className="text-lg text-gray-300 text-center font-light tracking-wide">
              {getStatusMessage()}
            </p>
          </div>
        )}

        {/* Center Screen - Game Animation */}
        <div className="relative w-full max-w-4xl h-64 mb-8">
          {/* Game Container - 900x600 equivalent */}
          <div className="relative w-full h-full flex items-center justify-center">
            
            {/* Left Paddle Group (rotated -18°) */}
            <div 
              className="absolute left-20"
              style={{ transform: 'rotate(-18deg)' }}
            >
              {/* Paddle Head (vertical oval, no fill, thick stroke) */}
              <div 
                className="relative"
                style={{
                  width: '76px',   // 2 * rx = 2 * 38
                  height: '110px', // 2 * ry = 2 * 55  
                  border: '12px solid #FFD700',
                  borderRadius: '50%',
                  backgroundColor: 'transparent'
                }}
              >
                {/* Paddle Handle (rounded rectangle extending from bottom of oval) */}
                <div 
                  className="absolute"
                  style={{ 
                    width: '12px',
                    height: '72px',
                    backgroundColor: '#FFD700',
                    borderRadius: '6px',
                    left: '50%',
                    top: '100%',
                    transform: 'translateX(-50%)'
                  }}
                />
              </div>
            </div>
            
            {/* Ball - horizontal curvy movement with improved visibility */}
            <div 
              className="absolute w-6 h-6 rounded-full z-20"
              style={{
                left: `${getBallPosition().x}%`,
                top: `${getBallPosition().y}%`,
                transform: 'translate(-50%, -50%)',
                backgroundColor: '#FFD700',
                boxShadow: '0 0 10px rgba(255, 215, 0, 0.6), inset 0 0 10px rgba(255, 255, 255, 0.3)',
                border: '1px solid #FFA500'
              }}
            />
            
            {/* Right Paddle Group (rotated +18°) */}
            <div 
              className="absolute right-20"
              style={{ transform: 'rotate(18deg)' }}
            >
              {/* Paddle Head (vertical oval, no fill, thick stroke) */}
              <div 
                className="relative"
                style={{
                  width: '76px',   // 2 * rx = 2 * 38
                  height: '110px', // 2 * ry = 2 * 55
                  border: '12px solid #FFD700',
                  borderRadius: '50%',
                  backgroundColor: 'transparent'
                }}
              >
                {/* Paddle Handle (rounded rectangle extending from bottom of oval) */}
                <div 
                  className="absolute"
                  style={{ 
                    width: '12px',
                    height: '72px',
                    backgroundColor: '#FFD700',
                    borderRadius: '6px',
                    left: '50%',
                    top: '100%',
                    transform: 'translateX(-50%)'
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Status-specific Content */}
        {status === 'matched' && (
          <div className="mb-4">
            <div className="text-[#FFD700] text-xl animate-pulse text-center">
              🎮 {t('matchmaking.startingGame')}
            </div>
          </div>
        )}

        {/* No Opponent Found - Custom UI */}
        {status === 'timeout' && (
          <div className="mb-4 flex flex-col items-center gap-4">
            <div className="text-white text-center mb-2">
              <div className="text-base">{t('matchmaking.tryAgain')}</div>
            </div>
            <div className="flex gap-4">
              <button
                onClick={() => {
                  setStatus('idle');
                  if (socket) socket.emit('matchmaking_join');
                }}
                className="px-6 py-2 bg-[#FFD700] text-black font-semibold rounded-lg hover:bg-[#FFA500] transition-colors duration-200"
              >
                {t('matchmaking.searchAgain')}
              </button>
              <button
                onClick={() => navigate('/home')}
                className="px-6 py-2 border-2 border-[#FFD700] text-[#FFD700] font-semibold rounded-lg hover:bg-[#FFD700] hover:text-black transition-all duration-200"
              >
                {t('matchmaking.backToHome')}
              </button>
            </div>
          </div>
        )}

        {/* Already in Match - Custom UI */}
        {status === 'error' && (
          <div className="mb-4 flex flex-col items-center gap-4">
            <div className="text-white text-center mb-2">
              <div className="text-base">{t('matchmaking.alreadyInMatch')}</div>
            </div>
            <div className="flex gap-4">
              <button
                onClick={() => navigate('/home')}
                className="px-6 py-2 bg-[#FFD700] text-black font-semibold rounded-lg hover:bg-[#FFA500] transition-colors duration-200"
              >
                {t('matchmaking.backToHome')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
