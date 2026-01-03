
import React, { useMemo, useState, useEffect } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  ReferenceLine,
  ReferenceArea,
  ResponsiveContainer,
  Dot
} from 'recharts';
import { format } from 'date-fns';
import { BreathRecord, Language, CatStatus } from '../types';

interface HistoryChartProps {
  records: BreathRecord[];
  threshold: number;
  timeRange: 'today' | '3days' | '7days' | '30days';
  language: Language;
}

interface SelectedPoint {
  x: number;
  y: number;
  value: number;
  date: string;
}

const CustomDot = (props: any) => {
  const { cx, cy, value, threshold, onClick, payload } = props;
  
  // Logic to determine color based on risk level
  let fill = '#10B981'; // Safe (Emerald-500)

  const status = payload.status;
  const diff = value - threshold;

  if (status === CatStatus.POST_EXERCISE) {
      fill = '#3B82F6'; // Blue-500
  } else if (diff > 10) {
      fill = '#EF4444'; // Red-500
  } else if (diff >= 0) {
      fill = '#F97316'; // Orange-500
  }

  // Handle dot click
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation(); 
    onClick({ 
        x: cx, 
        y: cy, 
        value: value, 
        date: payload.fullDate 
    });
  };

  return (
    <g onClick={handleClick} style={{ cursor: 'pointer' }}>
      {/* Invisible larger hit area for easier tapping on mobile (24px radius) */}
      <circle cx={cx} cy={cy} r={24} fill="transparent" />
      
      {/* Visual Dot - Pure color, no stroke */}
      <circle cx={cx} cy={cy} r={5} fill={fill} />
    </g>
  );
};

export const HistoryChart: React.FC<HistoryChartProps> = ({ records, threshold, timeRange, language }) => {
  const [selectedPoint, setSelectedPoint] = useState<SelectedPoint | null>(null);
  
  const dateFormat = timeRange === 'today' ? 'HH:mm' : 'MM/dd';
  const fullDateFormat = language === 'en' ? 'MMM dd HH:mm' : 'MM月dd日 HH:mm';
  const emptyText = language === 'en' 
    ? (timeRange === 'today' ? 'No sleeping data today' : 'No data in this period') 
    : (timeRange === 'today' ? '今天暂无熟睡数据' : '此时间段暂无数据');
  const alertText = language === 'en' ? 'Alert' : '警报';

  // Clear selection if records change (e.g. time range switch)
  useEffect(() => {
    setSelectedPoint(null);
  }, [records, timeRange]);

  const chartData = useMemo(() => {
    // Reverse to show oldest to newest left to right
    return [...records].reverse().map(r => ({
      ...r,
      dateStr: format(new Date(r.timestamp), dateFormat),
      fullDate: format(new Date(r.timestamp), fullDateFormat),
    }));
  }, [records, dateFormat, fullDateFormat]);

  // Calculate strict multiples of 5 for Y Axis
  const { yTicks, yDomain } = useMemo(() => {
    const min = 10;
    let max = 45;

    if (records.length > 0) {
        const maxBpm = Math.max(...records.map(r => r.bpm));
        max = Math.ceil(Math.max(maxBpm + 5, 45) / 5) * 5;
    }

    const ticks = [];
    for (let i = min; i <= max; i += 5) {
        ticks.push(i);
    }

    return { yTicks: ticks, yDomain: [min, max] };
  }, [records]);

  if (records.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-white/5 border-dashed text-slate-400 dark:text-gray-500 text-sm">
        {emptyText}
      </div>
    );
  }

  return (
    <div 
        className="h-64 w-full select-none text-xs relative" 
        onClick={() => setSelectedPoint(null)} // Click anywhere else to dismiss
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={chartData}
          margin={{
            top: 20,
            right: 10,
            left: -20,
            bottom: 0,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94A3B8" strokeOpacity={0.2} />
          
          <ReferenceArea 
             y1={threshold} 
             y2={yDomain[1]} 
             fill="#EF4444" 
             fillOpacity={0.08} 
             stroke="none"
          />

          <XAxis 
            dataKey="dateStr" 
            stroke="#64748B" 
            tick={{ fill: '#94A3B8', fontSize: 10 }}
            tickMargin={10}
            interval="preserveStartEnd"
            minTickGap={30}
            axisLine={false}
            tickLine={false}
          />
          <YAxis 
            stroke="#64748B" 
            tick={{ fill: '#94A3B8', fontSize: 10 }} 
            domain={yDomain}
            ticks={yTicks}
            interval={0}
            allowDataOverflow={false}
            axisLine={false}
            tickLine={false}
          />
          
          <ReferenceLine 
            y={threshold} 
            stroke="#F87171" 
            strokeDasharray="3 3" 
            label={{ value: alertText, fill: '#F87171', fontSize: 10, position: 'insideTopRight' }} 
          />
          <Line
            type="monotone"
            dataKey="bpm"
            stroke="#2DD4BF" 
            strokeWidth={3}
            isAnimationActive={true}
            activeDot={false} // Disable default active interaction
            dot={(dotProps) => (
                <CustomDot 
                    {...dotProps} 
                    threshold={threshold} 
                    onClick={setSelectedPoint} 
                />
            )}
          />
        </LineChart>
      </ResponsiveContainer>

      {/* Custom Tooltip Overlay */}
      {selectedPoint && (
          <div 
            className="absolute z-20 pointer-events-none flex flex-col items-center"
            style={{ 
                left: selectedPoint.x, 
                top: selectedPoint.y,
                transform: 'translate(-50%, -100%)',
                marginTop: '-12px' // Offset from the dot
            }}
          >
             <div className="bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] shadow-[0_4px_10px_rgba(0,0,0,0.1)] dark:shadow-[0_4px_10px_rgba(0,0,0,0.5)] rounded-lg p-2.5 whitespace-nowrap animate-in zoom-in-95 duration-200">
                <div className="text-slate-500 dark:text-[#94A3B8] text-[10px] mb-0.5 font-medium text-center">{selectedPoint.date}</div>
                <div className="text-teal-500 dark:text-teal-400 font-bold font-roboto text-sm text-center flex items-center justify-center gap-1">
                    {selectedPoint.value} <span className="text-[10px] opacity-70">bpm</span>
                </div>
             </div>
             {/* Little Triangle Pointer */}
             <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[6px] border-t-slate-200 dark:border-t-[#334155] -mt-[1px]"></div>
          </div>
      )}
    </div>
  );
};
