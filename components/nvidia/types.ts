// Types for the NVIDIA AI Factory Deployment Learning Hub

export interface SkillComponent {
  name: string;
  mastery: number;
  depth: number | string;
  practical: number;
  theoretical: number;
  confidence: number;
  prerequisites_met: boolean;
  time_invested: string;
}

export interface PriorityGap {
  topic: string;
  severity: string;
  component: string;
}

export interface SkillsGraphData {
  overall_mastery: number;
  total_time_invested: string;
  lessons_completed: number; // API field name - displayed as "Topics Explored"
  problems_solved: number;
  components: SkillComponent[];
  priority_gaps: PriorityGap[];
}

export interface SkillsUpdate {
  component: string;
  mastery_change: number;
  new_mastery: number;
  depth_change?: number | string;
  practical_change?: number;
  theoretical_change?: number;
  time_added?: string;
  lesson_topic?: string; // API field name - keep for compatibility
  problem_topic?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  metadata?: {
    sources?: string[];
    currentTopic?: string;
    learningObjective?: string;
    responsePhase?: string;
    exploreDeeper?: boolean;
    skillsUpdate?: SkillsUpdate | null;
    sessionComplete?: boolean;
  };
}

export type ScreenType = 'dashboard' | 'learning' | 'solver' | 'skills';

export interface AgentInfo {
  id: string;
  name: string;
  purpose: string;
}

// Sample data for toggle
export const SAMPLE_SKILLS_DATA: SkillsGraphData = {
  overall_mastery: 62,
  total_time_invested: '14h 30m',
  lessons_completed: 8,
  problems_solved: 12,
  components: [
    { name: 'DGX Systems', mastery: 75, depth: 'advanced', practical: 80, theoretical: 65, confidence: 72, prerequisites_met: true, time_invested: '3h 15m' },
    { name: 'Networking', mastery: 58, depth: 'intermediate', practical: 50, theoretical: 65, confidence: 52, prerequisites_met: true, time_invested: '2h 45m' },
    { name: 'Orchestration', mastery: 70, depth: 'advanced', practical: 72, theoretical: 66, confidence: 68, prerequisites_met: true, time_invested: '3h 00m' },
    { name: 'Base Command Mgr', mastery: 45, depth: 'beginner', practical: 35, theoretical: 55, confidence: 38, prerequisites_met: false, time_invested: '1h 30m' },
    { name: 'Storage', mastery: 55, depth: 'intermediate', practical: 60, theoretical: 48, confidence: 50, prerequisites_met: true, time_invested: '2h 00m' },
    { name: 'Security', mastery: 68, depth: 'intermediate', practical: 70, theoretical: 64, confidence: 66, prerequisites_met: true, time_invested: '2h 00m' },
    { name: 'Software Stack', mastery: 62, depth: 'intermediate', practical: 58, theoretical: 66, confidence: 60, prerequisites_met: true, time_invested: '1h 45m' },
  ],
  priority_gaps: [
    { topic: 'Base Command Manager Provisioning', severity: 'high', component: 'Base Command Mgr' },
    { topic: 'InfiniBand Topology Configuration', severity: 'medium', component: 'Networking' },
    { topic: 'GPFS Storage Tuning', severity: 'low', component: 'Storage' },
  ],
};
