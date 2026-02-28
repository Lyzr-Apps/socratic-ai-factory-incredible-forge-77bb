'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Switch } from '@/components/ui/switch';
import Sidebar from '@/components/nvidia/Sidebar';
import DashboardScreen from '@/components/nvidia/DashboardScreen';
import AdaptiveLearningScreen from '@/components/nvidia/AdaptiveLearningScreen';
import ProblemSolverScreen from '@/components/nvidia/ProblemSolverScreen';
import SkillsGraphScreen from '@/components/nvidia/SkillsGraphScreen';
import type { ScreenType, SkillsGraphData, SkillsUpdate } from '@/components/nvidia/types';
import { SAMPLE_SKILLS_DATA } from '@/components/nvidia/types';
import { SKILLS_DATA_KEY } from '@/components/nvidia/constants';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md glass-card rounded-lg">
            <h2 className="text-lg font-semibold mb-2 text-primary">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm hover:bg-primary/90 transition-colors"
            >
              Try again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function Page() {
  const [activeScreen, setActiveScreen] = useState<ScreenType>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null);
  const [skillsData, setSkillsData] = useState<SkillsGraphData | null>(null);
  const [sampleMode, setSampleMode] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const stored = localStorage.getItem(SKILLS_DATA_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && typeof parsed === 'object') {
          setSkillsData(parsed);
        }
      }
    } catch {
      // ignore localStorage errors
    }
  }, []);

  useEffect(() => {
    if (!mounted) return;
    if (skillsData) {
      try {
        localStorage.setItem(SKILLS_DATA_KEY, JSON.stringify(skillsData));
      } catch {
        // ignore
      }
    }
  }, [skillsData, mounted]);

  const handleSkillsUpdate = useCallback((update: SkillsUpdate) => {
    setSkillsData((prev) => {
      if (!prev) return prev;
      const newComponents = Array.isArray(prev.components)
        ? prev.components.map((comp) => {
            if (comp.name === update.component) {
              return {
                ...comp,
                mastery: update.new_mastery ?? comp.mastery,
                practical: Math.min(100, (comp.practical ?? 0) + (update.practical_change ?? 0)),
                theoretical: Math.min(100, (comp.theoretical ?? 0) + (update.theoretical_change ?? 0)),
                depth: update.depth_change != null
                  ? (typeof update.depth_change === 'string' ? update.depth_change : (typeof comp.depth === 'number' ? Math.min(100, comp.depth + update.depth_change) : update.depth_change))
                  : comp.depth,
              };
            }
            return comp;
          })
        : [];

      const totalMastery = newComponents.length > 0
        ? Math.round(newComponents.reduce((sum, c) => sum + (c.mastery ?? 0), 0) / newComponents.length)
        : prev.overall_mastery;

      return {
        ...prev,
        components: newComponents,
        overall_mastery: totalMastery,
        lessons_completed: (prev.lessons_completed ?? 0) + (update.lesson_topic ? 1 : 0),
        problems_solved: (prev.problems_solved ?? 0) + (update.problem_topic ? 1 : 0),
      };
    });
  }, []);

  const handleSkillsDataUpdate = useCallback((data: SkillsGraphData) => {
    setSkillsData(data);
  }, []);

  const displayData = sampleMode ? SAMPLE_SKILLS_DATA : skillsData;

  if (!mounted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex items-center gap-3 text-muted-foreground">
          <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          <div className="w-2 h-2 rounded-full bg-primary animate-pulse" style={{ animationDelay: '0.2s' }} />
          <div className="w-2 h-2 rounded-full bg-primary animate-pulse" style={{ animationDelay: '0.4s' }} />
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        <Sidebar
          activeScreen={activeScreen}
          onNavigate={setActiveScreen}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((p) => !p)}
          activeAgentId={activeAgentId}
        />

        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Top bar */}
          <div className="flex items-center justify-between px-4 py-2 border-b border-border/10">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground/40 uppercase tracking-wider">
                {activeScreen === 'dashboard' && 'Command Center'}
                {activeScreen === 'learning' && 'Guided Exploration'}
                {activeScreen === 'solver' && 'Problem Solver'}
                {activeScreen === 'skills' && 'Skills Map'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground/40">Demo Data</span>
              <Switch
                checked={sampleMode}
                onCheckedChange={setSampleMode}
              />
            </div>
          </div>

          {/* Main content */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {activeScreen === 'dashboard' && (
              <DashboardScreen
                skillsData={displayData}
                onNavigate={setActiveScreen}
                activeAgentId={activeAgentId}
              />
            )}
            {activeScreen === 'learning' && (
              <AdaptiveLearningScreen
                skillsData={displayData}
                onSkillsUpdate={handleSkillsUpdate}
                activeAgentId={activeAgentId}
                setActiveAgentId={setActiveAgentId}
              />
            )}
            {activeScreen === 'solver' && (
              <ProblemSolverScreen
                onSkillsUpdate={handleSkillsUpdate}
                activeAgentId={activeAgentId}
                setActiveAgentId={setActiveAgentId}
              />
            )}
            {activeScreen === 'skills' && (
              <SkillsGraphScreen
                skillsData={displayData}
                onSkillsDataUpdate={handleSkillsDataUpdate}
                activeAgentId={activeAgentId}
                setActiveAgentId={setActiveAgentId}
              />
            )}
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
}
