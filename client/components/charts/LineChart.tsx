import { useAuth } from '@/hooks/useAuth';
import api from '@/utils/Axios';
import { useEffect, useState } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useTranslation } from 'react-i18next';

// const data = [
//   {
//     // uv: 4000,
//     pv: 2400,
    
//   },
//   {
//     // uv: 3000,
//     pv: 1398,
    
//   },
//   {
//     // uv: 2000,
//     pv: 9800,
    
//   },
//   {
//     // uv: 2780,
//     pv: 3908,
    
//   },
//   {
//     // uv: 1890,
//     pv: 4800,
    
//   },
//   {
//     // uv: 2390,
//     pv: 3800,
    
//   },
//   {
//     // uv: 3490,
//     pv: 4300,
    
//   },
// ];

export default function LineCart({userId}: {userId: number}) {
  const { state } = useAuth();
  const { t } = useTranslation();
  // const userId = state?.user?.user?.id;
  // const [rallies, setRallies] = useState<number[]>([])
  const [totalXP, setTotalXP] = useState(0);
  const [data, setChartData] = useState([]);
  const [diff, setDiff] = useState(0);

  function percentChange(data:any) {
    const today = new Date()
    const yesterday = new Date()

    yesterday.setDate(today.getDate() - 1)

    const todayRallies = data[today.toISOString().split("T")[0]]?.rallies
    const yesterdayRallies = data[yesterday.toISOString().split("T")[0]]?.rallies

    if (yesterdayRallies === 0) {
      if (yesterdayRallies === 0) return 0;
      return 100;                      // or Infinity if you prefer
    }
    return ((todayRallies - yesterdayRallies) / Math.abs(yesterdayRallies)) * 100;
  }

  
  useEffect(() => {
    if (!userId || !state.user?.accessToken) return;

    api.get(`/system/stats/player/daily7?userId=${userId}`, {
      headers: {
        'Authorization': `Bearer ${state.user.accessToken}`
      }
    })
    .then(res => {
      const today = new Date();
      const tempData = [];

      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(today.getDate() - i);
        const key = date.toISOString().split("T")[0];
        tempData.push({
          date: key,
          pv: res.data[key]?.rallies + 1 || 0,
        });
      }

      setChartData(tempData);
      
      // Calculate percentage change
      setDiff(percentChange(res.data))

      // Calculate total XP with streaks
      const XP_PER_RALLY = 10;
      let streak = 0;
      data.forEach(d => {
        if (d.rallies > 0) {
          streak++;
          setTotalXP((prev) => prev +  d.rallies * XP_PER_RALLY + streak * 5) // 5 bonus per streak day
        } else {
          streak = 0;
        }
      });
      
    })
    .catch(err => {
      console.error('Error fetching daily stats:', err);
      setChartData([]);
    });
  }, [userId, state.user?.accessToken]);

  return (
	<div className='rounded-[1rem] outline-none p-8 w-full h-full'>
		<p className='float-left'>X</p>
		<p className='float-right'>{totalXP} XP</p>

		<ResponsiveContainer className="w-full !h-4/5  mt-4">
			<LineChart  data={data}>
				<defs>
				<linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
					<stop offset="0%" stopColor="#FFEA00" />
					<stop offset="70%" stopColor="#914D19" />
				</linearGradient>
				</defs>
				<Tooltip   labelClassName='tool-tip'/>
				<Line dot={false} stroke="url(#lineGradient)" className='tool-tip-line' type="monotone" dataKey="pv" activeDot={{ r: 8 }} />
			</LineChart>
		</ResponsiveContainer>
		<p className='float-left'>{t('profile.rallies')}</p>
		<div className='float-right'>
			<p className='px-2 py-0.5 bg-black rounded-full border border-yellow-400 text-[0.7rem]'>{diff}%</p>
		</div>
	</div>
  );
}
