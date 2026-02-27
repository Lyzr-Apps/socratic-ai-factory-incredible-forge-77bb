// Agent IDs
export const SKILLS_ASSESSOR_AGENT_ID = '69a1cb9d53640313a0519f08';
export const SOCRATIC_LEARNING_AGENT_ID = '69a1cb9d836a1f12ace3f5d7';
export const JIT_ASSISTANT_AGENT_ID = '69a1cb9d64718f82ff22f39b';

// localStorage keys
export const SKILLS_DATA_KEY = 'nvidia-learning-hub-skills-data';

// Agent info for status display
export const AGENTS = [
  {
    id: SKILLS_ASSESSOR_AGENT_ID,
    name: 'Skills Assessor',
    purpose: 'Evaluates your NVIDIA AI Factory deployment knowledge',
  },
  {
    id: SOCRATIC_LEARNING_AGENT_ID,
    name: 'Socratic Tutor',
    purpose: 'Guides adaptive lessons through Socratic questioning',
  },
  {
    id: JIT_ASSISTANT_AGENT_ID,
    name: 'JIT Assistant',
    purpose: 'Provides just-in-time deployment troubleshooting',
  },
];
