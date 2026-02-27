'use client';

import React, { useState, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { callAIAgent } from '@/lib/aiAgent';
import { RiBarChartBoxLine, RiCheckboxCircleLine, RiCloseLine, RiTimeLine, RiShieldCheckLine, RiLoader4Line } from 'react-icons/ri';
import { TbTargetArrow, TbBrain } from 'react-icons/tb';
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
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="text-foreground">{value}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-muted/30 overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all duration-500', color)}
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
          <TbTargetArrow className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">Confidence: <span className="text-foreground">{component?.confidence ?? 0}%</span></span>
        </div>
        <div className="flex items-center gap-1.5">
          <RiTimeLine className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">Time: <span className="text-foreground">{component?.time_invested ?? '0m'}</span></span>
        </div>
        <div className="flex items-center gap-1.5">
          {component?.prerequisites_met ? (
            <>
              <RiShieldCheckLine className="w-3.5 h-3.5 text-green-400" />
              <span className="text-xs text-green-400">Prerequisites met</span>
            </>
          ) : (
            <>
              <RiCloseLine className="w-3.5 h-3.5 text-destructive" />
              <span className="text-xs text-destructive">Prerequisites needed</span>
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
      setError('Unable to reach NVIDIA sources - please retry');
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
      setError('Unable to reach NVIDIA sources - please retry');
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

  if (!skillsData && !currentQuestion) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <Card className="glass-card border-border/30 max-w-lg w-full">
          <CardContent className="p-10 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/15 flex items-center justify-center mx-auto mb-6 neon-border">
              <HiAcademicCap className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-xl font-bold text-foreground mb-3">Take Your First Skills Assessment</h3>
            <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
              The Skills Assessor will evaluate your knowledge across NVIDIA AI Factory deployment components including GPU infrastructure, container orchestration, model deployment, inference optimization, monitoring, and security.
            </p>
            {error && (
              <div className="mb-4 p-3 rounded bg-destructive/10 border border-destructive/30 text-sm text-destructive">
                {error}
              </div>
            )}
            <Button
              onClick={startAssessment}
              disabled={loading}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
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

  if (currentQuestion) {
    return (
      <div className="flex-1 flex flex-col p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-8 h-8 rounded bg-primary/15 flex items-center justify-center neon-border">
            <TbBrain className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Skills Assessment</h2>
            <p className="text-xs text-muted-foreground">Step {assessmentStep} -- Answer the questions to evaluate your knowledge</p>
          </div>
        </div>

        <ScrollArea className="flex-1 mb-4">
          <div className="space-y-3 max-w-2xl">
            {conversationMessages.map((msg, idx) => {
              const isUser = msg.startsWith('You: ');
              return (
                <div key={idx} className={cn('flex', isUser ? 'justify-end' : 'justify-start')}>
                  <div className={cn(
                    'max-w-[85%] rounded-lg px-4 py-3 text-sm',
                    isUser
                      ? 'bg-primary/20 border border-primary/30'
                      : 'glass-card border-border/20'
                  )}>
                    {isUser ? msg.slice(5) : msg}
                  </div>
                </div>
              );
            })}
            {loading && (
              <div className="flex justify-start">
                <div className="glass-card border-border/20 rounded-lg px-4 py-3 flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-primary typing-dot" />
                  <div className="w-2 h-2 rounded-full bg-primary typing-dot" />
                  <div className="w-2 h-2 rounded-full bg-primary typing-dot" />
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {error && (
          <div className="mb-3 p-3 rounded bg-destructive/10 border border-destructive/30 text-sm text-destructive text-center">
            {error}
            <Button
              variant="outline"
              size="sm"
              className="ml-3 border-destructive/40 text-destructive hover:bg-destructive/10"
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
            className="flex-1 resize-none rounded-md border border-border/40 bg-input px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary min-h-[42px] max-h-[120px]"
            rows={1}
            disabled={loading}
          />
          <Button
            onClick={submitAnswer}
            disabled={!userAnswer.trim() || loading}
            size="icon"
            className="bg-primary text-primary-foreground hover:bg-primary/90 h-[42px] w-[42px]"
          >
            {loading ? <RiLoader4Line className="w-4 h-4 animate-spin" /> : <RiCheckboxCircleLine className="w-4 h-4" />}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-primary/15 flex items-center justify-center neon-border">
            <RiBarChartBoxLine className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Skills Graph</h2>
            <p className="text-xs text-muted-foreground">Your NVIDIA AI Factory deployment competency map</p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={startAssessment}
          disabled={loading}
          className="border-primary/40 text-primary hover:bg-primary/10"
        >
          {loading ? (
            <><RiLoader4Line className="w-3.5 h-3.5 mr-1 animate-spin" /> Assessing...</>
          ) : (
            <><TbBrain className="w-3.5 h-3.5 mr-1" /> Re-assess Skills</>
          )}
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card className="glass-card border-border/30">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Mastery</p>
            <p className="text-2xl font-bold text-primary neon-glow">{skillsData?.overall_mastery ?? 0}%</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-border/30">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Lessons</p>
            <p className="text-2xl font-bold text-secondary neon-glow-magenta">{skillsData?.lessons_completed ?? 0}</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-border/30">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Problems</p>
            <p className="text-2xl font-bold text-accent">{skillsData?.problems_solved ?? 0}</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-border/30">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Time</p>
            <p className="text-2xl font-bold text-green-400">{skillsData?.total_time_invested ?? '0h'}</p>
          </CardContent>
        </Card>
      </div>

      <Card className="glass-card border-border/30">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <RiBarChartBoxLine className="w-4 h-4 text-primary" />
            Competency Radar
            <div className="ml-auto flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-primary inline-block rounded" /> Mastery</span>
              <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-secondary inline-block rounded" style={{ borderBottom: '1px dashed' }} /> Practical</span>
              <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-accent inline-block rounded" style={{ borderBottom: '1px dotted' }} /> Theoretical</span>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <SkillsRadarChart components={components} size="lg" />
        </CardContent>
      </Card>

      <Card className="glass-card border-border/30">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">Component Details</CardTitle>
        </CardHeader>
        <CardContent>
          {components.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">Complete an assessment to see component details</p>
          ) : (
            <Accordion type="single" collapsible className="w-full">
              {components.map((comp, idx) => (
                <AccordionItem key={idx} value={`comp-${idx}`} className="border-border/20">
                  <AccordionTrigger className="hover:no-underline py-3">
                    <div className="flex items-center gap-3 flex-1">
                      <span className="text-sm font-medium text-foreground">{comp?.name ?? 'Unknown'}</span>
                      <Badge
                        variant="outline"
                        className={cn(
                          'text-[10px] ml-auto mr-4',
                          (comp?.mastery ?? 0) >= 70 ? 'border-green-400/50 text-green-400' :
                          (comp?.mastery ?? 0) >= 50 ? 'border-yellow-400/50 text-yellow-400' :
                          'border-red-400/50 text-red-400'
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
        <div className="p-3 rounded bg-destructive/10 border border-destructive/30 text-sm text-destructive text-center">
          {error}
        </div>
      )}
    </div>
  );
}
