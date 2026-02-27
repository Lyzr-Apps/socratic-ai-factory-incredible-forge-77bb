'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RiBookOpenLine, RiToolsLine, RiTimeLine, RiTrophyLine, RiCheckboxCircleLine, RiAlertLine, RiErrorWarningLine, RiInformationLine, RiBarChartBoxLine } from 'react-icons/ri';
import { TbTargetArrow } from 'react-icons/tb';
import type { SkillsGraphData, ScreenType } from './types';
import SkillsRadarChart from './RadarChart';
import { AGENTS } from './constants';

interface DashboardScreenProps {
  skillsData: SkillsGraphData | null;
  onNavigate: (screen: ScreenType) => void;
  activeAgentId: string | null;
}

function renderMarkdown(text: string) {
  if (!text) return null;
  return (
    <div className="space-y-1">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-2 mb-1">{line.slice(4)}</h4>;
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-2 mb-1">{line.slice(3)}</h3>;
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-3 mb-1">{line.slice(2)}</h2>;
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{line.slice(2)}</li>;
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{line.replace(/^\d+\.\s/, '')}</li>;
        if (!line.trim()) return <div key={i} className="h-1" />;
        return <p key={i} className="text-sm">{line}</p>;
      })}
    </div>
  );
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string | number; color: string }) {
  return (
    <Card className="glass-card glass-card-hover border-border/30 transition-all duration-300">
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className={cn('w-10 h-10 rounded flex items-center justify-center', color)}>
            {icon}
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider">{label}</p>
            <p className="text-xl font-bold text-foreground">{value}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function SeverityIcon({ severity }: { severity: string }) {
  const s = (severity ?? '').toLowerCase();
  if (s === 'high') return <RiAlertLine className="w-4 h-4 text-red-400" />;
  if (s === 'medium') return <RiErrorWarningLine className="w-4 h-4 text-yellow-400" />;
  return <RiInformationLine className="w-4 h-4 text-blue-400" />;
}

export default function DashboardScreen({ skillsData, onNavigate, activeAgentId }: DashboardScreenProps) {
  const mastery = skillsData?.overall_mastery ?? 0;
  const lessons = skillsData?.lessons_completed ?? 0;
  const problems = skillsData?.problems_solved ?? 0;
  const timeInvested = skillsData?.total_time_invested ?? '0h 0m';
  const gaps = Array.isArray(skillsData?.priority_gaps) ? skillsData.priority_gaps : [];
  const components = Array.isArray(skillsData?.components) ? skillsData.components : [];

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Learning Dashboard</h2>
          <p className="text-sm text-muted-foreground mt-1">Track your NVIDIA AI Factory deployment mastery</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<TbTargetArrow className="w-5 h-5 text-primary" />}
          label="Overall Mastery"
          value={`${mastery}%`}
          color="bg-primary/15"
        />
        <StatCard
          icon={<RiCheckboxCircleLine className="w-5 h-5 text-secondary" />}
          label="Lessons Completed"
          value={lessons}
          color="bg-secondary/15"
        />
        <StatCard
          icon={<RiTrophyLine className="w-5 h-5 text-accent" />}
          label="Problems Solved"
          value={problems}
          color="bg-accent/15"
        />
        <StatCard
          icon={<RiTimeLine className="w-5 h-5 text-green-400" />}
          label="Time Invested"
          value={timeInvested}
          color="bg-green-400/15"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="glass-card border-border/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <RiAlertLine className="w-4 h-4 text-destructive" />
              Priority Knowledge Gaps
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {gaps.length === 0 ? (
              <div className="text-center py-6">
                <TbTargetArrow className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Take a skills assessment to identify knowledge gaps</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3 border-primary/30 text-primary hover:bg-primary/10"
                  onClick={() => onNavigate('skills')}
                >
                  Go to Skills Graph
                </Button>
              </div>
            ) : (
              gaps.slice(0, 3).map((gap, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3 p-3 rounded-md bg-muted/20 border border-border/20"
                >
                  <SeverityIcon severity={gap?.severity ?? ''} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{gap?.topic ?? 'Unknown'}</p>
                    <p className="text-xs text-muted-foreground">{gap?.component ?? ''}</p>
                  </div>
                  <Badge
                    variant="outline"
                    className={cn(
                      'text-[10px] uppercase',
                      (gap?.severity ?? '').toLowerCase() === 'high' && 'border-red-400/50 text-red-400',
                      (gap?.severity ?? '').toLowerCase() === 'medium' && 'border-yellow-400/50 text-yellow-400',
                      (gap?.severity ?? '').toLowerCase() === 'low' && 'border-blue-400/50 text-blue-400'
                    )}
                  >
                    {gap?.severity ?? 'unknown'}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="glass-card border-border/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <RiBarChartBoxLine className="w-4 h-4 text-primary" />
              Skills Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            {components.length === 0 ? (
              <div className="text-center py-6">
                <RiBarChartBoxLine className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Complete an assessment to see your skills radar</p>
              </div>
            ) : (
              <SkillsRadarChart components={components} size="sm" />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card
          className="glass-card glass-card-hover border-border/30 cursor-pointer transition-all duration-300"
          onClick={() => onNavigate('learning')}
        >
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-primary/15 flex items-center justify-center neon-border">
              <RiBookOpenLine className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-foreground">Start Next Lesson</h3>
              <p className="text-xs text-muted-foreground mt-1">Continue your adaptive learning journey with Socratic questioning</p>
            </div>
            <span className="text-primary text-lg">&rarr;</span>
          </CardContent>
        </Card>

        <Card
          className="glass-card glass-card-hover border-border/30 cursor-pointer transition-all duration-300"
          onClick={() => onNavigate('solver')}
        >
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-secondary/15 flex items-center justify-center" style={{ boxShadow: '0 0 5px hsl(300 80% 50% / 0.3), inset 0 0 5px hsl(300 80% 50% / 0.1)' }}>
              <RiToolsLine className="w-6 h-6 text-secondary" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-foreground">Get Deployment Help</h3>
              <p className="text-xs text-muted-foreground mt-1">Troubleshoot real deployment issues with just-in-time assistance</p>
            </div>
            <span className="text-secondary text-lg">&rarr;</span>
          </CardContent>
        </Card>
      </div>

      <Card className="glass-card border-border/20">
        <CardContent className="p-4">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-3">Powered by 3 Specialized Agents</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {AGENTS.map((agent) => (
              <div key={agent.id} className="flex items-center gap-2">
                <span className={cn(
                  'w-1.5 h-1.5 rounded-full flex-shrink-0',
                  activeAgentId === agent.id ? 'bg-primary animate-pulse' : 'bg-muted-foreground/50'
                )} />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">{agent.name}</p>
                  <p className="text-[10px] text-muted-foreground truncate">{agent.purpose}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
