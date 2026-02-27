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
  const data = Array.isArray(components)
    ? components.map((c) => ({
        subject: c?.name ?? 'Unknown',
        mastery: c?.mastery ?? 0,
        practical: c?.practical ?? 0,
        theoretical: c?.theoretical ?? 0,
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

  const height = size === 'sm' ? 220 : 380;

  return (
    <div className="radar-animate" style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsRadarChart cx="50%" cy="50%" outerRadius={size === 'sm' ? '65%' : '70%'} data={data}>
          <PolarGrid stroke="hsl(180 60% 30%)" strokeOpacity={0.3} />
          <PolarAngleAxis
            dataKey="subject"
            tick={{ fill: 'hsl(180 100% 70%)', fontSize: size === 'sm' ? 9 : 11 }}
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
            fillOpacity={0.25}
            strokeWidth={2}
          />
          {size === 'lg' && (
            <>
              <Radar
                name="Practical"
                dataKey="practical"
                stroke="hsl(300 80% 50%)"
                fill="hsl(300 80% 50%)"
                fillOpacity={0.1}
                strokeWidth={1.5}
                strokeDasharray="4 4"
              />
              <Radar
                name="Theoretical"
                dataKey="theoretical"
                stroke="hsl(60 100% 50%)"
                fill="hsl(60 100% 50%)"
                fillOpacity={0.08}
                strokeWidth={1.5}
                strokeDasharray="2 2"
              />
            </>
          )}
          <Tooltip
            contentStyle={{
              backgroundColor: 'hsl(260 25% 12%)',
              border: '1px solid hsl(180 60% 30%)',
              borderRadius: '6px',
              color: 'hsl(180 100% 70%)',
              fontSize: '12px',
            }}
          />
        </RechartsRadarChart>
      </ResponsiveContainer>
    </div>
  );
}
