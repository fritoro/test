"use client"
import Stack from '@mui/material/Stack';
import { PieChart } from '@mui/x-charts/PieChart';
import { useTheme } from '@mui/material/styles';
import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import api from '@/utils/Axios';
import { Skeleton, Box } from "@mui/material";
import { useTranslation } from 'react-i18next';

const data = [
  { label: 'longest', value: 13, color: '#636222' },
  { label: 'current', value: 13, color: '#FFEA00' },
];


type streaks = { label: string, value: number, color: string }

type UserStats = {
  user_id: number;
  current_win_streak: number;
  longest_rally: number;
  longest_win_streak: number;
  total_duration_ms: number;
  total_matches: number;
  total_points: number;
  total_rallies: number;
  total_rally_exchanges: number;
  total_wins: number;
  daily_stats: string; // JSON string — needs parsing
};


export default function PieChartWithPaddingAngle({title,  bottomTitle = false, userId}: {title: string, bottomTitle?: boolean, userId?: number}) {
  const theme = useTheme();
  const { t } = useTranslation();
 
  const [streaks, setStreaks] = useState<streaks[]>(data);

  
  useEffect(() => {
    
    const fetchStreaks = async () => {
      try {
        const response = await api.get<UserStats>(`/system/stats/playerId/?userId=${userId}`);
        setStreaks([
          { label: t('profile.longestStreak'), value: response.data.longest_win_streak, color: '#636222' },
          { label: t('profile.currentStreak'), value: response.data.current_win_streak, color: '#FFEA00' },
        ])

      } catch (error) {
        console.error('Error fetching streak data:', error);
        setStreaks([
          { label: t('profile.longestStreak'), value: 0, color: '#636222' },
          { label: t('profile.currentStreak'), value: 0, color: '#FFEA00' },
        ])
      }
    };

    if (userId) {
      fetchStreaks();
    }
  }, [userId, t])


  return (
    <>
      <h2>{title}</h2>
      {
        streaks[0].value === 0 && streaks[1].value === 0 ?
        (
          <div className='h-3/4 w-3/4 m-auto flex items-center'>  
              <Box
              sx={{
                width: 250,
                height: 100, // half height
                overflow: "hidden", // show only top half
                mx: "auto",
              }}
              >
              <Skeleton
                variant="circular"
                width={250}
                height={300}
                sx={{ bgcolor: "grey.800" }}
                />
            </Box>
            </div>
        ) : 
      (

        <>
        <Stack direction="row" className='h-3/4 w-3/4 m-auto'>
          <PieChart
            series={[
              {
                startAngle: -90,
                endAngle: 90,
                paddingAngle: 2,
                innerRadius: '60%',
                outerRadius: '90%',
                data: streaks,
                cx: '50%', // Center horizontally
                cy: '70%', // Move center down to fill space better
                arcLabel: (item) => `${item.value.toString()}`,
                arcLabelRadius: '120%',
              },
            ]}
            hideLegend
            sx={{
              // target arc labels
              "& .MuiPieArcLabel-root": {
                visibility: "hidden"
              },
            }}
            />
        </Stack>
        { bottomTitle ? <h1 className='text-[#a7a7a7] text-center'>{t('profile.winStreakDescription')}</h1> : ""}
      </>
    )
      }
    </>
  );
}

