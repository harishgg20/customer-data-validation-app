import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

const RiskDonut = ({ data }) => {
  const COLORS = {
    Low: '#3B6D11',
    Medium: '#854F0B',
    High: '#A32D2D',
  };

  const chartData = [
    { name: 'Low', value: data.low || 0 },
    { name: 'Medium', value: data.medium || 0 },
    { name: 'High', value: data.high || 0 },
  ].filter(d => d.value > 0);

  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={80}
            paddingAngle={5}
            dataKey="value"
            stroke="none"
          >
            {chartData.map((entry) => (
              <Cell key={entry.name} fill={COLORS[entry.name]} />
            ))}
          </Pie>
          <Tooltip 
            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

export default RiskDonut;
