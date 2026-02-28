'use client';

import React, { useState, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { callAIAgent } from '@/lib/aiAgent';
import { RiRadarLine, RiCloseLine, RiTimeLine, RiShieldCheckLine, RiLoader4Line, RiSendPlaneLine } from 'react-icons/ri';
import { TbTargetArrow, TbBrain, TbSparkles } from 'react-icons/tb';
import { HiAcademicCap } from 'react-icons/hi2';
import type { SkillsGraphData, SkillComponent } from './types';
import SkillsRadarChart from './RadarChart';
import { SKILLS_ASSESSOR_AGENT_ID } from './constants';

interface SkillsGraphScreenProps {
  skillsData: SkillsGraphData | null;
  onSkillsDataUpdate: (data: SkillsGraphData) => void;
  activeAgentId: string | null;
  setActiveAgentId: (id: string | null) => void;
}

function parseAgentResponse(result: any) {
  let data = result?.response?.result;
  if (typeof data === 'string') {
    try { data = JSON.parse(data); } catch { data = { message: data }; }
  }
  if (data && typeof data === 'object' && data.result && typeof data.result === 'object') {
    data = data.result;
  }
  return data;
}

function MasteryBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-[11px]">
        <span className="text-muted-foreground/70">{label}</span>
        <span className="text-foreground/80 font-medium">{value}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-muted/20 overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all duration-700', color)}
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
    </div>
  );
}

function depthToNumber(depth: number | string | undefined): number {
  if (typeof depth === 'number') return depth;
  if (typeof depth === 'string') {
    const map: Record<string, number> = { beginner: 25, intermediate: 55, advanced: 85 };
    return map[depth.toLowerCase()] ?? 0;
  }
  return 0;
}

function depthLabel(depth: number | string | undefined): string {
  if (typeof depth === 'string') return depth.charAt(0).toUpperCase() + depth.slice(1);
  if (typeof depth === 'number') {
    if (depth >= 70) return 'Advanced';
    if (depth >= 40) return 'Intermediate';
    return 'Beginner';
  }
  return 'Unknown';
}

function ComponentCard({ component }: { component: SkillComponent }) {
  return (
    <div className="space-y-3 py-2">
      <div className="grid grid-cols-2 gap-3">
        <MasteryBar label="Overall Mastery" value={component?.mastery ?? 0} color="bg-primary" />
        <MasteryBar label={`Depth (${depthLabel(component?.depth)})`} value={depthToNumber(component?.depth)} color="bg-primary/70" />
        <MasteryBar label="Practical" value={component?.practical ?? 0} color="bg-secondary" />
        <MasteryBar label="Theoretical" value={component?.theoretical ?? 0} color="bg-accent" />
      </div>

      <div className="flex items-center gap-4 pt-1">
        <div className="flex items-center gap-1.5">
          <TbTargetArrow className="w-3 h-3 text-muted-foreground/50" />
          <span className="text-[11px] text-muted-foreground/60">Confidence: <span className="text-foreground/70">{component?.confidence ?? 0}%</span></span>
        </div>
        <div className="flex items-center gap-1.5">
          <RiTimeLine className="w-3 h-3 text-muted-foreground/50" />
          <span className="text-[11px] text-muted-foreground/60">Time: <span className="text-foreground/70">{component?.time_invested ?? '0m'}</span></span>
        </div>
        <div className="flex items-center gap-1.5">
          {component?.prerequisites_met ? (
            <>
              <RiShieldCheckLine className="w-3 h-3 text-green-400/80" />
              <span className="text-[11px] text-green-400/80">Prerequisites met</span>
            </>
          ) : (
            <>
              <RiCloseLine className="w-3 h-3 text-destructive/70" />
              <span className="text-[11px] text-destructive/70">Prerequisites needed</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SkillsGraphScreen({
  skillsData,
  onSkillsDataUpdate,
  activeAgentId,
  setActiveAgentId,
}: SkillsGraphScreenProps) {
  const [loading, setLoading] = useState(false);
  const [assessmentStep, setAssessmentStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [conversationMessages, setConversationMessages] = useState<string[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<string | null>(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [sessionId] = useState(() => crypto.randomUUID());

  const components = Array.isArray(skillsData?.components) ? skillsData.components : [];

  const startAssessment = useCallback(async () => {
    setLoading(true);
    setError(null);
    setAssessmentStep(1);
    setActiveAgentId(SKILLS_ASSESSOR_AGENT_ID);

    try {
      const result = await callAIAgent(
        'I want to assess my NVIDIA AI Factory deployment skills. Please start the assessment.',
        SKILLS_ASSESSOR_AGENT_ID,
        { session_id: sessionId }
      );

      if (result.success) {
        const parsed = parseAgentResponse(result);
        const msg = parsed?.message ?? 'Assessment started. Please answer the following questions.';
        const graph = parsed?.skills_graph ?? null;
        const complete = parsed?.assessment_complete ?? false;

        setCurrentQuestion(msg);
        setConversationMessages([msg]);

        if (graph) {
          onSkillsDataUpdate(graph);
        }
        if (complete && graph) {
          setCurrentQuestion(null);
          setAssessmentStep(0);
        }
      } else {
        setError(result.error ?? 'Unable to reach the Skills Assessor');
      }
    } catch {
      setError('Unable to reach NVIDIA sources -- please retry');
    } finally {
      setLoading(false);
      setActiveAgentId(null);
    }
  }, [sessionId, setActiveAgentId, onSkillsDataUpdate]);

  const submitAnswer = useCallback(async () => {
    if (!userAnswer.trim() || loading) return;
    setLoading(true);
    setError(null);
    setActiveAgentId(SKILLS_ASSESSOR_AGENT_ID);

    const answer = userAnswer.trim();
    setUserAnswer('');
    setConversationMessages((prev) => [...prev, `You: ${answer}`]);
    setAssessmentStep((prev) => prev + 1);

    try {
      const result = await callAIAgent(answer, SKILLS_ASSESSOR_AGENT_ID, { session_id: sessionId });

      if (result.success) {
        const parsed = parseAgentResponse(result);
        const msg = parsed?.message ?? '';
        const graph = parsed?.skills_graph ?? null;
        const complete = parsed?.assessment_complete ?? false;

        setConversationMessages((prev) => [...prev, msg]);

        if (graph) {
          onSkillsDataUpdate(graph);
        }
        if (complete) {
          setCurrentQuestion(null);
          setAssessmentStep(0);
        } else {
          setCurrentQuestion(msg);
        }
      } else {
        setError(result.error ?? 'Unable to reach the Skills Assessor');
      }
    } catch {
      setError('Unable to reach NVIDIA sources -- please retry');
    } finally {
      setLoading(false);
      setActiveAgentId(null);
    }
  }, [userAnswer, loading, sessionId, setActiveAgentId, onSkillsDataUpdate]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitAnswer();
    }
  };

  // Empty state - no data and no active assessment
  if (!skillsData && !currentQuestion) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 hex-pattern">
        <Card className="glass-card border-border/20 max-w-lg w-full relative overflow-hidden">
          <div className="absolute inset-0 shimmer opacity-30" />
          <CardContent className="p-10 text-center relative z-10">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6 neon-border">
              <HiAcademicCap className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-xl font-bold text-foreground mb-3">Map Your Competency</h3>
            <p className="text-sm text-muted-foreground/70 mb-6 leading-relaxed">
              The Skills Assessor will evaluate your knowledge across NVIDIA AI Factory deployment components -- DGX Systems, Networking, Orchestration, Base Command Manager, Storage, Security, and Software Stack.
            </p>
            {error && (
              <div className="mb-4 p-3 rounded bg-destructive/5 border border-destructive/20 text-sm text-destructive/80">
                {error}
              </div>
            )}
            <Button
              onClick={startAssessment}
              disabled={loading}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90 h-10"
            >
              {loading ? (
                <><RiLoader4Line className="w-4 h-4 mr-2 animate-spin" /> Starting Assessment...</>
              ) : (
                <><TbBrain className="w-4 h-4 mr-2" /> Begin Assessment</>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Assessment in progress
  if (currentQuestion) {
    return (
      <div className="flex-1 flex flex-col p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center neon-border">
            <TbBrain className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">Skills Assessment</h2>
            <p className="text-[11px] text-muted-foreground">Step {assessmentStep} -- Respond to map your competency</p>
          </div>
          <div className="ml-auto">
            <Badge variant="outline" className="text-[9px] border-primary/20 text-primary">
              <div className="w-1.5 h-1.5 rounded-full bg-primary mr-1.5 animate-pulse" />
              Assessing
            </Badge>
          </div>
        </div>

        <ScrollArea className="flex-1 mb-4">
          <div className="space-y-2.5 max-w-2xl">
            {conversationMessages.map((msg, idx) => {
              const isUser = msg.startsWith('You: ');
              return (
                <div key={idx} className={cn('flex msg-animate', isUser ? 'justify-end' : 'justify-start')}>
                  <div className={cn(
                    'max-w-[85%] rounded-lg px-4 py-3 text-sm',
                    isUser
                      ? 'bg-primary/10 border border-primary/20'
                      : 'glass-card border-border/10'
                  )}>
                    {isUser ? msg.slice(5) : msg}
                  </div>
                </div>
              );
            })}
            {loading && (
              <div className="flex justify-start">
                <div className="glass-card border-border/10 rounded-lg px-4 py-3 flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary typing-dot" />
                  <div className="w-1.5 h-1.5 rounded-full bg-primary typing-dot" />
                  <div className="w-1.5 h-1.5 rounded-full bg-primary typing-dot" />
                  <span className="text-[10px] text-muted-foreground/50 ml-2">evaluating...</span>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {error && (
          <div className="mb-3 p-3 rounded bg-destructive/5 border border-destructive/20 text-sm text-destructive/80 text-center">
            {error}
            <Button
              variant="ghost"
              size="sm"
              className="ml-3 text-destructive hover:bg-destructive/5 text-xs"
              onClick={() => setError(null)}
            >
              Dismiss
            </Button>
          </div>
        )}

        <div className="flex items-end gap-2 max-w-2xl">
          <textarea
            value={userAnswer}
            onChange={(e) => setUserAnswer(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your answer..."
            className="flex-1 resize-none rounded-md border border-border/20 bg-input/50 px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-1 focus:ring-primary/50 min-h-[42px] max-h-[120px] transition-colors"
            rows={1}
            disabled={loading}
          />
          <Button
            onClick={submitAnswer}
            disabled={!userAnswer.trim() || loading}
            size="icon"
            className="bg-primary text-primary-foreground hover:bg-primary/90 h-[42px] w-[42px]"
          >
            {loading ? <RiLoader4Line className="w-4 h-4 animate-spin" /> : <RiSendPlaneLine className="w-4 h-4" />}
          </Button>
        </div>
      </div>
    );
  }

  // Skills graph view
  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6 hex-pattern">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center neon-border">
            <RiRadarLine className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Skills Map</h2>
            <p className="text-[11px] text-muted-foreground">Your NVIDIA AI Factory deployment competency</p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={startAssessment}
          disabled={loading}
          className="border-primary/20 text-primary hover:bg-primary/5 text-xs"
        >
          {loading ? (
            <><RiLoader4Line className="w-3.5 h-3.5 mr-1 animate-spin" /> Assessing...</>
          ) : (
            <><TbBrain className="w-3.5 h-3.5 mr-1" /> Re-assess Skills</>
          )}
        </Button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="glass-card border-border/20">
          <CardContent className="p-3 text-center">
            <p className="text-[9px] text-muted-foreground/50 uppercase tracking-wider">Mastery</p>
            <p className="text-xl font-bold text-primary neon-glow">{skillsData?.overall_mastery ?? 0}%</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-border/20">
          <CardContent className="p-3 text-center">
            <p className="text-[9px] text-muted-foreground/50 uppercase tracking-wider">Topics Explored</p>
            <p className="text-xl font-bold text-secondary">{skillsData?.lessons_completed ?? 0}</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-border/20">
          <CardContent className="p-3 text-center">
            <p className="text-[9px] text-muted-foreground/50 uppercase tracking-wider">Issues Resolved</p>
            <p className="text-xl font-bold text-accent">{skillsData?.problems_solved ?? 0}</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-border/20">
          <CardContent className="p-3 text-center">
            <p className="text-[9px] text-muted-foreground/50 uppercase tracking-wider">Time</p>
            <p className="text-xl font-bold text-green-400">{skillsData?.total_time_invested ?? '0h'}</p>
          </CardContent>
        </Card>
      </div>

      {/* Radar Chart */}
      <Card className="glass-card border-border/20">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <RiRadarLine className="w-4 h-4 text-primary" />
            Competency Radar
            <div className="ml-auto flex items-center gap-4 text-[10px] text-muted-foreground/50">
              <span className="flex items-center gap-1.5"><span className="w-4 h-[2px] bg-primary inline-block rounded" /> Mastery</span>
              <span className="flex items-center gap-1.5"><span className="w-4 h-[2px] bg-secondary inline-block rounded" style={{ borderBottom: '1px dashed' }} /> Practical</span>
              <span className="flex items-center gap-1.5"><span className="w-4 h-[2px] bg-accent inline-block rounded" style={{ borderBottom: '1px dotted' }} /> Theoretical</span>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <SkillsRadarChart components={components} size="lg" />
        </CardContent>
      </Card>

      {/* Component Details */}
      <Card className="glass-card border-border/20">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Component Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          {components.length === 0 ? (
            <p className="text-sm text-muted-foreground/50 text-center py-6">Complete an assessment to see component details</p>
          ) : (
            <Accordion type="single" collapsible className="w-full">
              {components.map((comp, idx) => (
                <AccordionItem key={idx} value={`comp-${idx}`} className="border-border/10">
                  <AccordionTrigger className="hover:no-underline py-3">
                    <div className="flex items-center gap-3 flex-1">
                      <span className="text-sm font-medium text-foreground/90">{comp?.name ?? 'Unknown'}</span>
                      <Badge
                        variant="outline"
                        className={cn(
                          'text-[9px] ml-auto mr-4 px-1.5 py-0 h-4',
                          (comp?.mastery ?? 0) >= 70 ? 'border-green-400/30 text-green-400' :
                          (comp?.mastery ?? 0) >= 40 ? 'border-yellow-400/30 text-yellow-400' :
                          'border-red-400/30 text-red-400'
                        )}
                      >
                        {comp?.mastery ?? 0}%
                      </Badge>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <ComponentCard component={comp} />
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </CardContent>
      </Card>

      {error && (
        <div className="p-3 rounded bg-destructive/5 border border-destructive/20 text-sm text-destructive/80 text-center">
          {error}
        </div>
      )}
    </div>
  );
}
