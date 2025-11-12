import { Box, useTheme } from '@mui/material';
import { LineChart as RechartsLineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface LineChartProps {
  data: Array<{
    month: Date;
    maintenanceCount: number;
    totalEvents: number;
  }>;
}

export const LineChart = ({ data }: LineChartProps) => {
  const theme = useTheme();

  return (
    <Box sx={{ width: '100%', height: '100%', minHeight: 300 }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsLineChart
          data={data}
          margin={{
            top: 20,
            right: 30,
            left: 20,
            bottom: 20,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="month"
            tickFormatter={(value) => format(new Date(value), 'MMM yyyy', { locale: es })}
            stroke={theme.palette.text.secondary}
          />
          <YAxis stroke={theme.palette.text.secondary} />
          <Tooltip
            labelFormatter={(value) => format(new Date(value), 'MMMM yyyy', { locale: es })}
            contentStyle={{
              backgroundColor: theme.palette.background.paper,
              border: `1px solid ${theme.palette.divider}`,
              color: theme.palette.text.primary
            }}
            labelStyle={{
              color: theme.palette.text.primary
            }}
            itemStyle={{
              color: theme.palette.text.primary
            }}
          />
          <Line
            type="monotone"
            dataKey="maintenanceCount"
            name="Mantenimientos"
            stroke={theme.palette.warning.main}
            activeDot={{ r: 8 }}
          />
          <Line
            type="monotone"
            dataKey="totalEvents"
            name="Total eventos"
            stroke={theme.palette.info.main}
            activeDot={{ r: 8 }}
          />
        </RechartsLineChart>
      </ResponsiveContainer>
    </Box>
  );
};