export enum AppMode {
  HISTORY = 'HISTORY', // "Talk to the Past"
  TRUTH = 'TRUTH',     // "Parallel Truths"
  TIMECROSS = 'TIMECROSS', // "Time-Cross Reactions"
  CROSS_CULTURE = 'CROSS_CULTURE' // "Cross-Culture Reaction Engine"
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface HistoryPersona {
  id: string;
  name: string; // Specific historical figure name
  role: string; 
  avatarUrl: string;
  initialPerspective: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  senderName?: string;
  text: string;
  timestamp: number;
}

export interface NarrativeNode {
  id: string;
  title: string;
  viewpoint: string; 
  summary: string;
  biasScore: number; // Must sum to 100 across nodes + neutral
  keyArguments: string[];
}

export interface TruthAnalysis {
  actualTruth: string; // The factual consensus
  neutralSpectator: {
      summary: string;
      biasScore: number;
  };
  nodes: NarrativeNode[]; // Affected parties
  misinformationRisk: 'LOW' | 'MEDIUM' | 'HIGH';
}

export interface WhatIfScenario {
  title: string;
  context: string;
  characterName: string;
  characterRole: string;
  dilemma: string;
  choices: {
    id: string;
    text: string;
  }[];
}

export interface WhatIfOutcome {
  outcomeText: string;
  longTermImpact: string;
}

export interface TimeCrossReaction {
  era: string;
  year: number;
  personaTitle: string;
  reaction: string;
  emotionalState: string;
}

export interface TimeCrossDebate {
    topic: string;
    participants: {
        name: string;
        era: string;
        avatarUrl?: string;
    }[];
    script: {
        speaker: string;
        text: string;
    }[];
}

export interface CulturalPerspective {
    id: string;
    culture: string;
    era: string;
    reaction: string;
    culturalLens: string; // The specific value/myth/norm used
}

export interface DecisionQuestion {
    id: string;
    scenario: string;
    options: {
        id: string;
        text: string;
    }[];
}

export interface DecisionAlignment {
    userSummary: string;
    alignments: {
        groupName: string;
        matchPercentage: number;
        reasoning: string;
    }[];
}

export interface TimelineEvent {
  year: number;
  label: string;
}