import { Box, useTheme } from '@mui/material';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip, Legend } from 'recharts';

interface Props {
    data: Array<{
        name: string;
        value: number;
        color: string;
    }>;
}

export const IncidentsPriorityChart = ({ data }: Props) => {
    const theme = useTheme();

    return (
        <Box sx={{ width: '100%', minHeight: 280, height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                    <Pie
                        data={data}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={2}
                        dataKey="value"
                        label={({ value }) => `${value}`}
                        labelLine={false}
                    >
                        {data.map((entry, index) => (
                            <Cell
                                key={`cell-${index}`}
                                fill={entry.color}
                                strokeWidth={1}
                                stroke={theme.palette.background.paper}
                            />
                        ))}
                    </Pie>
                    <Tooltip
                        formatter={(value: number, name: string) => [`${value} incidències`, name]}
                        contentStyle={{
                            backgroundColor: theme.palette.background.paper,
                            border: `1px solid ${theme.palette.divider}`,
                            borderRadius: 1,
                            boxShadow: theme.shadows[3],
                            color: theme.palette.text.primary
                        }}
                        itemStyle={{
                            color: theme.palette.text.primary
                        }}
                    />
                    <Legend
                        verticalAlign="bottom"
                        height={36}
                        formatter={(value) => (
                            <span style={{ color: theme.palette.text.primary }}>{value}</span>
                        )}
                    />
                </PieChart>
            </ResponsiveContainer>
        </Box>
    );
};
