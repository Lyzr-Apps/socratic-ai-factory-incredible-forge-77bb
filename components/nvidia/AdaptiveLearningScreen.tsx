'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { callAIAgent } from '@/lib/aiAgent';
import { RiSendPlaneLine, RiBookOpenLine, RiLinkM, RiLightbulbLine, RiArrowRightSLine, RiArrowLeftSLine } from 'react-icons/ri';
import { TbBrain } from 'react-icons/tb';
import { HiAcademicCap } from 'react-icons/hi2';
import type { ChatMessage, SkillsGraphData, SkillsUpdate } from './types';
import { SOCRATIC_LEARNING_AGENT_ID } from './constants';

interface AdaptiveLearningScreenProps {
  skillsData: SkillsGraphData | null;
  onSkillsUpdate: (update: SkillsUpdate) => void;
  activeAgentId: string | null;
  setActiveAgentId: (id: string | null) => void;
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g);
  if (parts.length === 1) return text;
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold text-primary">{part}</strong> : part
  );
}

function renderMarkdown(text: string) {
  if (!text) return null;
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-primary">{line.slice(4)}</h4>;
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>;
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>;
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>;
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>;
        if (!line.trim()) return <div key={i} className="h-1" />;
        return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>;
      })}
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1.5 px-4 py-3">
      <div className="w-2 h-2 rounded-full bg-primary typing-dot" />
      <div className="w-2 h-2 rounded-full bg-primary typing-dot" />
      <div className="w-2 h-2 rounded-full bg-primary typing-dot" />
    </div>
  );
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

export default function AdaptiveLearningScreen({
  skillsData,
  onSkillsUpdate,
  activeAgentId,
  setActiveAgentId,
}: AdaptiveLearningScreenProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(() => crypto.randomUUID());
  const [contextOpen, setContextOpen] = useState(true);
  const [currentTopic, setCurrentTopic] = useState<string | null>(null);
  const [learningObjective, setLearningObjective] = useState<string | null>(null);
  const [sources, setSources] = useState<string[]>([]);
  const [lessonStarted, setLessonStarted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const sendMessage = useCallback(async (userMsg: string) => {
    if (!userMsg.trim() || loading) return;
    setError(null);

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: userMsg.trim(),
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);
    setActiveAgentId(SOCRATIC_LEARNING_AGENT_ID);

    try {
      const result = await callAIAgent(userMsg.trim(), SOCRATIC_LEARNING_AGENT_ID, { session_id: sessionId });

      if (result.success) {
        const parsed = parseAgentResponse(result);
        const agentMessage = parsed?.message ?? '';
        const topic = parsed?.current_topic ?? null;
        const objective = parsed?.learning_objective ?? null;
        const citedSources = Array.isArray(parsed?.sources_cited) ? parsed.sources_cited : [];
        const skillsUpd = parsed?.skills_update ?? null;
        const lessonComplete = parsed?.lesson_complete ?? false;

        if (topic) setCurrentTopic(topic);
        if (objective) setLearningObjective(objective);
        if (citedSources.length > 0) setSources(citedSources);

        const assistantMsg: ChatMessage = {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: agentMessage,
          timestamp: new Date(),
          metadata: {
            sources: citedSources,
            currentTopic: topic ?? undefined,
            learningObjective: objective ?? undefined,
            skillsUpdate: skillsUpd,
            lessonComplete,
          },
        };
        setMessages((prev) => [...prev, assistantMsg]);

        if (skillsUpd) {
          onSkillsUpdate(skillsUpd);
        }
      } else {
        setError(result.error ?? 'Unable to reach NVIDIA sources');
      }
    } catch {
      setError('Unable to reach NVIDIA sources - please retry');
    } finally {
      setLoading(false);
      setActiveAgentId(null);
    }
  }, [loading, sessionId, setActiveAgentId, onSkillsUpdate]);

  const handleStartLesson = () => {
    setLessonStarted(true);
    const gapTopic = Array.isArray(skillsData?.priority_gaps) && skillsData.priority_gaps.length > 0
      ? skillsData.priority_gaps[0]?.topic ?? ''
      : '';
    const startMsg = gapTopic
      ? `I want to learn about ${gapTopic} for NVIDIA AI Factory deployment.`
      : 'Start a lesson on NVIDIA AI Factory deployment best practices.';
    sendMessage(startMsg);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <div className="flex-1 flex overflow-hidden">
      <div className="flex-1 flex flex-col">
        <div className="p-4 border-b border-border/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-primary/15 flex items-center justify-center neon-border">
              <TbBrain className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Adaptive Learning</h2>
              <p className="text-xs text-muted-foreground">Socratic method -- guided discovery through questions</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setContextOpen(!contextOpen)}
            className="text-muted-foreground hover:text-primary"
          >
            {contextOpen ? <RiArrowRightSLine className="w-4 h-4" /> : <RiArrowLeftSLine className="w-4 h-4" />}
            <span className="ml-1 text-xs">{contextOpen ? 'Hide' : 'Show'} Context</span>
          </Button>
        </div>

        {!lessonStarted ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <Card className="glass-card border-border/30 max-w-md w-full">
              <CardContent className="p-8 text-center">
                <HiAcademicCap className="w-12 h-12 text-primary mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">Ready to Learn?</h3>
                <p className="text-sm text-muted-foreground mb-6">
                  Start an adaptive lesson on NVIDIA AI Factory deployment. The Socratic tutor will guide you through concepts with targeted questions.
                </p>
                {Array.isArray(skillsData?.priority_gaps) && skillsData.priority_gaps.length > 0 && (
                  <div className="mb-4 p-3 rounded bg-muted/20 border border-border/20">
                    <p className="text-xs text-muted-foreground mb-1">Suggested topic based on your gaps:</p>
                    <p className="text-sm text-primary font-medium">{skillsData.priority_gaps[0]?.topic ?? 'General Deployment'}</p>
                  </div>
                )}
                <Button
                  onClick={handleStartLesson}
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  <RiBookOpenLine className="w-4 h-4 mr-2" />
                  Start Lesson
                </Button>
              </CardContent>
            </Card>
          </div>
        ) : (
          <>
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    'flex',
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  )}
                >
                  <div
                    className={cn(
                      'max-w-[80%] rounded-lg px-4 py-3',
                      msg.role === 'user'
                        ? 'bg-primary/20 border border-primary/30 text-foreground'
                        : 'glass-card border-border/20'
                    )}
                  >
                    {msg.role === 'assistant' ? renderMarkdown(msg.content) : (
                      <p className="text-sm">{msg.content}</p>
                    )}
                    {msg.metadata?.skillsUpdate && (
                      <div className="mt-3 pt-2 border-t border-border/20">
                        <Badge variant="outline" className="text-[10px] border-primary/40 text-primary">
                          +{msg.metadata.skillsUpdate.mastery_change ?? 0}% {msg.metadata.skillsUpdate.component ?? ''}
                        </Badge>
                      </div>
                    )}
                    {msg.metadata?.lessonComplete && (
                      <div className="mt-3 pt-2 border-t border-border/20">
                        <Badge className="bg-green-500/20 text-green-400 border border-green-500/30 text-[10px]">
                          Lesson Complete
                        </Badge>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="glass-card border-border/20 rounded-lg">
                    <TypingIndicator />
                  </div>
                </div>
              )}
              {error && (
                <div className="flex justify-center">
                  <div className="bg-destructive/10 border border-destructive/30 rounded-lg px-4 py-3 text-center">
                    <p className="text-sm text-destructive">{error}</p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-2 border-destructive/40 text-destructive hover:bg-destructive/10"
                      onClick={() => { setError(null); if (messages.length > 0) { const lastUser = [...messages].reverse().find(m => m.role === 'user'); if (lastUser) sendMessage(lastUser.content); } }}
                    >
                      Retry
                    </Button>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-border/30">
              <div className="flex items-end gap-2">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type your response..."
                  className="flex-1 resize-none rounded-md border border-border/40 bg-input px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary min-h-[42px] max-h-[120px]"
                  rows={1}
                  disabled={loading}
                />
                <Button
                  onClick={() => sendMessage(input)}
                  disabled={!input.trim() || loading}
                  size="icon"
                  className="bg-primary text-primary-foreground hover:bg-primary/90 h-[42px] w-[42px]"
                >
                  <RiSendPlaneLine className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      {contextOpen && lessonStarted && (
        <div className="w-64 border-l border-border/30 flex flex-col bg-card/30">
          <div className="p-4 border-b border-border/30">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <RiLightbulbLine className="w-4 h-4 text-accent" />
              Context Panel
            </h3>
          </div>
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-4">
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1.5">Current Topic</p>
                {currentTopic ? (
                  <Badge variant="outline" className="border-primary/40 text-primary text-xs">
                    {currentTopic}
                  </Badge>
                ) : (
                  <p className="text-xs text-muted-foreground">Awaiting first response...</p>
                )}
              </div>

              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1.5">Learning Objective</p>
                {learningObjective ? (
                  <p className="text-xs text-foreground/80 leading-relaxed">{learningObjective}</p>
                ) : (
                  <p className="text-xs text-muted-foreground">Will appear after lesson starts</p>
                )}
              </div>

              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1.5">Source References</p>
                {sources.length > 0 ? (
                  <div className="space-y-1">
                    {sources.map((src, idx) => (
                      <div key={idx} className="flex items-center gap-1.5 text-xs text-primary/70">
                        <RiLinkM className="w-3 h-3 flex-shrink-0" />
                        <span className="truncate">{src}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No sources cited yet</p>
                )}
              </div>

              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1.5">Session Stats</p>
                <div className="space-y-1 text-xs text-muted-foreground">
                  <p>Messages: {messages.length}</p>
                  <p>Agent: Socratic Tutor</p>
                </div>
              </div>
            </div>
          </ScrollArea>
        </div>
      )}
    </div>
  );
}
