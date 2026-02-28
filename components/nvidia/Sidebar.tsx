'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { RiDashboardLine, RiCompass3Line, RiFlashlightLine, RiRadarLine, RiMenuLine, RiArrowLeftSLine } from 'react-icons/ri';
import { TbCpu } from 'react-icons/tb';
import type { ScreenType } from './types';
import { AGENTS } from './constants';

interface SidebarProps {
  activeScreen: ScreenType;
  onNavigate: (screen: ScreenType) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  activeAgentId: string | null;
}

const NAV_ITEMS: { screen: ScreenType; label: string; icon: React.ReactNode; accent: string }[] = [
  { screen: 'dashboard', label: 'Command Center', icon: <RiDashboardLine className="w-5 h-5" />, accent: 'primary' },
  { screen: 'learning', label: 'Guided Exploration', icon: <RiCompass3Line className="w-5 h-5" />, accent: 'primary' },
  { screen: 'solver', label: 'Problem Solver', icon: <RiFlashlightLine className="w-5 h-5" />, accent: 'secondary' },
  { screen: 'skills', label: 'Skills Map', icon: <RiRadarLine className="w-5 h-5" />, accent: 'primary' },
];

export default function Sidebar({ activeScreen, onNavigate, collapsed, onToggleCollapse, activeAgentId }: SidebarProps) {
  return (
    <div
      className={cn(
        'h-screen flex flex-col border-r border-border/20 transition-all duration-300 relative',
        collapsed ? 'w-[60px]' : 'w-56'
      )}
      style={{ background: 'linear-gradient(180deg, hsl(260 30% 8%) 0%, hsl(260 25% 6%) 100%)' }}
    >
      {/* Brand */}
      <div className="flex items-center gap-2.5 p-3 border-b border-border/15">
        <div className="flex items-center justify-center w-9 h-9 rounded-md bg-primary/10 neon-border flex-shrink-0 relative overflow-hidden">
          <TbCpu className="w-5 h-5 text-primary relative z-10" />
          <div className="absolute inset-0 shimmer" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <h1 className="text-[13px] font-bold text-primary tracking-wide">NVIDIA AI FACTORY</h1>
            <p className="text-[10px] text-muted-foreground/70 tracking-wider uppercase">Deployment Hub</p>
          </div>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleCollapse}
          className="ml-auto flex-shrink-0 h-7 w-7 text-muted-foreground/60 hover:text-primary hover:bg-primary/5"
        >
          {collapsed ? <RiMenuLine className="w-4 h-4" /> : <RiArrowLeftSLine className="w-4 h-4" />}
        </Button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-3 px-2 space-y-0.5">
        {!collapsed && (
          <p className="px-2.5 pb-2 text-[9px] text-muted-foreground/50 uppercase tracking-[0.15em] font-medium">Navigation</p>
        )}
        {NAV_ITEMS.map((item) => {
          const isActive = activeScreen === item.screen;
          return (
            <button
              key={item.screen}
              onClick={() => onNavigate(item.screen)}
              className={cn(
                'w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] transition-all duration-200 group relative',
                isActive
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground/70 hover:text-foreground hover:bg-white/[0.03]'
              )}
            >
              {isActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[2px] h-4 rounded-r bg-primary" />
              )}
              <span className={cn('flex-shrink-0 transition-all', isActive && 'drop-shadow-[0_0_6px_hsl(180,100%,50%)]')}>{item.icon}</span>
              {!collapsed && <span className="truncate font-medium">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Agent Status */}
      {!collapsed && (
        <div className="px-3 pb-3 space-y-1.5">
          <p className="px-1 text-[9px] text-muted-foreground/50 uppercase tracking-[0.15em] font-medium">Agents</p>
          {AGENTS.map((agent) => {
            const isActive = activeAgentId === agent.id;
            return (
              <div key={agent.id} className="flex items-center gap-2 px-1 py-1">
                <div className="relative">
                  <span className={cn(
                    'block w-1.5 h-1.5 rounded-full flex-shrink-0',
                    isActive ? 'bg-primary' : 'bg-muted-foreground/30'
                  )} />
                  {isActive && <span className="absolute inset-0 rounded-full bg-primary status-ping" />}
                </div>
                <span className={cn(
                  'text-[11px] truncate',
                  isActive ? 'text-primary' : 'text-muted-foreground/50'
                )}>
                  {agent.name}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
