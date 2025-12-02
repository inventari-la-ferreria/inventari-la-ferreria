import { Box, useTheme } from '@mui/material';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

interface Props {
  data: Array<{
    date: string;
    value: number;
  }>;
}

export const MaintenanceChart = ({ data }: Props) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  
  const textColor = isDark ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.7)';
  const gridColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)';
  const tooltipBg = isDark ? 'rgba(33, 33, 33, 0.95)' : 'rgba(255, 255, 255, 0.95)';
  const tooltipText = isDark ? '#fff' : '#000';
  const lineColor = theme.palette.primary.main;
  const dotStroke = isDark ? '#fff' : theme.palette.primary.dark;

  return (
    <Box sx={{ width: '100%', height: 300, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={data} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
          <XAxis 
            dataKey="date" 
            stroke={textColor}
            tick={{ fill: textColor }}
          />
          <YAxis 
            stroke={textColor}
            tick={{ fill: textColor }}
          />
          <Tooltip 
            contentStyle={{ 
              background: tooltipBg, 
              border: isDark ? 'none' : '1px solid rgba(0,0,0,0.1)', 
              borderRadius: 8, 
              padding: '8px 12px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
            }}
            itemStyle={{ color: tooltipText }}
            formatter={(value: number) => [`${value} mantenimientos`]}
          />
          <Line 
            type="monotone" 
            dataKey="value" 
            stroke={lineColor} 
            strokeWidth={2}
            dot={{ stroke: lineColor, strokeWidth: 2, r: 4 }}
            activeDot={{ r: 6, stroke: dotStroke }}
          />
        </LineChart>
      </ResponsiveContainer>
    </Box>
  );
};