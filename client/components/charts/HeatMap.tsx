import React, { useEffect, useState } from 'react'
import Stack from '@mui/material/Stack';
import { Heatmap } from '@mui/x-charts-pro';
import Box from '@mui/material/Box';
import { HeatmapValueType } from '@mui/x-charts-pro/models';
import { useAuth } from '@/hooks/useAuth';
import api from '@/utils/Axios';
import { useTranslation } from 'react-i18next';

type ResponseData = {
	playedDates: string[];
};

const HeatMap = () => {
	const { state } = useAuth();
	const { t } = useTranslation();
	const userId = state?.user?.user?.id;
	const [data, setData] = useState<HeatmapValueType[]>([]);

	useEffect(() => {
		if (!userId || !state.user?.accessToken) return;

		api.get<ResponseData>(`/system/stats/last28?userId=${userId}`)
		.then(res => {
			const playedDates: string[] = res.data.playedDates || [];
			const playedDatesSet = new Set(playedDates);

			// Generate last 28 days data (4 weeks x 7 days)
			const today = new Date();
			const todayDayOfWeek = today.getDay(); // 0=Sunday, 1=Monday, ..., 6=Saturday
			const heatmapData: HeatmapValueType[] = [];
			
			// Generate 4 weeks, starting from current week (last row = week 3)
			for (let week = 0; week < 4; week++) {
				for (let day = 0; day < 7; day++) {
					// For the current week (week 3), only show days up to today
					if (week === 3 && day > todayDayOfWeek) {
						// Future days in current week - don't show or show as inactive
						heatmapData.push([day, week, 0]);
						continue;
					}
					
					// Calculate days back from today
					// For current week (3): if today is Tuesday (2), and we're at Sunday (0), that's 2 days back
					// For previous week (2): add 7 days to the offset
					const daysInPreviousWeeks = (3 - week) * 7;
					const daysBackInCurrentWeek = todayDayOfWeek - day;
					const daysBack = daysInPreviousWeeks + daysBackInCurrentWeek;
					
					const cellDate = new Date(today);
					cellDate.setDate(today.getDate() - daysBack);
					const cellDateStr = cellDate.toISOString().split('T')[0]; // YYYY-MM-DD
					
					// Determine value: 1 if played, 0 if not
					const value = playedDatesSet.has(cellDateStr) ? 1 : 0;
					
					// [x-axis index (day), y-axis index (week), value]
					// x: 0=SU, 1=M, 2=TU, 3=W, 4=T, 5=F, 6=S
					// y: 0=oldest week, 1=week2, 2=week3, 3=current week (bottom)
					heatmapData.push([day, week, value]);
				}
			}
			
			setData(heatmapData);
		})
		.catch(err => {
			console.error('Error fetching last 28 days activity:', err);
			setData([]);
		});
	}, [userId, state.user?.accessToken]);

	function CustomCell(props: any) {
		const { x, y, width, height, ownerState, ...other } = props;
	  
		// Dynamic color based on value
		let fillColor = '#9CA3AF'; // default gray for no activity
		if (ownerState.value === 1) fillColor = '#FBBF24'; // yellow if played
	
		return (
		  <rect
			{...other}
			x={x + 18}
			y={y + 30}
			width={20}
			height={20}
			fill={fillColor}
			clipPath={ownerState.isHighlighted ? undefined : 'inset(0px round 50%)'}
		  />
		);
	  }
	return (

    <Box sx={{ width: '100%', height:'100%' }}>
		<Heatmap
			slots={{ cell: CustomCell }}
			xAxis={[{ data: [t('profile.daySun'), t('profile.dayMon'), t('profile.dayTue'), t('profile.dayWed'), t('profile.dayThu'), t('profile.dayFri'), t('profile.daySat')], scaleType: 'band' }]} // 7 days
			yAxis={[{ data: [0, 1, 2, 3], scaleType: 'band', position: 'none' }]} // 4 weeks, no labels
			series={[{ data, highlightScope: { highlight: 'item' } }]}
			sx={{
				'& .MuiChartsAxis-line': {
				  stroke: 'transparent',    // change axis line to white
				},
				'& .MuiChartsAxis-tickLabel': {
				  fill: 'white',      // keep labels white (for X-axis)
				  fontSize: 20,       // increase font size for better readability
				},
			  }}
			  tooltip={{ trigger: null }}

			className='h-full ddddgggg'
		/>
    </Box>

  )
}

export default HeatMap



