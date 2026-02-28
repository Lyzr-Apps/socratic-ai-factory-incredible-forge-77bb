'use client';

import React from 'react';
import {
  RadarChart as RechartsRadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import type { SkillComponent } from './types';

interface SkillsRadarChartProps {
  components: SkillComponent[];
  size?: 'sm' | 'lg';
}

export default function SkillsRadarChart({ components, size = 'lg' }: SkillsRadarChartProps) {
  const depthToNum = (d: number | string | undefined): number => {
    if (typeof d === 'number') return d;
    if (typeof d === 'string') {
      const map: Record<string, number> = { beginner: 25, intermediate: 55, advanced: 85 };
      return map[d.toLowerCase()] ?? 0;
    }
    return 0;
  };

  const data = Array.isArray(components)
    ? components.map((c) => ({
        subject: c?.name ?? 'Unknown',
        mastery: c?.mastery ?? 0,
        practical: c?.practical ?? 0,
        theoretical: c?.theoretical ?? 0,
        depth: depthToNum(c?.depth),
        fullMark: 100,
      }))
    : [];

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
        No skill data available
      </div>
    );
  }

  const height = size === 'sm' ? 240 : 400;

  return (
    <div className="radar-animate" style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsRadarChart cx="50%" cy="50%" outerRadius={size === 'sm' ? '65%' : '72%'} data={data}>
          <PolarGrid stroke="hsl(180 60% 30%)" strokeOpacity={0.2} />
          <PolarAngleAxis
            dataKey="subject"
            tick={{ fill: 'hsl(180 100% 70%)', fontSize: size === 'sm' ? 9 : 11, fontWeight: 500 }}
          />
          <PolarRadiusAxis
            angle={90}
            domain={[0, 100]}
            tick={{ fill: 'hsl(180 50% 45%)', fontSize: 9 }}
            tickCount={5}
          />
          <Radar
            name="Mastery"
            dataKey="mastery"
            stroke="hsl(180 100% 50%)"
            fill="hsl(180 100% 50%)"
            fillOpacity={0.2}
            strokeWidth={2}
          />
          {size === 'lg' && (
            <>
              <Radar
                name="Practical"
                dataKey="practical"
                stroke="hsl(300 80% 50%)"
                fill="hsl(300 80% 50%)"
                fillOpacity={0.08}
                strokeWidth={1.5}
                strokeDasharray="5 3"
              />
              <Radar
                name="Theoretical"
                dataKey="theoretical"
                stroke="hsl(60 100% 50%)"
                fill="hsl(60 100% 50%)"
                fillOpacity={0.05}
                strokeWidth={1.5}
                strokeDasharray="2 3"
              />
            </>
          )}
          <Tooltip
            contentStyle={{
              backgroundColor: 'hsl(260 25% 10%)',
              border: '1px solid hsl(180 60% 30% / 0.4)',
              borderRadius: '4px',
              color: 'hsl(180 100% 70%)',
              fontSize: '11px',
              padding: '8px 12px',
              boxShadow: '0 4px 20px hsl(260 30% 6% / 0.8)',
            }}
          />
        </RechartsRadarChart>
      </ResponsiveContainer>
    </div>
  );
}
