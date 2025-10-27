import { useAuth } from "@/hooks/useAuth";
import api from "@/utils/Axios";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	BarChart, Bar, XAxis, YAxis, ResponsiveContainer, LabelList
  } from "recharts";
import { Skeleton, Box } from '@mui/material';

  var data = [
	{ name: "W1", wins: 16 },
	{ name: "W2", wins: 18 },
	{ name: "W3", wins: 12 },
	{ name: "W4", wins: 20 },
  ];


  interface DailyStat {
	rallies: number;
	wins: number;
  }
  
  // Record means “an object with specific key and value types.”
  type DailyStats = Record<string, DailyStat>;


  // Daily wins
  type DailyWins = {
	date: string;
	wins: number;
  };


//   const wins = data.map(item => item.wins);
//   const maxWins = Math.max(...wins);
  
  export default function WeeklyWins() {
	const { state } = useAuth();
	const { t } = useTranslation();
	const userId:number = state?.user?.user?.id;
	const [maxWins, setMaxWins] = useState<number>()
	const [data, setChartData] = useState<DailyWins[]>([]);
  
	useEffect(() => {
	  if (!userId || !state.user?.accessToken) return;
  
	  api.get<DailyStats>(`/system/stats/player/daily7?userId=${userId}`)
	  .then(res => {
		
		console.log('Fetched daily stats:', res.data);
		const today:Date = new Date();
		const tempData = [];
  
		// Get last 4 days including today
		for (let i = 0; i < 4; i++) {
		  const date:Date = new Date();
		  date.setDate(today.getDate() - i);

		  const key:string = date.toISOString().split("T")[0]; // "YYYY-MM-DD"
	
		  tempData.push({
			name: key,
			wins: res.data[key]?.wins || 0, // add 1 to avoid zero height bars
		  });
		  
		  const wins = tempData.map(item => item.wins)
		  const maxWins = Math.max(...wins)
		  setMaxWins(maxWins)
		}
		
		setChartData(tempData);
		
		const hasZero:boolean = data.some(item => item.wins == 0);

		if (hasZero) {
		  // If all values are zero, set data to empty array to indicate no data
			setChartData([]);
		}
	  })
	  .catch(err => {
		console.error('Error fetching daily stats:', err);
		setChartData([]);
	  });
	}, [userId, state.user?.accessToken]);


	return (
	  <div className="m-auto flex flex-col justify-center h-full row-span-4 bg-[#161616] rounded-2xl p-6 text-white select-none w-full">
		<h2 className="text-lg font-bold mb-6">{t('profile.dailyWins')}</h2>
		
		{
			data.length === 0 ? (
				<Box display="flex" alignItems="flex-end" justifyContent={"center"}  gap={5} height={"30rem"} px={2}>
					{/* simulate bars */}
					<Skeleton variant="rectangular" width={15} height={250} sx={{ bgcolor: "grey.800" }}/>
					<Skeleton variant="rectangular" width={15} height={400} sx={{ bgcolor: "grey.800" }}/>
					<Skeleton variant="rectangular" width={15} height={180} sx={{ bgcolor: "grey.800" }}/>
					<Skeleton variant="rectangular" width={15} height={480} sx={{ bgcolor: "grey.800" }}/>
					<Skeleton variant="rectangular" width={15} height={130} sx={{ bgcolor: "grey.800" }}/>
			  	</Box>
			)
			: (
				<>
				<ResponsiveContainer width="80%" height="100%" className='select-none m-auto'>
				<BarChart data={data}
					margin={{ top: 40, right: 50, left: 50 }} // add top margin
					className='select-none'
					>
					<XAxis dataKey="name" stroke="transparent" />
					<YAxis hide />
					<Bar dataKey="wins" barSize={4} radius={[10, 10, 0, 0]} fill="#FFD700" className='select-none'>
					<LabelList
						dataKey="wins"
						position="bottom"
						content={({ x, y, value }:any) => (
						<g transform={`translate(${x - 16},${y - 30})`}>
							<rect
							width="40"
							height="24"
							rx="12"
							ry="12"
							fill={value === maxWins ? "#FFD700" : "#444"}
							/>
							<text
							x={20}
							y={16}
							textAnchor="middle"
							fill={value === maxWins ? "black" : "white"}
							style={{ fontSize: "14px", fontWeight: "bold" }}
							>
							{value}
							</text>
						</g>
						)}
						/>
					</Bar>
				</BarChart>
				</ResponsiveContainer>
				</>
			)
		}
	  </div>
	);
  }
  