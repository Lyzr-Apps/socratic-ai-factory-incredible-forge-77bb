'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { RiDashboardLine, RiBookOpenLine, RiToolsLine, RiBarChartBoxLine, RiMenuLine, RiArrowLeftSLine } from 'react-icons/ri';
import { TbCpu } from 'react-icons/tb';
import type { ScreenType } from './types';

interface SidebarProps {
  activeScreen: ScreenType;
  onNavigate: (screen: ScreenType) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  activeAgentId: string | null;
}

const NAV_ITEMS: { screen: ScreenType; label: string; icon: React.ReactNode }[] = [
  { screen: 'dashboard', label: 'Dashboard', icon: <RiDashboardLine className="w-5 h-5" /> },
  { screen: 'learning', label: 'Adaptive Learning', icon: <RiBookOpenLine className="w-5 h-5" /> },
  { screen: 'solver', label: 'Problem Solver', icon: <RiToolsLine className="w-5 h-5" /> },
  { screen: 'skills', label: 'Skills Graph', icon: <RiBarChartBoxLine className="w-5 h-5" /> },
];

export default function Sidebar({ activeScreen, onNavigate, collapsed, onToggleCollapse, activeAgentId }: SidebarProps) {
  return (
    <div
      className={cn(
        'h-screen flex flex-col border-r border-border/40 transition-all duration-300 bg-card/50 backdrop-blur-lg',
        collapsed ? 'w-16' : 'w-60'
      )}
    >
      <div className="flex items-center gap-3 p-4 border-b border-border/30">
        <div className="flex items-center justify-center w-8 h-8 rounded bg-primary/20 neon-border flex-shrink-0">
          <TbCpu className="w-5 h-5 text-primary" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <h1 className="text-sm font-bold text-primary neon-glow truncate">NVIDIA AI Factory</h1>
            <p className="text-[10px] text-muted-foreground truncate">Deployment Learning Hub</p>
          </div>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleCollapse}
          className="ml-auto flex-shrink-0 h-7 w-7 text-muted-foreground hover:text-primary"
        >
          {collapsed ? <RiMenuLine className="w-4 h-4" /> : <RiArrowLeftSLine className="w-4 h-4" />}
        </Button>
      </div>

      <nav className="flex-1 py-4 px-2 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = activeScreen === item.screen;
          return (
            <button
              key={item.screen}
              onClick={() => onNavigate(item.screen)}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-all duration-200',
                isActive
                  ? 'bg-primary/15 text-primary neon-border'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
              )}
            >
              <span className={cn('flex-shrink-0', isActive && 'neon-glow')}>{item.icon}</span>
              {!collapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="p-3 mx-2 mb-3 rounded-md bg-muted/30 border border-border/20">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">Agent Status</p>
          {activeAgentId ? (
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse flex-shrink-0" />
              <span className="text-xs text-primary truncate">Processing...</span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-muted-foreground flex-shrink-0" />
              <span className="text-xs text-muted-foreground">Idle</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
