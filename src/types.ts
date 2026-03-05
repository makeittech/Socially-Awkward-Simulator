export type Scenario = {
  id: string;
  title: string;
  description: string;
  initialMessage: string;
  npcName: string;
  npcRole: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Cringe';
  icon: string;
  voiceName: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
};

export type Message = {
  role: 'user' | 'model';
  text: string;
  awkwardnessDelta?: number;
  internalThought?: string;
  audioData?: string;
};

export type SimulationState = {
  scenario: Scenario | null;
  messages: Message[];
  awkwardness: number; // 0 to 100
  isGameOver: boolean;
  isWon: boolean;
  dismissedSuccess: boolean;
  feedback: string | null;
  isChallengeMode: boolean;
  zeroAwkwardnessCount: number;
};
