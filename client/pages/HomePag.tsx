import LineCart from '@/components/charts/LineChart';
import React, { useEffect, useState } from 'react'
import { FaCalendarDays } from "react-icons/fa6";
// import {WeeklyWins} from '@/components/charts/WeeklyWins';
import WeeklyWins from '@/components/charts/WeeklyWins';
import TwoSlicePie  from '@/components/charts/Pie';
import PiePadding from '@/components/charts/PiePadding';
import HeatMap from '@/components/charts/HeatMap';
import api from '@/utils/Axios';
import { useAuth } from '@/hooks/useAuth';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

type UserRank = {
	user_id: number;
	rank: number;
};

interface UserStats {
	user_id: number;
	current_win_streak: number;
	longest_win_streak: number;
	longest_rally: number;
	total_matches: number;
	total_wins: number;
	total_points: number;
	total_rallies: number;
	total_rally_exchanges: number;
	total_duration_ms: number;
	daily_stats: string; // use JSON.parse() to get DailyStats
}

type Duration = {
	hours: number;
	minutes: number;
}

const HomePag = () => {
	const { state } = useAuth();
	const { t } = useTranslation();
	const navigate = useNavigate();
	const userId = state?.user?.user?.id;
	const userName = state?.user?.user?.username;

	const [rank, setRank] = useState<number | null>(null);
	const [duration, setDuration] = useState<Duration>({hours: 0, minutes: 0});

	const days = [
		t('home.days.sun'),
		t('home.days.mon'),
		t('home.days.tue'),
		t('home.days.wed'),
		t('home.days.thu'),
		t('home.days.fri'),
		t('home.days.sat')
	];
	const months = [
		t('home.months.january'),
		t('home.months.february'),
		t('home.months.march'),
		t('home.months.april'),
		t('home.months.may'),
		t('home.months.june'),
		t('home.months.july'),
		t('home.months.august'),
		t('home.months.september'),
		t('home.months.october'),
		t('home.months.november'),
		t('home.months.december')
	];
	const months_short = [
		t('home.monthsShort.jan'),
		t('home.monthsShort.feb'),
		t('home.monthsShort.mar'),
		t('home.monthsShort.apr'),
		t('home.monthsShort.may'),
		t('home.monthsShort.jun'),
		t('home.monthsShort.jul'),
		t('home.monthsShort.aug'),
		t('home.monthsShort.sep'),
		t('home.monthsShort.oct'),
		t('home.monthsShort.nov'),
		t('home.monthsShort.dec')
	];

	const today = new Date();

	// M-onth Day, Year
	const month = months_short[today.getMonth()]; // Get the month name
	const day = today.getDate(); // Get the day of the month
	const year = today.getFullYear(); // Get the year
	const formattedDate = `${month} ${day}, ${year}`;

	
	useEffect(() => {
		const fetchUserRank = async () => {
			try {
				const response = await api.get<UserRank[]>(`/system/stats/userRank?userId=${userId}`)
				setRank(response.data.filter((item: any) => item.user_id === userId)[0]?.rank);
			} catch (error) {
				console.error('Error fetching user rank:', error);
			}
		}
		fetchUserRank();

		const overllHours = async () => {
			try {
				const response = await api.get<UserStats>(`/system/stats/playerId/?userId=${userId}`)

				const totalMinutes = Math.floor(response.data.total_duration_ms / 60000);
				const hours = Math.floor(totalMinutes / 60);
				const minutes = totalMinutes % 60;
	
				setDuration({hours, minutes});
			} catch (error) {
				console.error('Error fetching overall hours:', error);
			}
		}

		overllHours();
	}, [])

	return (
		<div className="h-[90%] bg-black text-white flex flex-col">
		
		{/* Top Section */}
		<div className="flex items-center justify-between bg-[#161616] px-6 py-8 flex-1">
		{/* Left Content */}
		<div className="max-w-xl">
		<h1 className="text-3xl font-bold leading-snug ">
			<span className="block  bg-gradient-to-br from-yellow-400 to-black bg-clip-text text-transparent">{t('home.welcomeMessage')}</span>
			<span className="block">{t('home.welcomeMessage2')} {userName} ?</span>
		</h1>
		</div>			{/* Right Content */}
			<div className="flex items-center gap-8 space-y-4">
				{/* Date Info */}
				<div className="flex items-center gap-4">
					<p className="text-2xl font-extrabold p-4 rounded-full border border-yellow-400">{day}</p>
					<p className="text-gray-400">{days[today.getDay()]},<br></br>{months[today.getMonth()]}</p>
				</div>

				{/* Calendar Row */}
				<div className="flex items-center  text-gray-300 !m-0 gap-2">
					<FaCalendarDays className="text-xl" />
					<p>{formattedDate}</p>
				</div>
			</div>
		</div>






		{/* dashboard-charts */}
		<div className='container mt-10 h-[600px] grid grid-rows-6 grid-cols-3 gap-2 flex-[9]'>
			
		{/* Ranking */}
		<div className='bg-[#161616] rounded-[1rem] p-4 w-full h-full row-span-2 flex flex-col justify-center gap-4'>
			<div className='flex items-center justify-around'>
				<strong className='text-yellow-400 text-[1.5rem]'>#{rank}</strong>
				<h2 className='text-[1.2rem]'>{t('home.rankingAllTime')}</h2>
			</div>
			<p className='tracking-[1px] text-[#A7A7A7] text-[1rem]'>{t('home.rankingDescription')}</p>  
			<button 
				onClick={() => navigate('/localgame')}
				className='self-end w-48 h-12 text-center bg-gradient-to-br from-yellow-400 to-black float-right p-4 uppercase [clip-path:polygon(99.206%_67.21%,99.206%_67.21%,99.654%_71.057%,99.88%_75.019%,99.899%_78.974%,99.725%_82.802%,99.376%_86.38%,98.865%_89.587%,98.209%_92.301%,97.423%_94.402%,96.522%_95.767%,95.521%_96.274%,4.887%_99.597%,4.887%_99.597%,3.85%_99.133%,2.919%_97.752%,2.11%_95.588%,1.44%_92.774%,0.924%_89.446%,0.58%_85.738%,0.424%_81.783%,0.471%_77.716%,0.74%_73.671%,1.245%_69.783%,11.035%_11.174%,11.035%_11.174%,11.297%_9.758%,11.586%_8.465%,11.9%_7.302%,12.237%_6.274%,12.595%_5.387%,12.97%_4.646%,13.361%_4.057%,13.765%_3.625%,14.179%_3.355%,14.601%_3.254%,86.719%_0.61%,86.719%_0.61%,87.172%_0.692%,87.615%_0.967%,88.046%_1.427%,88.463%_2.067%,88.862%_2.879%,89.239%_3.857%,89.593%_4.992%,89.919%_6.279%,90.216%_7.711%,90.48%_9.28%,99.206%_67.21%)]'
			>
				{t('home.playButton')}
			</button>
		</div>			{/* Daily Sreak */}
			<div className='w-full col-span-2 row-span-2 m-auto h-full bg-[#161616] rounded-[1rem]'>
				<LineCart userId={userId}/>	
			</div>

		{/* Overall Houres Played */}
		<div className='flex flex-col gap-8 h-full bg-[#161616] rounded-[1rem] p-4 text-center row-span-1'>
			<h2 className=''>{t('home.overallHoursPlayed')}</h2>
			<p>{duration.hours} <span>{t('home.hours')}</span> {duration.minutes} <span className=''>{t('home.minutes')}</span></p>
		</div>
		{/* Weekly Wins */}
		<WeeklyWins />

		{/* Win Rate  */}
		<div className='row-span-2  bg-[#161616] rounded-[1rem] p-6'>
			<TwoSlicePie title={t('profile.winRate')}/>
		</div>

		{/* Streak */}
		<div className='bg-[#161616] rounded-[1rem] row-span-3 p-[1rem]'>
			<PiePadding title={t('profile.winStreak')} bottomTitle={true} userId={userId}/>
		</div>			{/* HeatMap */}
			<div className='bg-[#161616] rounded-[1rem] row-span-2'>
				<HeatMap />
			</div>
		</div>
		

		</div>
	)
}

export default HomePag