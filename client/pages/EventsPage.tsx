import React, { useEffect, useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useStore } from '@/store/useStore.ts';
import { Calendar, Users, Trophy, Clock } from 'lucide-react';
import toast from 'react-hot-toast';

interface TournamentSummary {
  id: string;
  name: string;
  status: 'waiting' | 'countdown' | 'running' | 'completed' | 'cancelled';
  players: string[];
  playerNames?: string[];
  startsAt?: number;
  createdBy?: string;
}

interface Event {
  id: string;
  title: string;
  description: string;
  date: string;
  participants: number;
  maxParticipants: number;
  type: 'tournament' | 'friendly' | 'ranked';
  status: 'upcoming' | 'ongoing' | 'completed';
}

const EventsPage = () => {
  const { t } = useTranslation();
  const { socket, user } = useStore();
  const userId = String(user?.id || '');

  const [available, setAvailable] = useState<TournamentSummary[]>([]);
  const [creating, setCreating] = useState(false);
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Form state
  const [name, setName] = useState('');
  const [minutes, setMinutes] = useState(5);

  // Filter tournaments based on search and remove expired ones
  const filteredTournaments = useMemo(() => {
    const now = Date.now();
    return available
      .filter(tournament => {
        // Remove tournaments that have expired (time is up and still in waiting status)
        if (tournament.status === 'waiting' && tournament.startsAt && tournament.startsAt <= now) {
          return false;
        }
        // Keep cancelled tournaments visible so players can leave them
        return tournament.name.toLowerCase().includes(searchTerm.toLowerCase());
      });
  }, [available, searchTerm]);

  // Real-time timer updates and cleanup of expired tournaments
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setAvailable(prev => {
        // Filter out tournaments that have expired (time is up and still in waiting status)
        // But keep cancelled tournaments so players can leave them
        const activeTorunaments = prev.filter(tournament => {
          if (tournament.status === 'waiting' && tournament.startsAt && tournament.startsAt <= now) {
            console.log(`[EventsPage] Removing expired tournament: ${tournament.name}`);
            return false;
          }
          return true;
        });
        
        // Only update state if something changed to avoid unnecessary re-renders
        if (activeTorunaments.length !== prev.length) {
          return activeTorunaments;
        }
        
        // Force re-render for countdown updates by creating new objects
        return prev.map(tournament => ({ ...tournament }));
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Socket event handlers
  useEffect(() => {
    if (!socket) return;

    const onList = (list: any[]) => {
      console.log('[EventsPage] Received tournament list:', list);
      setAvailable(list || []);
    };
    
      const onCreated = (tourney: any) => {
      console.log('[EventsPage] Tournament created:', tourney);
      setCreating(false);
      setName(''); // Clear form
      
      toast.success(t('events.created'), {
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
      
      // Refresh the tournament list
      socket.emit('tournament_list');
    };
    const onJoined = (tourney: any) => {
      setJoiningId(null);
      toast.success(t('events.joined'), {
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
      
      // Refresh the tournament list
      socket.emit('tournament_list');
    };

    const onLeft = (tourney: any) => {
      toast.success(t('events.left'), {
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
      
      // Refresh the tournament list
      socket.emit('tournament_list');
    };
    
    const onError = (msg: string) => {
      setCreating(false); 
      setJoiningId(null);
      toast.error(msg || t('events.error'), {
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
        duration: 4000,
      });
    };
    
    const onUpdate = (p: any) => { 
      console.log('[EventsPage] Tournament update:', p);
      setAvailable(prev => prev.map(a => a.id === p.id ? { ...a, ...p } : a)); 
      
      // If tournament was cancelled, give players 30 seconds to leave before auto-removing
      if (p.status === 'cancelled') {
        setTimeout(() => {
          setAvailable(current => {
            const cancelledTournament = current.find(t => t.id === p.id);
            if (cancelledTournament && cancelledTournament.status === 'cancelled') {
              console.log(`[EventsPage] Auto-removing cancelled tournament: ${cancelledTournament.name}`);
              return current.filter(t => t.id !== p.id);
            }
            return current;
          });
        }, 30000); // 30 seconds delay
      }
    };

    // Register all event listeners
    socket.on('tournament_list', onList);
    socket.on('tournament_created', onCreated);
    socket.on('tournament_joined', onJoined);
    socket.on('tournament_left', onLeft);
    socket.on('tournament_error', onError);
    socket.on('tournament_update', onUpdate);
    
    // Request initial tournament list
    socket.emit('tournament_list');

    return () => {
      socket.off('tournament_list', onList);
      socket.off('tournament_created', onCreated);
      socket.off('tournament_joined', onJoined);
      socket.off('tournament_left', onLeft);
      socket.off('tournament_error', onError);
      socket.off('tournament_update', onUpdate);
    };
  }, [socket, t]);

  // Actions
  const createTournament = () => {
    if (!socket || creating) return;
    
    // Check if player is already in a tournament
    const isInAnyTournament = available.some(tournament => 
      tournament.players.includes(userId) && tournament.status !== 'completed'
    );
    
    if (isInAnyTournament) {
      toast.error(t('events.alreadyInTournament'), {
        style: {
          background: '#1f2937',
          color: '#f9fafb',
          border: '1px solid #f59e0b',
          fontWeight: '600',
        },
        iconTheme: {
          primary: '#f59e0b',
          secondary: '#1f2937',
        },
        duration: 4000,
      });
      return;
    }
    
    const trimmed = name.trim();
    if (trimmed.length < 3) {
      toast.error(t('events.nameTooShort'), {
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
    
    console.log('[EventsPage] Creating tournament:', { name: trimmed, minutes });
    setCreating(true);
    socket.emit('tournament_create', { name: trimmed, startsInMinutes: minutes });
  };

  const joinTournament = (id: string) => {
    if (!socket || joiningId) return;
    
    // Check if player is already in any tournament
    const isInAnyTournament = available.some(tournament => 
      tournament.players.includes(userId) && tournament.status !== 'completed'
    );
    
    if (isInAnyTournament) {
      toast.error(t('events.alreadyInTournament'), {
        style: {
          background: '#1f2937',
          color: '#f9fafb',
          border: '1px solid #f59e0b',
          fontWeight: '600',
        },
        iconTheme: {
          primary: '#f59e0b',
          secondary: '#1f2937',
        },
        duration: 4000,
      });
      return;
    }
    
    setJoiningId(id);
    socket.emit('tournament_join', { id });
  };

  const leaveTournament = (id: string) => {
    if (!socket) return;
    
    console.log('[EventsPage] Leaving tournament:', id);
    socket.emit('tournament_leave', { id });
  };

  const formatCountdown = (tournament: TournamentSummary) => {
    if (!tournament.startsAt || tournament.status !== 'waiting') return '';
    const diff = Math.max(0, tournament.startsAt - Date.now());
    
    // If time is up, return empty string (tournament should be filtered out)
    if (diff <= 0) return '';
    
    const minutes = Math.floor(diff / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    
    if (minutes > 0) {
      return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${seconds}s`;
  };

  return (
    <div className="min-h-screen bg-black text-white pt-14 font-tournament relative overflow-hidden">
      {/* Background Mask */}
      <div 
        className="absolute pointer-events-none z-0"
        style={{
          backgroundImage: `url('/assets/mask.png')`,
          backgroundSize: '586px 927px',
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'center',
          width: '586px',
          height: '927px',
          top: '110px',
          left: '1200px',
          opacity: 1
        }}
      />
      
      {/* Dark overlay for content readability */}
      <div className="absolute inset-0 bg-black/40 z-10 pointer-events-none" />
      
      <div className="relative z-20 h-full flex flex-col px-6">
        {/* Header Section */}
        <div className="text-center py-8">
          <h1 className="text-2xl font-normal text-white mb-6 drop-shadow-lg leading-none tracking-normal text-justify max-w-4xl mx-auto" style={{ fontFamily: 'Zen Dots', fontSize: '24px', lineHeight: '100%', letterSpacing: '0%' }}>
            {t('events.headerDescription')}
          </h1>
        </div>

        {/* Two Half Sections */}
        <div className="flex-1 flex flex-col gap-4 overflow-hidden">
          {/* Create Tournament Section - Top Half */}
          <div className="flex-1 flex justify-center items-center">
            <div className="w-full max-w-2xl">
              <div className="bg-black/10 backdrop-blur-sm rounded-2xl p-6 md:p-8 border-2 border-[#FFD700]/30 shadow-lg relative">
                {/* Golden glow effect */}
                <div className="absolute inset-0 bg-gradient-to-br from-[#FFD700]/5 via-transparent to-[#FFD700]/3 rounded-2xl pointer-events-none" />
                
                <h2 className="mb-8 text-center drop-shadow-lg relative z-10" style={{ 
                  fontFamily: 'Zen Dots', 
                  fontWeight: 400, 
                  fontSize: '32px', 
                  lineHeight: '100%', 
                  letterSpacing: '0%' 
                }}>
                  <span className="text-white">{t('events.createText')}</span> <span className="text-[#FFD700]">{t('events.tournamentText')}</span>
                </h2>
                
                <div className="space-y-6 relative z-10">
                  <div className="flex gap-4 items-end">
                    <div className="flex-1">
                      <select 
                        value={minutes} 
                        onChange={(e) => setMinutes(Number(e.target.value))}
                        className="w-full bg-gray-600 border border-[#FFD700] rounded px-4 py-3 text-white text-base font-medium focus:outline-none focus:border-[#FFD700] focus:ring-0 transition-all duration-200"
                      >
                        <option value={1} className="bg-gray-600 text-white">{t('events.timeOptions.1minute')}</option>
                        <option value={3} className="bg-gray-600 text-white">{t('events.timeOptions.3minutes')}</option>
                        <option value={5} className="bg-gray-600 text-white">{t('events.timeOptions.5minutes')}</option>
                        <option value={10} className="bg-gray-600 text-white">{t('events.timeOptions.10minutes')}</option>
                        <option value={15} className="bg-gray-600 text-white">{t('events.timeOptions.15minutes')}</option>
                      </select>
                    </div>
                    
                    <div className="flex-1">
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={t('events.namePlaceholder')}
                        className="w-full bg-gray-600 border border-[#FFD700] rounded px-4 py-3 text-white text-base font-medium placeholder-gray-300 focus:outline-none focus:border-[#FFD700] focus:ring-0 transition-all duration-200"
                        maxLength={40}
                      />
                    </div>
                    
                    <button
                      onClick={createTournament}
                      disabled={creating || !name.trim() || available.some(tournament => tournament.players.includes(userId) && tournament.status !== 'completed')}
                      className="bg-[#FFD700] text-black font-bold py-3 px-8 rounded text-base hover:bg-[#FFD700]/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                    >
                      {creating ? t('events.creating') : t('events.create')}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Available Tournaments Section - Bottom Half */}
          <div className="flex-1 flex justify-center items-center">
            <div className="w-full max-w-6xl h-full">
              <div className="bg-black/10 backdrop-blur-sm rounded-xl p-6 border border-[#FFD700]/20 shadow-lg h-full flex flex-col">
                <div className="text-center mb-6">
                  <h2 className="text-2xl md:text-3xl font-semibold text-[#FFD700] mb-3">{t('events.availableTournaments')}</h2>
                  <p className="text-gray-300 text-lg">{t('events.joinTournament')}</p>
                </div>
                
                {/* Search Input */}
                <div className="mb-6 max-w-md mx-auto">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={t('events.searchPlaceholder')}
                    className="w-full bg-black/50 backdrop-blur-sm border border-[#FFD700]/40 rounded-lg px-4 py-3 text-[#FFD700] placeholder-[#FFD700]/50 focus:outline-none focus:border-[#FFD700] focus:ring-1 focus:ring-[#FFD700]/30 transition-all duration-200"
                  />
                </div>
                
                {/* Tournament List - Card Layout */}
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 flex-1 overflow-y-auto scrollbar-golden">
                  {filteredTournaments.map((tournament) => {
                    const isFull = tournament.players.length >= 4;
                    const countdown = formatCountdown(tournament);
                    const isJoining = joiningId === tournament.id;
                    const isPlayerInTournament = tournament.players.includes(userId);
                    
                    // Players can leave if:
                    // 1. Tournament is cancelled (always allow leaving)
                    // 2. Tournament is waiting and time hasn't expired yet
                    // 3. Tournament is completed (allow cleanup)
                    const canLeave = tournament.status === 'cancelled' || 
                                   tournament.status === 'completed' ||
                                   (tournament.status === 'waiting' && tournament.startsAt && tournament.startsAt > Date.now());
                    
                    return (
                      <div key={tournament.id} className="bg-gradient-to-br from-gray-900/90 to-black/90 backdrop-blur-sm rounded-xl p-6 border border-gray-700/50 hover:border-[#FFD700]/60 transition-all duration-300 hover:shadow-xl hover:shadow-[#FFD700]/10 transform hover:scale-[1.02]">
                        <div className="flex flex-col h-full">
                          <div className="flex justify-between items-start mb-6">
                            <h3 className="font-bold text-white text-xl leading-tight flex-1 mr-3 drop-shadow-md" style={{ fontFamily: 'Montserrat' }}>{tournament.name}</h3>
                            {countdown && (
                              <div className="bg-gradient-to-r from-[#FFD700] to-[#FFA500] text-black font-bold text-sm px-4 py-2 rounded-full shadow-lg border-2 border-[#FFD700]/30 whitespace-nowrap">
                                <span className="drop-shadow-sm">{countdown}</span>
                              </div>
                            )}
                          </div>
                          
                          <div className="flex justify-between items-end mt-auto">
                            <div className="flex flex-col space-y-2">
                              <div className="flex items-center space-x-2">
                                <span className="text-[#FFD700] text-base font-bold" style={{ fontFamily: 'Montserrat' }}>
                                  {tournament.players.length}/4
                                </span>
                                <span className="text-gray-300 text-sm">{t('events.players')}</span>
                              </div>
                              <span className="text-white/90 text-sm font-medium bg-gradient-to-r from-gray-800/80 to-gray-700/80 px-3 py-1 rounded-full border border-gray-600/50 shadow-inner capitalize">
                                {t(`events.statusLabels.${tournament.status}`, tournament.status)}
                              </span>
                            </div>
                            
                            <div className="flex flex-col gap-2">
                              {isPlayerInTournament ? (
                                <button
                                  onClick={() => leaveTournament(tournament.id)}
                                  disabled={!canLeave}
                                  className={`px-6 py-3 rounded-lg font-bold text-sm transition-all duration-200 border-2 shadow-lg ${
                                    !canLeave
                                      ? 'bg-gray-600/50 text-gray-400 cursor-not-allowed border-gray-600/50 shadow-none'
                                      : 'bg-gradient-to-r from-red-600 to-red-700 text-white hover:from-red-700 hover:to-red-800 hover:shadow-xl hover:shadow-red-600/20 border-red-500 transform hover:scale-105 active:scale-95'
                                  }`}
                                  style={{ fontFamily: 'Montserrat' }}
                                >
                                  {tournament.status === 'cancelled' 
                                    ? t('events.leave') 
                                    : tournament.status === 'completed' 
                                    ? t('events.leave')
                                    : !canLeave 
                                    ? t('events.locked') 
                                    : t('events.leave')
                                  }
                                </button>
                              ) : (
                                <button
                                  onClick={() => joinTournament(tournament.id)}
                                  disabled={isFull || isJoining || tournament.status !== 'waiting'}
                                  className={`px-6 py-3 rounded-lg font-bold text-sm transition-all duration-200 border-2 shadow-lg min-w-[120px] ${
                                    isFull || tournament.status !== 'waiting'
                                      ? 'bg-gray-600/50 text-gray-400 cursor-not-allowed border-gray-600/50 shadow-none'
                                      : isJoining
                                      ? 'bg-gradient-to-r from-[#FFD700]/80 to-[#FFA500]/80 text-black cursor-not-allowed border-[#FFD700]/60 shadow-lg'
                                      : 'bg-gradient-to-r from-[#FFD700] to-[#FFA500] text-black hover:from-[#FFD700]/90 hover:to-[#FFA500]/90 hover:shadow-xl hover:shadow-[#FFD700]/30 border-[#FFD700] transform hover:scale-105 active:scale-95'
                                  }`}
                                  style={{ fontFamily: 'Montserrat' }}
                                >
                                  {isJoining ? t('events.joining') : isFull ? t('events.full') : t('events.join')}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  
                  {filteredTournaments.length === 0 && (
                    <div className="col-span-full text-center text-[#FFD700]/70 py-12">
                      <div className="text-6xl mb-4 opacity-50">🏆</div>
                      <p className="text-xl">
                        {searchTerm ? t('events.noTournamentsFound') : t('events.noTournamentsAvailable')}
                      </p>
                      <p className="text-sm mt-2 text-[#FFD700]/50">
                        {!searchTerm && t('events.beFirstToCreate')}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EventsPage;
