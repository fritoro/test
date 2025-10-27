import api from "@/utils/Axios";
import { useEffect, useState } from "react";
import { RxCounterClockwiseClock } from "react-icons/rx";
import MatchSummary from "./MatchSummary";
import { Skeleton, Stack, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";

type totalMatches = {
	total_matches : number
}

interface Match {
	id: number;
	player1_name: string;
	player1_user_id: number;
	player2_name: string;
	player2_user_id: number;
	score_p1: number;
	score_p2: number;
	winner: "p1" | "p2";
	status: string;
	per_match_stats_json: string; // we can parse this into PerMatchStats
	ended_at : string;
}

type Matches = {
	matches: Match[];
}

export default function PaginatedTable({userId}) {
  const { t } = useTranslation();

  const [totalPages, setTotalPages] = useState(1);
  const [historyData, setHistoryData] = useState([]);
  const [page, setPage] = useState(1);
  const rowsPerPage = 5;
  const [open, setOpen] = useState(false);
  const [currentStats, setCurrentStats] = useState(null);

  const exculde_winner = (winner: string, p1: string, p2: string) => {
	if (winner.includes("p1")){
		return p1;
	}
	return p2;
  }

  useEffect(() => {
	const GameHistory = async () => {
		try {
			const gameH = await api.get<Matches>(`/system/stats/matches/?id=${userId}&page=${page}&limit=${rowsPerPage}`)
			console.log('Fetched match history:', gameH.data.matches);
			setHistoryData(gameH.data.matches);
		} catch (error) {
			setHistoryData([]);
			console.error('Error fetching match history:', error);
		}
	}
	GameHistory();

	// total pages
	const countPages = async () => {
		try {

			const total = await api.get<totalMatches>(`/system/stats/matches_count/all/?id=${userId}`)

 			setTotalPages(Math.ceil(total.data.total_matches / rowsPerPage));

		} catch (error) {
			console.error('Error fetching total matches:', error);
			setTotalPages(0)
		}
	}
  
	countPages();


  }, [userId, page])

  return (
	<>

		<div className="flex items-center pl-8">
			<RxCounterClockwiseClock className="text-2xl"/>
			<h2 className="text-lg font-bold  p-4">{t('profile.gameHistory')}</h2>
		</div>
		


		{
			historyData.length > 0 ?
			(
			<>
				<table className="table-auto w-full overflow-hidden flex-1">
				<thead>
					<tr className="bg-gray-900 border-b border-gray-700">
						<th className="font-mono text-center px-4 py-2">{t('profile.player1')}</th>
						<th className="font-mono text-center px-4 py-2">{t('profile.player2')}</th>
						<th className="font-mono text-center px-4 py-2">{t('profile.scoreP1')}</th>
						<th className="font-mono text-center px-4 py-2">{t('profile.scoreP2')}</th>
						<th className="font-mono text-center px-4 py-2">{t('profile.winner')}</th>
					</tr>
				</thead>
				<tbody>
				{
					historyData.length > 0 &&
					historyData?.map((row, i) => (
						<tr key={i} className=" even:bg-black border-b border-gray-700 hover:bg-gray-800 cursor-pointer"
						onClick={()=> {
							setOpen(true)
							setCurrentStats(row)
						}}
						>
						<td className="font-mono text-center px-4 py-2">{row.player1_name}</td>
						<td className="font-mono text-center px-4 py-2">{row.player2_name}</td>
						<td className="font-mono text-center px-4 py-2">{row.score_p1}</td>
						<td className="font-mono text-center px-4 py-2">{row.score_p2}</td>
						<td className="font-mono text-center px-4 py-2">{exculde_winner(row.winner, row.player1_name, row.player2_name)}</td>
					</tr>
				))
				}
				</tbody>
			</table>


			<div className="font-mono flex justify-center items-center mt-4 gap-2 p-4">
				
				<button className="px-3 py-1 bg-black rounded disabled:opacity-50" disabled={page === 1}
				onClick={() => setPage((p) => Math.max(p - 1, 1))}> 
					{t('profile.prev')}
				</button>
				
				<span className="font-mono ">
					{t('profile.pageOf', { page, total: totalPages })}
				</span>
				
				<button className="px-3 py-1 bg-black rounded disabled:opacity-50" disabled={page === totalPages}
				onClick={() => setPage((p) => Math.min(p + 1, totalPages))}>
					{t('profile.next')}
				</button>
			</div>
		</>

	)
				: (

					<>
						<Typography sx={{ textAlign: "center", py: 2, color: "grey.400", fontFamily: "monospace" }}>
							{t('profile.noGameHistory')}
						</Typography>
			
						<Stack spacing={1} sx={{ px: 4 }}>
						{[...Array(8)].map((_, i) => (
							<Skeleton
							key={i}
							variant="rounded"
							height={50}
							sx={{ bgcolor: "grey.800" }}
							/>
							))}
						</Stack>
					</>
				  )
		}
		
		{
			currentStats &&
			<MatchSummary	currentStats={currentStats}
							setOpen={setOpen}
							open={open}
							/>
		}
	  </>
    // </div>
  );
}
