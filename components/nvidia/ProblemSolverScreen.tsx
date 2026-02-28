'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { callAIAgent } from '@/lib/aiAgent';
import { RiSendPlaneLine, RiFlashlightLine, RiLinkM, RiSearchEyeLine, RiArrowRightSLine, RiArrowLeftSLine, RiRefreshLine } from 'react-icons/ri';
import { TbZoomQuestion, TbBolt, TbSparkles } from 'react-icons/tb';
import type { ChatMessage, SkillsUpdate } from './types';
import { JIT_ASSISTANT_AGENT_ID } from './constants';

interface ProblemSolverScreenProps {
  onSkillsUpdate: (update: SkillsUpdate) => void;
  activeAgentId: string | null;
  setActiveAgentId: (id: string | null) => void;
}

function formatInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*.*?\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="font-semibold text-secondary">{part.slice(2, -2)}</strong>;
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
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-secondary">{line.slice(4)}</h4>;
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
      <div className="w-1.5 h-1.5 rounded-full bg-secondary typing-dot" />
      <div className="w-1.5 h-1.5 rounded-full bg-secondary typing-dot" />
      <div className="w-1.5 h-1.5 rounded-full bg-secondary typing-dot" />
      <span className="text-[10px] text-muted-foreground/50 ml-2">analyzing...</span>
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

const QUICK_PROMPTS = [
  { text: 'Triton model loading fails with OOM error', icon: <TbBolt className="w-3 h-3" /> },
  { text: 'GPU not detected in Kubernetes pod', icon: <TbBolt className="w-3 h-3" /> },
  { text: 'InfiniBand link flapping between DGX nodes', icon: <TbBolt className="w-3 h-3" /> },
  { text: 'Base Command Manager node provisioning stuck', icon: <TbBolt className="w-3 h-3" /> },
];

export default function ProblemSolverScreen({
  onSkillsUpdate,
  activeAgentId,
  setActiveAgentId,
}: ProblemSolverScreenProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(() => crypto.randomUUID());
  const [sourcesOpen, setSourcesOpen] = useState(true);
  const [allSources, setAllSources] = useState<string[]>([]);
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
    setActiveAgentId(JIT_ASSISTANT_AGENT_ID);

    try {
      const result = await callAIAgent(userMsg.trim(), JIT_ASSISTANT_AGENT_ID, { session_id: sessionId });

      if (result.success) {
        const parsed = parseAgentResponse(result);
        const agentMessage = parsed?.message ?? '';
        const responsePhase = parsed?.response_phase ?? 'quick_answer';
        const citedSources = Array.isArray(parsed?.sources_cited) ? parsed.sources_cited : [];
        const skillsUpd = parsed?.skills_update ?? null;
        const exploreDeeper = parsed?.explore_deeper_available ?? false;

        if (citedSources.length > 0) {
          setAllSources((prev) => {
            const combined = [...prev];
            citedSources.forEach((s: string) => {
              if (!combined.includes(s)) combined.push(s);
            });
            return combined;
          });
        }

        const assistantMsg: ChatMessage = {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: agentMessage,
          timestamp: new Date(),
          metadata: {
            sources: citedSources,
            responsePhase,
            exploreDeeper,
            skillsUpdate: skillsUpd,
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

  const handleExploreDeeper = (msgContent: string) => {
    sendMessage(`I want to understand the concepts behind this deeper. Why does this work? ${msgContent.slice(0, 150)}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Main Chat */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-border/15 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-md bg-secondary/10 flex items-center justify-center neon-border-magenta">
              <RiFlashlightLine className="w-4 h-4 text-secondary" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">Problem Solver</h2>
              <p className="text-[11px] text-muted-foreground">Quick answers first, deeper understanding on demand</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSourcesOpen(!sourcesOpen)}
            className="text-muted-foreground/60 hover:text-secondary text-xs"
          >
            {sourcesOpen ? <RiArrowRightSLine className="w-4 h-4" /> : <RiArrowLeftSLine className="w-4 h-4" />}
            <span className="ml-1">{sourcesOpen ? 'Hide' : 'Show'} Sources</span>
          </Button>
        </div>

        {messages.length === 0 && !loading ? (
          /* Empty State */
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="max-w-lg w-full space-y-5">
              <div className="text-center mb-2">
                <div className="w-14 h-14 rounded-full bg-secondary/10 flex items-center justify-center mx-auto mb-4 neon-border-magenta">
                  <RiSearchEyeLine className="w-7 h-7 text-secondary" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-1.5">What are you troubleshooting?</h3>
                <p className="text-sm text-muted-foreground/70">
                  Describe your NVIDIA AI Factory deployment issue. You will get an actionable fix backed by official NVIDIA documentation.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {QUICK_PROMPTS.map((prompt, idx) => (
                  <button
                    key={idx}
                    onClick={() => sendMessage(prompt.text)}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-md glass-card border-border/10 text-left text-xs text-muted-foreground/70 hover:text-foreground hover:border-secondary/20 transition-all group"
                  >
                    <span className="text-secondary/40 group-hover:text-secondary transition-colors">{prompt.icon}</span>
                    <span>{prompt.text}</span>
                  </button>
                ))}
              </div>
            </div>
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
                  <div className="max-w-[80%]">
                    <div className={cn(
                      'rounded-lg px-4 py-3',
                      msg.role === 'user'
                        ? 'bg-secondary/10 border border-secondary/20 text-foreground'
                        : msg.metadata?.responsePhase === 'quick_answer'
                          ? 'glass-card neon-border border-primary/10'
                          : 'glass-card border-border/10'
                    )}>
                      {msg.role === 'assistant' && msg.metadata?.responsePhase && (
                        <div className="flex items-center gap-1.5 mb-2">
                          {msg.metadata.responsePhase === 'quick_answer' ? (
                            <Badge variant="outline" className="text-[9px] border-primary/20 text-primary px-1.5 py-0 h-4">
                              <TbBolt className="w-2.5 h-2.5 mr-0.5" /> Quick Fix
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-[9px] border-secondary/20 text-secondary px-1.5 py-0 h-4">
                              <TbZoomQuestion className="w-2.5 h-2.5 mr-0.5" /> Deep Dive
                            </Badge>
                          )}
                        </div>
                      )}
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
                    </div>
                    {msg.role === 'assistant' && msg.metadata?.exploreDeeper && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="mt-1.5 text-secondary/70 hover:text-secondary hover:bg-secondary/5 text-xs h-7"
                        onClick={() => handleExploreDeeper(msg.content)}
                      >
                        <TbZoomQuestion className="w-3 h-3 mr-1" />
                        Explore the concepts behind this
                      </Button>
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
                  placeholder="Describe your deployment issue..."
                  className="flex-1 resize-none rounded-md border border-border/20 bg-input/50 px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-1 focus:ring-secondary/50 focus:border-secondary/30 min-h-[42px] max-h-[120px] transition-colors"
                  rows={1}
                  disabled={loading}
                />
                <Button
                  onClick={() => sendMessage(input)}
                  disabled={!input.trim() || loading}
                  size="icon"
                  className="bg-secondary text-secondary-foreground hover:bg-secondary/90 h-[42px] w-[42px] flex-shrink-0"
                >
                  <RiSendPlaneLine className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Source References Sidebar */}
      {sourcesOpen && (
        <div className="w-52 border-l border-border/15 flex flex-col" style={{ background: 'hsl(260 25% 8% / 0.5)' }}>
          <div className="p-3 border-b border-border/15">
            <h3 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <RiLinkM className="w-3.5 h-3.5 text-secondary" />
              NVIDIA Sources
            </h3>
          </div>
          <ScrollArea className="flex-1 p-3">
            {allSources.length === 0 ? (
              <div className="text-center py-10">
                <RiLinkM className="w-5 h-5 text-muted-foreground/20 mx-auto mb-2" />
                <p className="text-[11px] text-muted-foreground/40 leading-relaxed">Sources will appear here as the agent references NVIDIA documentation</p>
              </div>
            ) : (
              <div className="space-y-1.5">
                {allSources.map((src, idx) => (
                  <div key={idx} className="p-2 rounded bg-muted/5 border border-border/10">
                    <div className="flex items-start gap-1.5">
                      <RiLinkM className="w-2.5 h-2.5 text-secondary/50 mt-1 flex-shrink-0" />
                      <span className="text-[11px] text-foreground/60 break-words leading-relaxed">{src}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>
      )}
    </div>
  );
}
