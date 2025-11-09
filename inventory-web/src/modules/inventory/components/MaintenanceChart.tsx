import { Box } from '@mui/material';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

interface Props {
  data: Array<{
    date: string;
    value: number;
  }>;
}

export const MaintenanceChart = ({ data }: Props) => {
  return (
    <Box sx={{ width: '100%', height: 300, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={data} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
          <XAxis 
            dataKey="date" 
            stroke="rgba(255,255,255,0.7)"
            tick={{ fill: 'rgba(255,255,255,0.7)' }}
          />
          <YAxis 
            stroke="rgba(255,255,255,0.7)"
            tick={{ fill: 'rgba(255,255,255,0.7)' }}
          />
          <Tooltip 
            contentStyle={{ 
              background: 'rgba(33, 33, 33, 0.95)', 
              border: 'none', 
              borderRadius: 8, 
              padding: '8px 12px' 
            }}
            itemStyle={{ color: '#fff' }}
            formatter={(value: number) => [`${value} mantenimientos`]}
          />
          <Line 
            type="monotone" 
            dataKey="value" 
            stroke="#8884d8" 
            strokeWidth={2}
            dot={{ stroke: '#8884d8', strokeWidth: 2, r: 4 }}
            activeDot={{ r: 6, stroke: '#fff' }}
          />
        </LineChart>
      </ResponsiveContainer>
    </Box>
  );
};