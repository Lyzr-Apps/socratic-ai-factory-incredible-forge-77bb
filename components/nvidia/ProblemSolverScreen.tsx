'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { callAIAgent } from '@/lib/aiAgent';
import { RiSendPlaneLine, RiToolsLine, RiLinkM, RiSearchLine, RiArrowRightSLine, RiArrowLeftSLine } from 'react-icons/ri';
import { TbZoomQuestion } from 'react-icons/tb';
import { HiWrenchScrewdriver } from 'react-icons/hi2';
import type { ChatMessage, SkillsUpdate } from './types';
import { JIT_ASSISTANT_AGENT_ID } from './constants';

interface ProblemSolverScreenProps {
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
        if (line.startsWith('```')) return <div key={i} className="font-mono text-xs bg-muted/30 rounded px-2 py-1 my-1">{line.replace(/```/g, '')}</div>;
        if (!line.trim()) return <div key={i} className="h-1" />;
        return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>;
      })}
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1.5 px-4 py-3">
      <div className="w-2 h-2 rounded-full bg-secondary typing-dot" />
      <div className="w-2 h-2 rounded-full bg-secondary typing-dot" />
      <div className="w-2 h-2 rounded-full bg-secondary typing-dot" />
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
      setError('Unable to reach NVIDIA sources - please retry');
    } finally {
      setLoading(false);
      setActiveAgentId(null);
    }
  }, [loading, sessionId, setActiveAgentId, onSkillsUpdate]);

  const handleExploreDeeper = (msgContent: string) => {
    sendMessage(`I want to explore this topic deeper: ${msgContent.slice(0, 200)}`);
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
            <div className="w-8 h-8 rounded bg-secondary/15 flex items-center justify-center" style={{ boxShadow: '0 0 5px hsl(300 80% 50% / 0.3)' }}>
              <HiWrenchScrewdriver className="w-5 h-5 text-secondary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Problem Solver</h2>
              <p className="text-xs text-muted-foreground">Just-in-time deployment troubleshooting</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSourcesOpen(!sourcesOpen)}
            className="text-muted-foreground hover:text-secondary"
          >
            {sourcesOpen ? <RiArrowRightSLine className="w-4 h-4" /> : <RiArrowLeftSLine className="w-4 h-4" />}
            <span className="ml-1 text-xs">{sourcesOpen ? 'Hide' : 'Show'} Sources</span>
          </Button>
        </div>

        {messages.length === 0 && !loading ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <Card className="glass-card border-border/30 max-w-md w-full">
              <CardContent className="p-8 text-center">
                <RiToolsLine className="w-12 h-12 text-secondary mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">Deployment Issue?</h3>
                <p className="text-sm text-muted-foreground mb-6">
                  Describe your NVIDIA AI Factory deployment problem and get quick, actionable solutions backed by NVIDIA documentation.
                </p>
                <div className="space-y-2 text-left">
                  {[
                    'Triton model loading fails with OOM',
                    'GPU not detected in Kubernetes pod',
                    'TensorRT conversion errors for ONNX model',
                  ].map((example, idx) => (
                    <button
                      key={idx}
                      onClick={() => sendMessage(example)}
                      className="w-full text-left px-3 py-2 rounded bg-muted/20 border border-border/20 text-xs text-muted-foreground hover:text-foreground hover:border-secondary/30 transition-all"
                    >
                      <RiSearchLine className="w-3 h-3 inline mr-2 text-secondary" />
                      {example}
                    </button>
                  ))}
                </div>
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
                  <div className={cn('max-w-[80%]', msg.role === 'user' ? '' : '')}>
                    <div
                      className={cn(
                        'rounded-lg px-4 py-3',
                        msg.role === 'user'
                          ? 'bg-secondary/15 border border-secondary/30 text-foreground'
                          : msg.metadata?.responsePhase === 'quick_answer'
                            ? 'glass-card neon-border border-primary/20'
                            : 'glass-card border-border/20'
                      )}
                    >
                      {msg.role === 'assistant' && msg.metadata?.responsePhase && (
                        <Badge
                          variant="outline"
                          className={cn(
                            'text-[10px] mb-2',
                            msg.metadata.responsePhase === 'quick_answer'
                              ? 'border-primary/40 text-primary'
                              : 'border-secondary/40 text-secondary'
                          )}
                        >
                          {msg.metadata.responsePhase === 'quick_answer' ? 'Quick Answer' : 'Deep Exploration'}
                        </Badge>
                      )}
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
                    </div>
                    {msg.role === 'assistant' && msg.metadata?.exploreDeeper && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="mt-2 text-secondary hover:text-secondary hover:bg-secondary/10 text-xs"
                        onClick={() => handleExploreDeeper(msg.content)}
                      >
                        <TbZoomQuestion className="w-3.5 h-3.5 mr-1" />
                        Explore Deeper
                      </Button>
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
                      onClick={() => { setError(null); const lastUser = [...messages].reverse().find(m => m.role === 'user'); if (lastUser) sendMessage(lastUser.content); }}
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
                  placeholder="Describe your deployment issue..."
                  className="flex-1 resize-none rounded-md border border-border/40 bg-input px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-secondary min-h-[42px] max-h-[120px]"
                  rows={1}
                  disabled={loading}
                />
                <Button
                  onClick={() => sendMessage(input)}
                  disabled={!input.trim() || loading}
                  size="icon"
                  className="bg-secondary text-secondary-foreground hover:bg-secondary/90 h-[42px] w-[42px]"
                >
                  <RiSendPlaneLine className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      {sourcesOpen && (
        <div className="w-60 border-l border-border/30 flex flex-col bg-card/30">
          <div className="p-4 border-b border-border/30">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <RiLinkM className="w-4 h-4 text-secondary" />
              Source References
            </h3>
          </div>
          <ScrollArea className="flex-1 p-4">
            {allSources.length === 0 ? (
              <div className="text-center py-8">
                <RiLinkM className="w-6 h-6 text-muted-foreground mx-auto mb-2" />
                <p className="text-xs text-muted-foreground">Sources will appear here as the assistant references NVIDIA documentation</p>
              </div>
            ) : (
              <div className="space-y-2">
                {allSources.map((src, idx) => (
                  <div key={idx} className="p-2 rounded bg-muted/20 border border-border/20">
                    <div className="flex items-start gap-1.5">
                      <RiLinkM className="w-3 h-3 text-secondary mt-0.5 flex-shrink-0" />
                      <span className="text-xs text-foreground/80 break-words">{src}</span>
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
