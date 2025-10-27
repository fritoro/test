import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '@/store/useStore.ts';
import { useAuth } from '@/hooks/useAuth';
import { useTranslation } from 'react-i18next';
import { useUsers } from '@/store/useUsers';





interface Tournament {
  id: number;
  name: string;
  created_by: number | 'other';
  starts_at?: string;
  status: string;
  result_winner?: number;
  result_runners_up?: string;
  result_completed_at?: string;
  player_count?: number;
  user_participated?: boolean;
  error?: string;
}

export default function TournamentPage() {
  const { user } = useStore();
  const { state } = useAuth();
  const userC = state.user?.user;
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { data: users } = useUsers();
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 9;

  // Helper function to get user avatar by ID
  const getUserAvatar = (username?: string): string => {
    if (!username || !users){
      return `${import.meta.env.VITE_SERVER_URL}/uploads/avatars/default.png`;
    }
    const foundUser = users.find(u => u.username === username);
    if (!foundUser) {
      return `${import.meta.env.VITE_SERVER_URL}/uploads/avatars/default.png`;
    }
    return `${import.meta.env.VITE_SERVER_URL}${foundUser?.avatarurl}`;
  };

  useEffect(() => {
    if (!state.user?.accessToken) {
      setError('Please log in to view tournaments');
      setLoading(false);
      return;
    }

    fetch('/api/system/stats/tournaments', {
      headers: {
        'Authorization': `Bearer ${state.user.accessToken}`
      }
    })
      .then(res => {
        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }
        return res.json();
      })
      .then((data: Tournament[]) => {
        console.log('Tournament API Response:', data);
        // Filter only completed tournaments where user participated
        const completedTournaments = data.filter(
          t => t.status === 'completed'
        );
        console.log('Filtered completed tournaments:', completedTournaments);
        // Sort by completion date, newest first
        completedTournaments.sort((a, b) => {
          const dateA = new Date(a.result_completed_at || a.starts_at || 0).getTime();
          const dateB = new Date(b.result_completed_at || b.starts_at || 0).getTime();
          return dateB - dateA; // Descending order (newest first)
        });
        setTournaments(completedTournaments);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching tournaments:', err);
        setError('Failed to load tournaments');
        setLoading(false);
      });
  }, [state.user?.accessToken]);

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    
    const date = new Date(dateString);
    
    // Check if date is valid
    if (isNaN(date.getTime())) {
      return 'N/A';
    }
    
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const parseRunnersUp = (runnersUpString?: string): string[] => {
    if (!runnersUpString) return [];
    
    try {
      const parsed = JSON.parse(runnersUpString);
      if (Array.isArray(parsed)) {
        return parsed;
      }
      return [String(parsed)];
    } catch {
      // If it's not JSON, treat it as a comma-separated string
      return runnersUpString.split(',').map(s => s.trim()).filter(s => s);
    }
  };

  const getStatusBadge = (status: string) => {
    const baseClasses = "px-3 py-1 rounded-full text-xs font-semibold";
    switch (status) {
      case 'completed':
        return <span className={`${baseClasses} bg-green-500 text-white`}>Completed</span>;
      case 'ongoing':
        return <span className={`${baseClasses} bg-blue-500 text-white`}>Ongoing</span>;
      case 'pending':
        return <span className={`${baseClasses} bg-yellow-500 text-black`}>Pending</span>;
      default:
        return <span className={`${baseClasses} bg-gray-500 text-white`}>{status}</span>;
    }
  };

  // Pagination logic
  const totalPages = Math.ceil(tournaments.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentTournaments = tournaments.slice(startIndex, endIndex);

  const goToPage = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black p-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-20">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-400"></div>
            <p className="mt-4 text-yellow-400 font-semibold">{t('tournamentResults.loading')}</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black p-6">
        <div className="max-w-7xl mx-auto">
          <div className="bg-red-500/10 border border-red-500 rounded-lg p-6 text-center">
            <p className="text-red-400 font-semibold">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 bg-clip-text text-transparent mb-2">
              {t('tournamentResults.title')}
            </h1>
            <p className="text-gray-400 text-sm">
              All completed tournaments ({tournaments.length} total)
            </p>
          </div>
          <button
            onClick={() => navigate('/events')}
            className="px-4 py-2 bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-400 hover:to-yellow-500 text-black rounded-lg font-semibold transition-all duration-200 shadow-lg hover:shadow-yellow-500/50"
          >
            Back to Events
          </button>
        </div>

        {/* Stats Section - Moved to Top */}
        {tournaments.length > 0 && (
          <div className="mb-8 grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="rounded-lg p-5 text-center" style={{ backgroundColor: '#131313', border: '1px solid #333333' }}>
              <p className="text-3xl font-bold mb-1" style={{ color: '#FFC107' }}>{tournaments.length}</p>
              <p className="text-xs" style={{ color: '#A0A0A0' }}>{t('tournamentResults.totalTournaments')}</p>
            </div>
            <div className="rounded-lg p-5 text-center" style={{ backgroundColor: '#131313', border: '1px solid #333333' }}>
              <p className="text-3xl font-bold mb-1" style={{ color: '#FFC107' }}>
                {tournaments.filter(t => t.created_by !== 'other').length}
              </p>
              <p className="text-xs" style={{ color: '#A0A0A0' }}>{t('tournamentResults.createdByYou')}</p>
            </div>
            <div className="rounded-lg p-5 text-center" style={{ backgroundColor: '#131313', border: '1px solid #333333' }}>
              <p className="text-3xl font-bold mb-1" style={{ color: '#FFC107' }}>
                {tournaments.filter(t => {
                  const username = state.user?.user?.username || user?.username;
                  const userId = String(user?.id);
                  const isWinner = String(t.result_winner) === userId || String(t.result_winner) === username;
                  
                  let isRunnerUp = false;
                  if (t.result_runners_up) {
                    try {
                      const runnersUp = JSON.parse(t.result_runners_up);
                      isRunnerUp = Array.isArray(runnersUp) && runnersUp.includes(username);
                    } catch {
                      // If parsing fails, check if it's a simple string match
                      isRunnerUp = t.result_runners_up.includes(username);
                    }
                  }
                  
                  return isWinner || isRunnerUp;
                }).length}
              </p>
              <p className="text-xs" style={{ color: '#A0A0A0' }}>{t('tournamentResults.finalsReached')}</p>
            </div>
            <div className="rounded-lg p-5 text-center" style={{ backgroundColor: '#131313', border: '1px solid #333333' }}>
              <p className="text-3xl font-bold mb-1" style={{ color: '#FFC107' }}>
                {tournaments.filter(t => {
                  const username = state.user?.user?.username || user?.username;
                  const userId = String(user?.id);
                  return String(t.result_winner) === userId || String(t.result_winner) === username;
                }).length}
              </p>
              <p className="text-xs" style={{ color: '#A0A0A0' }}>{t('tournamentResults.wins')}</p>
            </div>
          </div>
        )}

        {/* Empty State */}
        {tournaments.length === 0 ? (
          <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm border border-gray-700 rounded-xl p-12 text-center">
            <div className="text-6xl mb-4">🏆</div>
            <h3 className="text-xl font-semibold text-gray-300 mb-2">{t('tournamentResults.noCompleted')}</h3>
            <p className="text-gray-500 mb-6">{t('tournamentResults.noCompletedDesc')}</p>
            <button
              onClick={() => navigate('/events')}
              className="px-6 py-3 bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-400 hover:to-yellow-500 text-gray-900 rounded-lg font-bold transition-all duration-200 shadow-lg hover:shadow-yellow-500/50"
            >
              Browse Tournaments
            </button>
          </div>
        ) : (
          <>
            {/* Tournament Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {currentTournaments.map((tournament) => {
                const runnersUp = parseRunnersUp(tournament.result_runners_up);
                
                return (
                  <div
                    key={tournament.id}
                    style={{ backgroundColor: '#131313', border: '1px solid #2A2A2A' }}
                    className="rounded-xl transition-all duration-300 hover:border-yellow-500/30"
                  >
                    {/* Tournament Card Inner Container */}
                    <div className="p-7">
                      {/* Tournament Header */}
                      <div className="tournament-header mb-6">
                        <div className="flex items-start justify-between mb-1">
                          <h2 className="text-[22px] font-semibold text-white leading-tight flex-1" style={{ fontFamily: "'Inter', sans-serif" }}>
                            {tournament.name || 'Community Cup'}
                          </h2>
                          {tournament.created_by !== 'other' && (
                            <span className="status-pill px-3 py-1 rounded-lg text-xs font-semibold ml-3" style={{ backgroundColor: '#FFC107', color: '#000000' }}>
                              {t('tournamentResults.yourTournament')}
                            </span>
                          )}
                        </div>
                        
                        {/* Status Pill - Completed */}
                        <div className="mt-3">
                          <span className="status-pill inline-block px-3 py-1 rounded-lg text-xs font-semibold" style={{ backgroundColor: '#2A2A2A', color: '#A0A0A0' }}>
                            Completed
                          </span>
                        </div>
                        
                        {/* Divider */}
                        <hr className="mt-6" style={{ borderTop: '1px solid #333333' }} />
                      </div>

                      {/* Tournament Results */}
                      <div className="tournament-results space-y-5">
                        {/* Winner Section */}
                        {tournament.result_winner && (
                          <div className="winner">
                            <div className="flex items-center space-x-3">
                              {/* Profile Image Circle */}
                              <div className="flex-shrink-0 w-12 h-12 rounded-full overflow-hidden" style={{ border: '2px solid #FFC107' }}>
                                <img 
                                  src={getUserAvatar(String(tournament.result_winner))}
                                  alt={`Player ${tournament.result_winner}`}
                                  className="w-full h-full object-cover"
                                  // onError={(e) => {
                                  //   // Fallback to default avatar if image doesn't exist
                                  //   const target = e.target as HTMLImageElement;
                                  //   target.src = '/uploads/avatars/default.png';
                                  // }}
                                />
                              </div>
                              <div className="flex-1">
                                <p className="text-lg font-bold text-white" style={{ fontFamily: "'Inter', sans-serif" }}>
                                  Player #{tournament.result_winner}
                                  {tournament.result_winner === Number(user?.id) && (
                                    <span className="ml-2 text-sm font-medium" style={{ color: '#FFC107' }}>({t('tournamentResults.you')})</span>
                                  )}
                                </p>
                                <p className="text-xs mt-0.5" style={{ color: '#A0A0A0' }}>
                                  {t('tournamentResults.winner')}
                                </p>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Finalists Section */}
                        {runnersUp.length > 0 && (
                          <div className="finalists">
                            <div className="flex items-start space-x-3">
                              {/* Medal Icon */}
                              <span className="text-xl mt-0.5" style={{ color: '#C0C0C0' }}>🥈</span>
                              <div className="flex-1">
                                <p className="text-xs mb-2.5" style={{ color: '#A0A0A0' }}>
                                  {t('tournamentResults.runnersUp')}
                                </p>
                                <div className="flex flex-wrap gap-2">
                                  {runnersUp.map((runnerUp, index) => (
                                    <span 
                                      key={index}
                                      className="finalist-tag inline-block px-3.5 py-1.5 rounded-[20px] text-sm font-medium"
                                      style={{ backgroundColor: '#2A2A2A', color: '#E0E0E0' }}
                                    >
                                      {runnerUp}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Tournament Footer - Metadata */}
                      <div className="tournament-footer mt-6 pt-5" style={{ borderTop: '1px solid #333333' }}>
                        <div className="flex justify-between items-center gap-3">
                          {/* Players Count */}
                          {tournament.player_count && (
                            <div className="flex items-center space-x-1.5 flex-1">
                              <span className="text-sm" style={{ color: '#A0A0A0' }}>👥</span>
                              <div>
                                <p className="text-xs leading-tight" style={{ color: '#FFFFFF' }}>
                                  {tournament.player_count} players
                                </p>
                              </div>
                            </div>
                          )}

                          {/* Completion Date */}
                          {(tournament.result_completed_at || tournament.starts_at) && (
                            <div className="flex items-center space-x-1.5 flex-1 justify-end">
                              <div className="text-right">
                                <p className="text-xs leading-tight whitespace-nowrap" style={{ color: '#A0A0A0' }}>
                                  {formatDate(tournament.result_completed_at || tournament.starts_at)}
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Error State */}
                      {tournament.error && (
                        <div className="mt-4 p-3 rounded-lg text-xs" style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#ef4444' }}>
                          {tournament.error}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-2">
                <button
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-4 py-2 rounded-lg font-semibold transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
                  style={{
                    backgroundColor: currentPage === 1 ? '#2A2A2A' : '#FFC107',
                    color: currentPage === 1 ? '#A0A0A0' : '#000000'
                  }}
                >
                  Previous
                </button>
                
                <div className="flex items-center gap-2">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => goToPage(page)}
                      className="w-10 h-10 rounded-lg font-semibold transition-all duration-200"
                      style={{
                        backgroundColor: currentPage === page ? '#FFC107' : '#2A2A2A',
                        color: currentPage === page ? '#000000' : '#FFFFFF'
                      }}
                    >
                      {page}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 rounded-lg font-semibold transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
                  style={{
                    backgroundColor: currentPage === totalPages ? '#2A2A2A' : '#FFC107',
                    color: currentPage === totalPages ? '#A0A0A0' : '#000000'
                  }}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
