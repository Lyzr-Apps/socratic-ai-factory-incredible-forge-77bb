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
  lessons_completed: number;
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
  lesson_topic?: string;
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
    lessonComplete?: boolean;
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
    { name: 'GPU Infrastructure', mastery: 75, depth: 70, practical: 80, theoretical: 65, confidence: 72, prerequisites_met: true, time_invested: '3h 15m' },
    { name: 'Container Orchestration', mastery: 58, depth: 55, practical: 50, theoretical: 65, confidence: 52, prerequisites_met: true, time_invested: '2h 45m' },
    { name: 'Model Deployment', mastery: 70, depth: 68, practical: 72, theoretical: 66, confidence: 68, prerequisites_met: true, time_invested: '3h 00m' },
    { name: 'Inference Optimization', mastery: 45, depth: 40, practical: 35, theoretical: 55, confidence: 38, prerequisites_met: false, time_invested: '1h 30m' },
    { name: 'Monitoring & Observability', mastery: 55, depth: 50, practical: 60, theoretical: 48, confidence: 50, prerequisites_met: true, time_invested: '2h 00m' },
    { name: 'Security & Networking', mastery: 68, depth: 65, practical: 70, theoretical: 64, confidence: 66, prerequisites_met: true, time_invested: '2h 00m' },
  ],
  priority_gaps: [
    { topic: 'TensorRT Optimization Pipelines', severity: 'high', component: 'Inference Optimization' },
    { topic: 'Kubernetes GPU Scheduling', severity: 'medium', component: 'Container Orchestration' },
    { topic: 'Prometheus GPU Metrics', severity: 'low', component: 'Monitoring & Observability' },
  ],
};

export const SAMPLE_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: 'sample-1',
    role: 'user',
    content: 'How do I set up multi-GPU inference with NVIDIA Triton?',
    timestamp: new Date(Date.now() - 300000),
  },
  {
    id: 'sample-2',
    role: 'assistant',
    content: '**Great question!** Setting up multi-GPU inference with NVIDIA Triton involves several key steps.\n\nBefore I walk you through the process, let me ask you this: **What is the primary benefit of distributing inference across multiple GPUs?**\n\nThink about what bottleneck you might encounter with a single GPU when serving a large model.\n\n- Memory constraints for large models\n- Throughput limitations under high request volume\n- Latency requirements for real-time serving',
    timestamp: new Date(Date.now() - 240000),
    metadata: {
      currentTopic: 'Multi-GPU Inference with Triton',
      learningObjective: 'Configure and deploy multi-GPU inference pipelines using NVIDIA Triton Inference Server',
      sources: ['NVIDIA Triton Documentation', 'NGC Container Guide'],
    },
  },
  {
    id: 'sample-3',
    role: 'user',
    content: 'I think it is mainly about memory - some models are too large to fit on a single GPU.',
    timestamp: new Date(Date.now() - 180000),
  },
  {
    id: 'sample-4',
    role: 'assistant',
    content: '**Excellent reasoning!** You are absolutely right that memory is a primary driver for multi-GPU deployment.\n\nNow, there are two main strategies for distributing a model across GPUs:\n\n### 1. Model Parallelism\nSplitting model layers across GPUs when the model does not fit in a single GPU\'s memory.\n\n### 2. Data Parallelism\nReplicating the model on multiple GPUs to handle more concurrent requests.\n\n**Here is your next question:** In Triton\'s configuration, which parameter controls how many model instances are loaded, and on which GPUs?\n\nHint: Look at the `instance_group` configuration in the model config.',
    timestamp: new Date(Date.now() - 120000),
    metadata: {
      currentTopic: 'Multi-GPU Inference with Triton',
      learningObjective: 'Configure and deploy multi-GPU inference pipelines using NVIDIA Triton Inference Server',
      sources: ['NVIDIA Triton Model Configuration Guide'],
      skillsUpdate: {
        component: 'Model Deployment',
        mastery_change: 3,
        new_mastery: 73,
        practical_change: 2,
        theoretical_change: 4,
        time_added: '5m',
        lesson_topic: 'Multi-GPU Inference',
      },
    },
  },
];
