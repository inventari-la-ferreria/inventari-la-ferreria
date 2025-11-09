import { Box } from '@mui/material';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

interface Props {
  data: Array<{
    date: string;
    value: number;
  }>;
}

export const MaintenanceTrendChart = ({ data }: Props) => {
  return (
    <Box sx={{ width: '100%', height: 200, minHeight: 200 }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} width={400} height={200}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="date" />
          <YAxis />
          <Tooltip 
            contentStyle={{ background: 'rgba(0, 0, 0, 0.85)', border: 'none', borderRadius: 8 }}
            itemStyle={{ color: '#fff' }}
          />
          <Line type="monotone" dataKey="value" stroke="#8884d8" dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </Box>
  );
};