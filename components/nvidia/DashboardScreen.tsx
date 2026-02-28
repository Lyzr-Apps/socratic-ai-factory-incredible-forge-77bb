'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RiCompass3Line, RiFlashlightLine, RiTimeLine, RiFireLine, RiAlertLine, RiErrorWarningLine, RiInformationLine, RiRadarLine, RiArrowRightLine } from 'react-icons/ri';
import { TbTargetArrow, TbBolt, TbBrain } from 'react-icons/tb';
import type { SkillsGraphData, ScreenType } from './types';
import SkillsRadarChart from './RadarChart';
import { AGENTS } from './constants';

interface DashboardScreenProps {
  skillsData: SkillsGraphData | null;
  onNavigate: (screen: ScreenType) => void;
  activeAgentId: string | null;
}

function ProgressRing({ value, size = 80, strokeWidth = 6 }: { value: number; size?: number; strokeWidth?: number }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, value)) / 100) * circumference;

  return (
    <svg width={size} height={size} className="transform -rotate-90">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="hsl(260 20% 15%)"
        strokeWidth={strokeWidth}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="hsl(180 100% 50%)"
        strokeWidth={strokeWidth}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        className="progress-ring-circle"
        style={{ filter: 'drop-shadow(0 0 4px hsl(180 100% 50% / 0.5))' }}
      />
    </svg>
  );
}

function SeverityBadge({ severity }: { severity: string }) {
  const s = (severity ?? '').toLowerCase();
  if (s === 'high') return <div className="flex items-center gap-1"><RiAlertLine className="w-3 h-3 text-red-400" /><span className="text-[10px] text-red-400 uppercase font-medium">Critical</span></div>;
  if (s === 'medium') return <div className="flex items-center gap-1"><RiErrorWarningLine className="w-3 h-3 text-yellow-400" /><span className="text-[10px] text-yellow-400 uppercase font-medium">Notable</span></div>;
  return <div className="flex items-center gap-1"><RiInformationLine className="w-3 h-3 text-cyan-400" /><span className="text-[10px] text-cyan-400 uppercase font-medium">Minor</span></div>;
}

export default function DashboardScreen({ skillsData, onNavigate, activeAgentId }: DashboardScreenProps) {
  const mastery = skillsData?.overall_mastery ?? 0;
  const topicsExplored = skillsData?.lessons_completed ?? 0;
  const issuesResolved = skillsData?.problems_solved ?? 0;
  const timeInvested = skillsData?.total_time_invested ?? '0h';
  const gaps = Array.isArray(skillsData?.priority_gaps) ? skillsData.priority_gaps : [];
  const components = Array.isArray(skillsData?.components) ? skillsData.components : [];

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6 hex-pattern">
      {/* Header */}
      <div className="fade-up">
        <h2 className="text-2xl font-bold text-foreground tracking-tight">Command Center</h2>
        <p className="text-sm text-muted-foreground mt-0.5">Your NVIDIA AI Factory deployment readiness at a glance</p>
      </div>

      {/* Stats Row - with progress ring for mastery */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="glass-card glass-card-hover border-border/20 transition-all duration-300 fade-up fade-up-delay-1 relative overflow-hidden">
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className="relative">
                <ProgressRing value={mastery} size={64} strokeWidth={5} />
                <span className="absolute inset-0 flex items-center justify-center text-lg font-bold text-primary">
                  {mastery}
                </span>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Overall Mastery</p>
                <p className="text-sm text-foreground/80 mt-0.5">
                  {mastery >= 70 ? 'Strong foundation' : mastery >= 40 ? 'Building up' : 'Getting started'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card glass-card-hover border-border/20 transition-all duration-300 fade-up fade-up-delay-2">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-md bg-secondary/10 flex items-center justify-center neon-border-magenta">
                <TbBrain className="w-5 h-5 text-secondary" />
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Topics Explored</p>
                <p className="text-2xl font-bold text-foreground">{topicsExplored}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card glass-card-hover border-border/20 transition-all duration-300 fade-up fade-up-delay-3">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-md bg-accent/10 flex items-center justify-center" style={{ boxShadow: '0 0 5px hsl(60 100% 50% / 0.2)' }}>
                <TbBolt className="w-5 h-5 text-accent" />
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Issues Resolved</p>
                <p className="text-2xl font-bold text-foreground">{issuesResolved}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card glass-card-hover border-border/20 transition-all duration-300 fade-up fade-up-delay-4">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-md bg-green-500/10 flex items-center justify-center" style={{ boxShadow: '0 0 5px hsl(120 100% 50% / 0.15)' }}>
                <RiTimeLine className="w-5 h-5 text-green-400" />
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Time Invested</p>
                <p className="text-2xl font-bold text-foreground">{timeInvested}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Middle Section - Gaps + Radar */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Priority Gaps - takes 2 cols */}
        <Card className="glass-card border-border/20 lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <RiFireLine className="w-4 h-4 text-destructive" />
              Knowledge Gaps
              {gaps.length > 0 && (
                <Badge variant="outline" className="ml-auto text-[9px] border-border/30 text-muted-foreground">{gaps.length} found</Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {gaps.length === 0 ? (
              <div className="text-center py-8">
                <TbTargetArrow className="w-8 h-8 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground/60">Run a skills assessment to identify gaps</p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-3 text-primary hover:bg-primary/5 text-xs"
                  onClick={() => onNavigate('skills')}
                >
                  Go to Skills Map <RiArrowRightLine className="w-3 h-3 ml-1" />
                </Button>
              </div>
            ) : (
              gaps.slice(0, 4).map((gap, idx) => (
                <div
                  key={idx}
                  className={cn(
                    'p-3 rounded-md bg-muted/10 transition-all hover:bg-muted/20',
                    `severity-${(gap?.severity ?? 'low').toLowerCase()}`
                  )}
                >
                  <p className="text-sm font-medium text-foreground/90">{gap?.topic ?? 'Unknown'}</p>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-[11px] text-muted-foreground">{gap?.component ?? ''}</span>
                    <SeverityBadge severity={gap?.severity ?? ''} />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Skills Radar - takes 3 cols */}
        <Card className="glass-card border-border/20 lg:col-span-3">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <RiRadarLine className="w-4 h-4 text-primary" />
              Competency Radar
            </CardTitle>
          </CardHeader>
          <CardContent>
            {components.length === 0 ? (
              <div className="text-center py-12">
                <RiRadarLine className="w-10 h-10 text-muted-foreground/20 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground/60">Complete an assessment to reveal your competency radar</p>
              </div>
            ) : (
              <SkillsRadarChart components={components} size="sm" />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Action CTAs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          onClick={() => onNavigate('learning')}
          className="glass-card glass-card-hover border-border/20 rounded-lg p-5 text-left transition-all duration-300 group"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center neon-border group-hover:glow-pulse transition-all">
              <RiCompass3Line className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">Explore Next Topic</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Dive into your highest-priority knowledge gap via Socratic discovery</p>
            </div>
            <RiArrowRightLine className="w-5 h-5 text-muted-foreground/30 group-hover:text-primary group-hover:translate-x-1 transition-all" />
          </div>
        </button>

        <button
          onClick={() => onNavigate('solver')}
          className="glass-card glass-card-hover-magenta border-border/20 rounded-lg p-5 text-left transition-all duration-300 group"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-secondary/10 flex items-center justify-center neon-border-magenta group-hover:glow-pulse transition-all">
              <RiFlashlightLine className="w-6 h-6 text-secondary" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-foreground group-hover:text-secondary transition-colors">Solve a Problem</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Get instant answers for real AI Factory deployment challenges</p>
            </div>
            <RiArrowRightLine className="w-5 h-5 text-muted-foreground/30 group-hover:text-secondary group-hover:translate-x-1 transition-all" />
          </div>
        </button>
      </div>

      {/* Agent Status Strip */}
      <div className="flex items-center gap-6 px-4 py-2.5 rounded-md bg-muted/5 border border-border/10">
        <span className="text-[9px] text-muted-foreground/50 uppercase tracking-[0.15em] font-medium">Live Agents</span>
        {AGENTS.map((agent) => (
          <div key={agent.id} className="flex items-center gap-2">
            <div className="relative">
              <span className={cn(
                'block w-1.5 h-1.5 rounded-full',
                activeAgentId === agent.id ? 'bg-primary' : 'bg-muted-foreground/20'
              )} />
              {activeAgentId === agent.id && <span className="absolute inset-0 rounded-full bg-primary status-ping" />}
            </div>
            <span className="text-[11px] text-muted-foreground/60">{agent.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
