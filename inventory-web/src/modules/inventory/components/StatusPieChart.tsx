import { Box } from '@mui/material';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

interface Props {
  data: Array<{
    name: string;
    value: number;
    color: string;
  }>;
}

export const StatusPieChart = ({ data }: Props) => {
  return (
    <Box sx={{ width: '100%', height: 200, minHeight: 200 }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart width={400} height={200}>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={80}
            paddingAngle={5}
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip 
            formatter={(value: number, name: string) => [value, name]}
            contentStyle={{ background: 'rgba(0, 0, 0, 0.85)', border: 'none', borderRadius: 8 }}
            itemStyle={{ color: '#fff' }}
          />
        </PieChart>
      </ResponsiveContainer>
    </Box>
  );
};