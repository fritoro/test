"use client";
import { useAuth } from "@/hooks/useAuth";
import api from "@/utils/Axios";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  Tooltip,
} from "recharts";

const dummyData = [
  { name: "Wins", value: 65 },
  { name: "Losses", value: 35 },
];

const COLORS:string[] = ["#FFD700", "#444"]; // yellow + dark gray

type ChartData = {
  wins: number,
  losses: number
}

type stateData = {
  name: string,
  value: number
}

export default function TwoSlicePie({title}: {title: string}) {
  const { state } = useAuth();
  const { t } = useTranslation();
	const userId:number = state?.user?.user?.id;
  const [data, setData] = useState<stateData[]>(dummyData);

  useEffect(() => {
    const fetchChartData = async () => {
      try {
        const response = await api.get<ChartData>(`/system/stats/winloss?userId=${userId}`)

        setData(()=> [
          { name: t("profile.wins"), value: response.data.wins || 0 },
          { name: t("profile.losses"), value: response.data.losses || 0 },
        ])
      } catch (error) {
        console.error("Error fetching chart data:", error);
      }
    }

    fetchChartData();

  }, [t])

  return (
    <div className=" text-white w-full h-full max-w-md m-auto">
      <h2 className="text-lg font-bold">{title}</h2>
      <ResponsiveContainer width="100%" height="90%">
        <PieChart className="!h-full !w-full">
          <Pie
            data={data}
            cx="50%"
            cy="50%"
			      innerRadius="40%"   // relative to container
            outerRadius="70%"   // relative to container
            paddingAngle={3}
            dataKey="value"
            className="!h-full !w-full"
          >
            {data.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={COLORS[index % COLORS.length]}
              />
            ))}
          </Pie>

          <Tooltip
            contentStyle={{ backgroundColor: "#fff", border: "1px solid #ddd", color: "#000" }}
  			    itemStyle={{ color: "#FFFF" }}
          />

          <Legend
            verticalAlign="bottom"
            align="center"
            wrapperStyle={{ color: "#fff" }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
