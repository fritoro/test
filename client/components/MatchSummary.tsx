import StepLineChart from './charts/StepLineChart'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'

const MatchSummary = ({currentStats, setOpen, open}) => {
  const { t, i18n } = useTranslation();
  const modalRef = useRef(null);

  var match_stats_json  = currentStats ? JSON.parse(currentStats.per_match_stats_json) : null;
  var p1_color = match_stats_json.finalScore.p1 > match_stats_json.finalScore.p2 ? '#4c94e6' : '#c94040';
  var p2_color = match_stats_json.finalScore.p2 > match_stats_json.finalScore.p1 ? '#4c94e6' : '#c94040';

  
  const {pointsTimeline} = match_stats_json;


  const isoDate = currentStats.ended_at;
  const date = new Date(isoDate);

  // Use current language for date formatting
  const formatted = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: 'UTC' // or your local timezone
  }).format(date);

  // Translate status
  const getTranslatedStatus = (status: string) => {
    const statusLower = status.toLowerCase();
    if (statusLower === 'completed') return t('profile.statusCompleted');
    if (statusLower === 'exited') return t('profile.statusExited');
    if (statusLower === 'cancelled') return t('profile.statusCancelled');
    return status;
  };

  useEffect(() => {
    const handleClickOutside = (e : MouseEvent) => {
      if (modalRef.current && e.target === modalRef.current) {
        setOpen(false);
      }
    }

    document.addEventListener("click", handleClickOutside)

    return () => {
      document.removeEventListener("click", handleClickOutside)
    }
  },[open, p2_color])


  return (
	<div ref={modalRef} className={`matchSummary-panel absolute w-full h-full top-0 left-0 bg-[hsla(215,15%,40%,0.5)] backdrop-blur-sm z-[51]
					font-mono transition duration-300 ease-in-out ${open == true ? 'open' : 'close'}`}>
		
		<div className='h-[55rem] w-[50rem] absolute top-[40%] left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-lg
						border-[1px] border-[rgb(250_204_21_/_42%)] max-w-[651px] shadow-[0px_4px_16px_hsla(200,10%,4%,0.2)]
						border-[rgb(55_65_81)]  bg-[#161616bf] p-4
		'>
			
	  
    <div className='flex justify-between items-center'>
      <div>
        <h2 className="font-mono card-title  w-fit text-2xl mb-2">{t('profile.matchSummary')}</h2>
        <p className="font-mono card-status w-fit text-gray-400 text-[0.8rem]">{t('profile.matchStatus')}: {getTranslatedStatus(currentStats.status)}</p>
      </div>
      <p className="font-mono card-status w-fit text-gray-400 text-[0.8rem]">{formatted}</p>
    </div>

      <div className="final-score-section mt-12 flex flex-col items-center gap-4">
        <h3 className='font-mono'>{t('profile.finalScore')}</h3>
        <div className="score-display flex gap-[1rem] items-center">
          
		  <div className="player-score p1 flex gap-4 items-center">
		  <div className={`border !border-[${p1_color}] border-solid p-3 rounded-full`} style={{ borderColor: p1_color }}>
            <span className={`font-mono player-label border border-[${p1_color}] border-solid p-4 rounded-full w-16 h-16 flex items-center justify-center`} style={{ borderColor: p1_color }}>P1</span>
		  </div>
            {/* <span className="score-value">{finalScore.p1}</span> */}
            <span className="score-value font-mono text-[3rem]">{match_stats_json.finalScore.p1}</span>
          </div>

          <span className="score-separator">-</span>
          
		  <div className="player-score p2 flex gap-4 items-center">
            <span className="font-mono score-value text-[3rem]">{match_stats_json.finalScore.p2}</span>
            <div className={`border !border-[${p2_color}] border-solid p-3 rounded-full`} style={{ borderColor: p2_color }}>
				<span className={`font-mono player-label border !border-[${p2_color}] border-solid p-4 rounded-full w-16 h-16 flex items-center justify-center`} style={{ borderColor: p2_color }}>P2</span>
			</div>
            {/* <span className="score-value">{finalScore.p2}</span> */}
          </div>

        </div>
      </div>

      <div className="points-timeline-section mt-20">
        <h3 className='font-mono'>{t('profile.pointsTimeline')}</h3>
        <StepLineChart pointsTimeline={pointsTimeline}/>
      </div>

      <div className="additional-stats-section flex items-center justify-around mt-16">
        <p className='text-[#9ca3af] font-mono'><strong className='font-mono'>{t('profile.comebackFactor')}:</strong> {match_stats_json.comebackFactor}</p>
        <div className='h-[3rem] w-[1px] bg-[#374151]'></div>
        
        <div className='flex flex-col gap-2'>
          <p className='text-[#9ca3af] font-mono'><strong className='font-mono'>{t('profile.longestRally')}:</strong> {match_stats_json.longestRally}</p>
          <p className='text-[#9ca3af] font-mono'><strong className='font-mono'>{t('profile.matchDuration')}:</strong> {match_stats_json.matchDurationMs / 1000} s</p>
        </div>
      </div>


		</div>
	</div>
  )
}

export default MatchSummary