import { Box, useTheme } from '@mui/material';
import { BarChart as RechartsBarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Label } from 'recharts';

interface BarChartProps {
  data: Array<{
    name: string;
    value: number;
  }>;
  color?: string;
}

export const BarChart = ({ data, color }: BarChartProps) => {
  const theme = useTheme();

  // Formatear los datos para que los nombres sean más legibles
  const formattedData = data.map(item => ({
    ...item,
    // Dividir nombres largos en múltiples líneas
    displayName: item.name.split(' ').reduce((acc, word, i, arr) => {
      if (i === 0) return word;
      if (i === Math.floor(arr.length / 2)) return `${acc}\n${word}`;
      return `${acc} ${word}`;
    }, ''),
  }));

  return (
    <Box sx={{ width: '100%', height: '100%', minHeight: 300 }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsBarChart
          data={formattedData}
          margin={{
            top: 20,
            right: 30,
            left: 20,
            bottom: 50,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} />
          <XAxis
            dataKey="displayName"
            interval={0}
            stroke={theme.palette.text.secondary}
            tick={{ fontSize: 10 }}
            angle={-45}
            textAnchor="end"
            height={100}
          >
            <Label
              value="Tipos de Acciones"
              position="bottom"
              offset={40}
              fill={theme.palette.text.secondary}
            />
          </XAxis>
          <YAxis 
            stroke={theme.palette.text.secondary}
            label={{
              value: 'Número de Acciones',
              angle: -90,
              position: 'insideLeft',
              fill: theme.palette.text.secondary,
            }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: theme.palette.background.paper,
              border: `1px solid ${theme.palette.divider}`,
              borderRadius: 8,
              padding: '8px 12px',
              color: theme.palette.text.primary
            }}
            labelStyle={{
              color: theme.palette.text.primary
            }}
            itemStyle={{
              color: theme.palette.text.primary
            }}
            formatter={(value: number) => [`${value} acciones`, 'Total']}
          />
          <Bar 
            dataKey="value" 
            fill={color || theme.palette.primary.main}
            radius={[4, 4, 0, 0]}
            maxBarSize={50}
          />
        </RechartsBarChart>
      </ResponsiveContainer>
    </Box>
  );
};