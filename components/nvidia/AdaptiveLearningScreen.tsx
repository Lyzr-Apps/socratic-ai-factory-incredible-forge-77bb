'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { callAIAgent } from '@/lib/aiAgent';
import { RiSendPlaneLine, RiCompass3Line, RiLinkM, RiLightbulbLine, RiArrowRightSLine, RiArrowLeftSLine, RiCheckDoubleLine, RiRefreshLine } from 'react-icons/ri';
import { TbBrain, TbSparkles } from 'react-icons/tb';
import type { ChatMessage, SkillsGraphData, SkillsUpdate } from './types';
import { SOCRATIC_LEARNING_AGENT_ID } from './constants';

interface AdaptiveLearningScreenProps {
  skillsData: SkillsGraphData | null;
  onSkillsUpdate: (update: SkillsUpdate) => void;
  activeAgentId: string | null;
  setActiveAgentId: (id: string | null) => void;
}

function formatInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*.*?\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="font-semibold text-primary">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={i} className="px-1.5 py-0.5 text-xs bg-muted/40 rounded text-accent font-mono">{part.slice(1, -1)}</code>;
    }
    return part;
  });
}

function renderMarkdown(text: string) {
  if (!text) return null;
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-primary">{line.slice(4)}</h4>;
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>;
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm leading-relaxed">{formatInline(line.slice(2))}</li>;
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm leading-relaxed">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>;
        if (line.startsWith('```')) return null;
        if (!line.trim()) return <div key={i} className="h-1.5" />;
        return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>;
      })}
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1.5 px-4 py-3">
      <div className="w-1.5 h-1.5 rounded-full bg-primary typing-dot" />
      <div className="w-1.5 h-1.5 rounded-full bg-primary typing-dot" />
      <div className="w-1.5 h-1.5 rounded-full bg-primary typing-dot" />
      <span className="text-[10px] text-muted-foreground/50 ml-2">thinking...</span>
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
  const [sessionActive, setSessionActive] = useState(false);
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
        const sessionComplete = parsed?.lesson_complete ?? false;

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
            sessionComplete,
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
      setError('Unable to reach NVIDIA sources -- please retry');
    } finally {
      setLoading(false);
      setActiveAgentId(null);
    }
  }, [loading, sessionId, setActiveAgentId, onSkillsUpdate]);

  const handleStartSession = () => {
    setSessionActive(true);
    const gapTopic = Array.isArray(skillsData?.priority_gaps) && skillsData.priority_gaps.length > 0
      ? skillsData.priority_gaps[0]?.topic ?? ''
      : '';
    const startMsg = gapTopic
      ? `I want to understand ${gapTopic} for NVIDIA AI Factory deployment. Guide me through it.`
      : 'Help me explore NVIDIA AI Factory deployment concepts. Start with the fundamentals.';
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
      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-border/15 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center neon-border">
              <RiCompass3Line className="w-4 h-4 text-primary" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">Guided Exploration</h2>
              <p className="text-[11px] text-muted-foreground">Socratic discovery -- learn by reasoning through questions</p>
            </div>
          </div>
          {sessionActive && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setContextOpen(!contextOpen)}
              className="text-muted-foreground/60 hover:text-primary text-xs"
            >
              {contextOpen ? <RiArrowRightSLine className="w-4 h-4" /> : <RiArrowLeftSLine className="w-4 h-4" />}
              <span className="ml-1">{contextOpen ? 'Hide' : 'Show'} Context</span>
            </Button>
          )}
        </div>

        {!sessionActive ? (
          /* Empty State - Start Exploration */
          <div className="flex-1 flex items-center justify-center p-6">
            <Card className="glass-card border-border/20 max-w-md w-full relative overflow-hidden">
              <div className="absolute inset-0 shimmer opacity-50" />
              <CardContent className="p-8 text-center relative z-10">
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-5 neon-border">
                  <TbBrain className="w-7 h-7 text-primary" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">Ready to Explore?</h3>
                <p className="text-sm text-muted-foreground/80 mb-6 leading-relaxed">
                  Your AI tutor will guide you through NVIDIA AI Factory concepts using Socratic questioning -- you will reason through answers rather than just read them.
                </p>
                {Array.isArray(skillsData?.priority_gaps) && skillsData.priority_gaps.length > 0 && (
                  <div className="mb-5 p-3 rounded-md bg-primary/5 border border-primary/10 text-left">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Suggested focus area</p>
                    <p className="text-sm text-primary font-medium">{skillsData.priority_gaps[0]?.topic ?? 'General Deployment'}</p>
                  </div>
                )}
                <Button
                  onClick={handleStartSession}
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90 h-10"
                >
                  <TbSparkles className="w-4 h-4 mr-2" />
                  Start Exploring
                </Button>
              </CardContent>
            </Card>
          </div>
        ) : (
          <>
            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn('flex msg-animate', msg.role === 'user' ? 'justify-end' : 'justify-start')}
                >
                  <div className={cn(
                    'max-w-[78%] rounded-lg px-4 py-3',
                    msg.role === 'user'
                      ? 'bg-primary/10 border border-primary/20 text-foreground'
                      : 'glass-card border-border/10'
                  )}>
                    {msg.role === 'assistant' ? renderMarkdown(msg.content) : (
                      <p className="text-sm">{msg.content}</p>
                    )}
                    {msg.metadata?.skillsUpdate && (
                      <div className="mt-2.5 pt-2 border-t border-border/10 flex items-center gap-2">
                        <TbSparkles className="w-3 h-3 text-accent" />
                        <span className="text-[10px] text-accent">
                          +{msg.metadata.skillsUpdate.mastery_change ?? 0}% {msg.metadata.skillsUpdate.component ?? ''}
                        </span>
                      </div>
                    )}
                    {msg.metadata?.sessionComplete && (
                      <div className="mt-2.5 pt-2 border-t border-border/10 flex items-center gap-2">
                        <RiCheckDoubleLine className="w-3.5 h-3.5 text-green-400" />
                        <span className="text-[10px] text-green-400 font-medium">Topic exploration complete</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start msg-animate">
                  <div className="glass-card border-border/10 rounded-lg">
                    <TypingIndicator />
                  </div>
                </div>
              )}
              {error && (
                <div className="flex justify-center msg-animate">
                  <div className="bg-destructive/5 border border-destructive/20 rounded-lg px-4 py-3 text-center max-w-sm">
                    <p className="text-sm text-destructive/80">{error}</p>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mt-2 text-destructive hover:bg-destructive/5 text-xs"
                      onClick={() => {
                        setError(null);
                        const lastUser = [...messages].reverse().find(m => m.role === 'user');
                        if (lastUser) sendMessage(lastUser.content);
                      }}
                    >
                      <RiRefreshLine className="w-3 h-3 mr-1" /> Retry
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="p-4 border-t border-border/15">
              <div className="flex items-end gap-2">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Share your thoughts or ask a question..."
                  className="flex-1 resize-none rounded-md border border-border/20 bg-input/50 px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/30 min-h-[42px] max-h-[120px] transition-colors"
                  rows={1}
                  disabled={loading}
                />
                <Button
                  onClick={() => sendMessage(input)}
                  disabled={!input.trim() || loading}
                  size="icon"
                  className="bg-primary text-primary-foreground hover:bg-primary/90 h-[42px] w-[42px] flex-shrink-0"
                >
                  <RiSendPlaneLine className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Context Panel */}
      {contextOpen && sessionActive && (
        <div className="w-56 border-l border-border/15 flex flex-col" style={{ background: 'hsl(260 25% 8% / 0.5)' }}>
          <div className="p-3 border-b border-border/15">
            <h3 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <RiLightbulbLine className="w-3.5 h-3.5 text-accent" />
              Session Context
            </h3>
          </div>
          <ScrollArea className="flex-1 p-3">
            <div className="space-y-4">
              <div>
                <p className="text-[9px] text-muted-foreground/50 uppercase tracking-[0.15em] mb-1.5">Active Topic</p>
                {currentTopic ? (
                  <Badge variant="outline" className="border-primary/20 text-primary text-[11px] font-normal">
                    {currentTopic}
                  </Badge>
                ) : (
                  <p className="text-[11px] text-muted-foreground/40">Awaiting first response...</p>
                )}
              </div>

              <div>
                <p className="text-[9px] text-muted-foreground/50 uppercase tracking-[0.15em] mb-1.5">Focus Area</p>
                {learningObjective ? (
                  <p className="text-[11px] text-foreground/60 leading-relaxed">{learningObjective}</p>
                ) : (
                  <p className="text-[11px] text-muted-foreground/40">Will appear after exploration begins</p>
                )}
              </div>

              <div>
                <p className="text-[9px] text-muted-foreground/50 uppercase tracking-[0.15em] mb-1.5">NVIDIA Sources</p>
                {sources.length > 0 ? (
                  <div className="space-y-1">
                    {sources.map((src, idx) => (
                      <div key={idx} className="flex items-start gap-1 text-[11px] text-primary/60">
                        <RiLinkM className="w-3 h-3 mt-0.5 flex-shrink-0" />
                        <span className="break-words leading-relaxed">{src}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-muted-foreground/40">No sources cited yet</p>
                )}
              </div>

              <div className="pt-2 border-t border-border/10">
                <p className="text-[9px] text-muted-foreground/50 uppercase tracking-[0.15em] mb-1.5">Session</p>
                <p className="text-[11px] text-muted-foreground/50">{messages.length} exchanges</p>
              </div>
            </div>
          </ScrollArea>
        </div>
      )}
    </div>
  );
}
