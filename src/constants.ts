import { Scenario } from './types';

export const SCENARIOS: Scenario[] = [
  {
    id: 'elevator',
    title: 'The Silent Elevator',
    description: 'You are in an elevator with a senior executive you barely know. It is a 40-floor ride.',
    initialMessage: '... (The executive looks at their watch and then at you briefly) ...',
    npcName: 'Mr. Henderson',
    npcRole: 'Senior VP',
    difficulty: 'Easy',
    icon: 'ArrowUp',
    voiceName: 'Charon',
  },
  {
    id: 'ex-run-in',
    title: 'The Grocery Store Ghost',
    description: 'You run into an ex-partner in the produce aisle. You are holding a single, slightly bruised banana.',
    initialMessage: 'Oh... hey. I didn\'t expect to see you here. Is that... a single banana?',
    npcName: 'Alex',
    npcRole: 'Former Flame',
    difficulty: 'Medium',
    icon: 'ShoppingBag',
    voiceName: 'Kore',
  },
  {
    id: 'wrong-wave',
    title: 'The Phantom Wave',
    description: 'You waved enthusiastically at someone across the street, but they were waving to the person behind you. Now you are walking towards each other.',
    initialMessage: 'Hey! Oh, wait... were you waving at me? I\'m sorry, I don\'t think we\'ve met.',
    npcName: 'Stranger',
    npcRole: 'Confused Pedestrian',
    difficulty: 'Hard',
    icon: 'Hand',
    voiceName: 'Puck',
  },
  {
    id: 'forgot-name',
    title: 'The Name Amnesia',
    description: 'You\'ve been talking to someone at a party for 20 minutes. You have no idea what their name is, and you need to introduce them to your best friend.',
    initialMessage: 'So anyway, that\'s why I think penguins should have shoes. Oh! Here comes your friend!',
    npcName: '???',
    npcRole: 'Intense Storyteller',
    difficulty: 'Cringe',
    icon: 'UserX',
    voiceName: 'Fenrir',
  }
];
