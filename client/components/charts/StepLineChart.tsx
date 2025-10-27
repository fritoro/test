import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

type Player = "p1" | "p2";
export default function StepLineChart({pointsTimeline}: {pointsTimeline: Player[]}) {

    type Point = { x: number; y: number };
    
    function generateDataFromPlayers(players: Player[]): Point[] {
      const data: Point[] = [];
      let x = 0;
      let y = 0;
    
      for (let i = 0; i < players.length; i++) {
        // Check who scored
        if (players[i] === "p1") {
          x++;
        } else {
          y++;
        }
        
        data.push({ x, y });
      }
      return data;
    }

    const data = generateDataFromPlayers(pointsTimeline);

  return (
    <div className="w-full h-[20rem] bg-transparent">
      <div className="bg-trasnparent rounded-lg shadow-lg h-full">
        <ResponsiveContainer width="100%" height="90%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151"/>
            <XAxis domain={[0,9]} ticks={[0, 1, 2, 3, 4, 5, 6,7,8,9]} hide/>
            {/* <YAxis domain={[0,5]} ticks={[0, 1, 2, 3, 4, 5]} hide/> */}
            <Tooltip />
            <Legend />

			<Line 
              type="stepAfter" 
              dataKey="x" 
              stroke="#c94040" 
              strokeWidth={2}
              name="X Series"
              dot={{ fill: '#8884d8' }}
            />
            <Line 
              type="stepAfter" 
              dataKey="y" 
              stroke="#4c94e6" 
              strokeWidth={2}
              name="Y Series"
              dot={{ fill: '#82ca9d' }}
            />

          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}