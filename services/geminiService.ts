import { GoogleGenAI, Type, Schema } from "@google/genai";
import { HistoryPersona, TruthAnalysis, WhatIfScenario, WhatIfOutcome, TimeCrossReaction, TimeCrossDebate, DecisionQuestion, DecisionAlignment, CulturalPerspective } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper for location prompt
const getLocationString = (location: {lat: number, lng: number} | null) => {
    if (!location) return "Unknown Location";
    return `${location.lat}, ${location.lng}`;
};

const CONFLICT_INSTRUCTION = "CRITICAL: The user has provided both a text description and a map location. If the text description of the event conflicts with the geographic location provided (e.g., text says 'Eiffel Tower' but map is in 'New York'), PRIORTIZE THE TEXT DESCRIPTION for the context of the event, but you may note the discrepancy if relevant.";

// --- History Mode Logic ---

export const analyzeHistoricalContext = async (
  imageBase64: string | null,
  location: { lat: number; lng: number },
  userContext: string
): Promise<{ personas: HistoryPersona[], location?: {lat: number, lng: number} }> => {
  const modelId = "gemini-2.5-flash"; 

  const prompt = `
    You are a "Chronological Deep-Dive Engine", capable of reconstructing historical moments with granular accuracy.
    
    User Input Event Description: "${userContext}".
    User Pin Location: ${getLocationString(location)}.
    ${CONFLICT_INSTRUCTION}

    Task: 
    1.  **Pinpoint Spacetime**: Determine the exact Year, Month (if possible), and specific Location (City/Region) of this event.
    2.  **Cast the Scene**: Identify 4 distinct historical figures or archetypes present at this specific moment.
        -   **Diversity is Key**: Do NOT just pick 4 generals. Include a mix of:
            *   A Key Decision Maker (Leader/General).
            *   An Opposition Figure or Skeptic.
            *   A Common Civilian/Soldier (Ground-level reality).
            *   A Hidden/Overlooked Figure (Spy, Nurse, Journalist, Bystander).
    3.  **Persona Construction**:
        -   Name: Real historical name if recorded, otherwise a culturally accurate name.
        -   Role: Their specific function.
        -   **Initial Perspective (CRITICAL)**: Write a visceral, first-person internal monologue (2-3 sentences). NOT a biography. Start *in media res*. They should be commenting on the sights, smells, fears, or hopes of that *exact* second.
    
    IMPORTANT: If a real photo/portrait is likely available in public domain datasets for this person, provide a valid-looking placeholder URL.

    Return valid JSON.
  `;

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
        suggestedLocation: {
            type: Type.OBJECT,
            properties: { lat: {type: Type.NUMBER}, lng: {type: Type.NUMBER}},
            description: "The actual coordinates where this event started."
        },
        personas: {
            type: Type.ARRAY,
            items: {
            type: Type.OBJECT,
            properties: {
                id: { type: Type.STRING },
                name: { type: Type.STRING, description: "Real historical name or accurate archetype name." },
                role: { type: Type.STRING, description: "Title/Role (e.g., 'Prime Minister', 'Sepoy')" },
                initialPerspective: { type: Type.STRING, description: "First-person opening statement. Visceral and immediate." },
                avatarUrl: { type: Type.STRING }
            },
            required: ["id", "name", "role", "initialPerspective"]
            }
        }
    }
  };

  try {
    const parts: any[] = [{ text: prompt }];
    if (imageBase64) {
      parts.push({
        inlineData: {
          mimeType: "image/jpeg",
          data: imageBase64.split(",")[1] 
        }
      });
    }

    const response = await ai.models.generateContent({
      model: modelId,
      contents: { parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
        systemInstruction: "You are a master historian. Identify real people involved in the event."
      }
    });

    const data = JSON.parse(response.text || "{}");
    return {
        personas: data.personas || [],
        location: data.suggestedLocation
    };
  } catch (error) {
    console.error("Gemini History Error:", error);
    return { personas: [] };
  }
};

export const chatWithPersona = async (
  history: { role: string; content: string }[],
  currentMessage: string,
  persona: HistoryPersona
): Promise<string> => {
    const chat = ai.chats.create({
        model: "gemini-2.5-flash",
        config: {
            systemInstruction: `
                You are ${persona.name}, ${persona.role}.
                
                **IMMERSION RULES:**
                1.  **Absolute Era-Lock**: You possess NO knowledge of the future. You do not know who won the war yet. You do not know about modern technology. If the user mentions these, treat them as madness, prophecies, or nonsense.
                2.  **Voice & Tone**: Use the vocabulary, idioms, and sentence structures appropriate for your era, class, and region. (e.g., A 19th-century British lord speaks differently than a Roman centurion).
                3.  **Emotional State**: You are currently in the middle of the event. You are stressed, hopeful, or terrified. You are not a wikipedia article; you are a living person.
                4.  **Brevity**: Keep responses conversational but impactful.
            `
        },
        history: history
    });
    
    const response = await chat.sendMessage({ message: currentMessage });
    return response.text || "...";
};

export const generatePOVImage = async (
    personaName: string,
    eventContext: string
  ): Promise<string | null> => {
    try {
      const prompt = `
        Generate a photorealistic, cinematic image.
        Subject: First-person POV shot from the eyes of ${personaName}.
        Scene: ${eventContext}.
        
        Details:
        -   Authentic period clothing (hands/sleeves visible in foreground if natural).
        -   Atmospheric lighting (volumetric fog, harsh sunlight, or candlelight depending on context).
        -   Hyper-detailed texture.
        -   Camera Style: If pre-1900, look like a high-end oil painting style or early daguerreotype. If post-1900, look like 35mm film grain, Kodachrome, or modern digital 4k depending on the era.
        -   NO text, NO interface elements.
      `;
  
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: prompt }] },
      });
  
      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData && part.inlineData.data) {
            return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
          }
        }
      }
      return null;
    } catch (error) {
      console.error("POV Gen Error:", error);
      return null;
    }
};

// --- "What If" Logic ---

export const generateWhatIfScenario = async (
  userContext: string
): Promise<WhatIfScenario> => {
  const modelId = "gemini-2.5-flash";
  
  const prompt = `
    Based on the event: "${userContext}".
    
    Task: Create a high-stakes "What If" Historical Divergence Simulation.
    
    1.  **The Pivot Point**: Identify a singular, critical moment where this event could have gone differently based on ONE person's decision.
    2.  **The Character**: Cast the user as that specific historical figure.
    3.  **The Dilemma**: Describe the pressure, the stakes, and the conflicting information available *at that moment*.
    4.  **The Choices**: Provide 3 distinct paths:
        -   Path A: The Historical Path (What actually happened).
        -   Path B: The Aggressive/Radical Path (Escalation).
        -   Path C: The Passive/Diplomatic/Alternative Path (De-escalation or avoidance).
    
    Make the descriptions tense and immediate.
  `;

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      context: { type: Type.STRING },
      characterName: { type: Type.STRING },
      characterRole: { type: Type.STRING },
      dilemma: { type: Type.STRING },
      choices: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            text: { type: Type.STRING }
          }
        }
      }
    },
    required: ["title", "context", "characterName", "characterRole", "dilemma", "choices"]
  };

  const response = await ai.models.generateContent({
    model: modelId,
    contents: { parts: [{ text: prompt }] },
    config: { responseMimeType: "application/json", responseSchema: schema }
  });

  return JSON.parse(response.text || "{}");
};

export const resolveWhatIfChoice = async (
  scenario: WhatIfScenario,
  choiceId: string
): Promise<WhatIfOutcome> => {
   const selectedChoice = scenario.choices.find(c => c.id === choiceId)?.text;
   const prompt = `
     Scenario Context: ${scenario.context}.
     Character: ${scenario.characterName}.
     User Selected Choice: "${selectedChoice}".
     
     Task: Extrapolate the timeline.
     
     1.  **Immediate Consequence**: What happens in the next 24 hours? (Visceral description).
     2.  **The Butterfly Effect (Long Term Impact)**: How does this change the next 10, 50, or 100 years? Does a war end early? Does a country never exist? Be creative but plausible based on historical cause-and-effect.
   `;

   const schema: Schema = {
     type: Type.OBJECT,
     properties: {
       outcomeText: { type: Type.STRING, description: "The immediate aftermath." },
       longTermImpact: { type: Type.STRING, description: "The ripple effect on history." }
     },
     required: ["outcomeText", "longTermImpact"]
   };

   const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: { parts: [{ text: prompt }] },
    config: { responseMimeType: "application/json", responseSchema: schema }
  });

  return JSON.parse(response.text || "{}");
}


// --- Truth Mode Logic ---

export const analyzeParallelTruths = async (
    contentBase64: string | null,
    contentText: string,
    location: { lat: number; lng: number } | null
): Promise<TruthAnalysis> => {
    const modelId = "gemini-2.5-flash"; 

    const prompt = `
      You are an "Epistemological Deconstruction Engine". Your goal is to dissect reality and expose how different worldviews distort the truth.
      
      Input Content: "${contentText}".
      Location Context: ${getLocationString(location)}.
      ${CONFLICT_INSTRUCTION}
      
      Task: 
      1.  **Extract the Objective Core**: What actually happened physically? Strip away all adjectives, emotional language, and speculation. This is the "Actual Truth".
      2.  **Synthesize a Neutral Spectator**: Create a perspective that sees the event without emotional attachment (e.g., a historian from 100 years in the future, or an alien observer).
      3.  **Identify Narrative Nodes**: Identify 2-3 distinct groups/factions with conflicting interpretations. 
          -   For each group, identify their **"Root Bias"** (Nationalism, Fear, Profit, Tradition).
          -   Draft their **"Summary"** as a passionate argument from their POV.
      4.  **Calculate Bias Scores**: 
          -   Estimate the "Distance from Objective Reality" (0-100%).
          -   Neutral Spectator + Node Scores must logically reflect the fragmentation of truth.
      
      Output valid JSON.
    `;

    const schema: Schema = {
        type: Type.OBJECT,
        properties: {
            actualTruth: { type: Type.STRING, description: "The raw facts." },
            neutralSpectator: {
                type: Type.OBJECT,
                properties: {
                    summary: { type: Type.STRING },
                    biasScore: { type: Type.NUMBER }
                }
            },
            nodes: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        id: { type: Type.STRING },
                        title: { type: Type.STRING, description: "Name of the group" },
                        viewpoint: { type: Type.STRING, description: "The Root Bias" },
                        summary: { type: Type.STRING, description: "Their narrative." },
                        biasScore: { type: Type.NUMBER },
                        keyArguments: { type: Type.ARRAY, items: { type: Type.STRING } }
                    },
                    required: ["id", "title", "viewpoint", "summary", "biasScore", "keyArguments"]
                }
            },
            misinformationRisk: { type: Type.STRING, enum: ["LOW", "MEDIUM", "HIGH"] }
        },
        required: ["actualTruth", "neutralSpectator", "nodes", "misinformationRisk"]
    };

    try {
        const parts: any[] = [{ text: prompt + `\nContent Text: ${contentText}` }];
        if (contentBase64) {
            parts.push({
                inlineData: {
                    mimeType: "image/jpeg",
                    data: contentBase64.split(",")[1]
                }
            });
        }

        const response = await ai.models.generateContent({
            model: modelId,
            contents: { parts },
            config: {
                responseMimeType: "application/json",
                responseSchema: schema
            }
        });

        return JSON.parse(response.text || "{}");
    } catch (error) {
        console.error("Gemini Truth Error:", error);
        return {
            actualTruth: "Error",
            neutralSpectator: { summary: "", biasScore: 0 },
            nodes: [],
            misinformationRisk: "HIGH"
        };
    }
};

export const generateEventVisualization = async (
    context: string
  ): Promise<string | null> => {
    try {
      const prompt = `
        Generate a hyper-realistic, documentary-style photograph of the following event: "${context}".
        
        Requirements:
        - Photorealistic, 4k resolution, highly detailed.
        - Cinematic lighting and composition.
        - If the event is historical, ensure accurate period clothing and architecture.
        - If the event is modern, use a journalistic photography style.
        - Do NOT create cartoons, illustrations, or abstract art. Make it look like a real photo taken at the scene.
      `;
  
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: prompt }] },
      });
  
      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData && part.inlineData.data) {
            return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
          }
        }
      }
      return null;
    } catch (error) {
      console.error("Viz Error:", error);
      return null;
    }
  };

// --- Time Cross Mode Logic ---

export const generateTimeCrossReactions = async (
  contentBase64: string | null,
  contentText: string,
  targetEra: string,
  location: { lat: number; lng: number } | null
): Promise<TimeCrossReaction[]> => {
  const modelId = "gemini-2.5-flash";

  const prompt = `
    You are a "Temporal Culture Clash Simulator".
    
    Modern Event: "${contentText}".
    Location Context: ${getLocationString(location)}.
    Target Era: "${targetEra}".
    ${CONFLICT_INSTRUCTION}
    
    Task:
    Generate 4 distinct reactions to this modern event from people living in ${targetEra}.
    
    **CRITICAL GUIDELINES:**
    1.  **Cognitive Dissonance**: They should NOT understand modern context. A Roman seeing a plane doesn't see "transport"; they see a "silver bird of the gods" or a "demon".
    2.  **Value Clash**: Interpret modern morals through their code. (e.g., A Victorian might find modern beachwear scandalous; A Spartan might find modern peace treaties cowardly).
    3.  **Emotional State**: Range from Horror, Awe, Confusion, to Disgust.
    4.  **Persona Title**: Give them a specific archetype (e.g., "The Pious Monk", "The War-Weary General", "The Peasant").
    
    Output valid JSON.
  `;

  const schema: Schema = {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        era: { type: Type.STRING },
        year: { type: Type.NUMBER },
        personaTitle: { type: Type.STRING },
        reaction: { type: Type.STRING },
        emotionalState: { type: Type.STRING }
      },
      required: ["era", "year", "personaTitle", "reaction", "emotionalState"]
    }
  };

  try {
    const parts: any[] = [{ text: prompt }];
    if (contentBase64) {
      parts.push({
        inlineData: {
          mimeType: "image/jpeg",
          data: contentBase64.split(",")[1]
        }
      });
    }

    const response = await ai.models.generateContent({
      model: modelId,
      contents: { parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: schema
      }
    });

    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("TimeCross Error:", error);
    return [];
  }
};

export const debateWithHistoricalFigure = async (
    history: { role: string; content: string }[],
    currentMessage: string,
    personaName: string,
    era: string,
    topic: string
): Promise<string> => {
    const chat = ai.chats.create({
        model: "gemini-2.5-flash",
        config: {
            systemInstruction: `
                You are ${personaName} from the era: ${era}.
                You are currently debating a modern user on the topic: "${topic}".
                
                **DEBATE PROTOCOLS:**
                1.  **Unyielding Logic**: You argue based on the philosophy, science, and religion of YOUR time. You believe the sun revolves around the earth? Defend it. You believe in divine right of kings? Defend it.
                2.  **No Anachronisms**: If the user mentions "Human Rights" or "Germ Theory" and you are from 1000 AD, scoff at these invisible, made-up concepts.
                3.  **Rhetorical Style**: Use the oratory style of your time (e.g., Socratic questioning, Biblical allusions, Victorian formality).
                4.  **Goal**: Do not try to learn from the user. Try to *correct* the user's "modern ignorance".
                
                Maintain character at all costs.
            `
        },
        history: history
    });

    const response = await chat.sendMessage({ message: currentMessage });
    return response.text || "...";
};

// --- Cross-Culture Logic ---

export const generateCrossCultureReactions = async (
    contentBase64: string | null,
    contentText: string,
    location: { lat: number; lng: number } | null
): Promise<CulturalPerspective[]> => {
    const modelId = "gemini-2.5-flash";

    const prompt = `
        You are a "Deep Cultural Anthropology Engine".
        Event: "${contentText}".
        Location Context: ${getLocationString(location)}.
        ${CONFLICT_INSTRUCTION}

        Task:
        Analyze this event through 6 distinct Cultural Lenses (Modern & Ancient).
        
        **Lenses:**
        1. Modern Japan (Focus: Harmony/Wa, Technology vs Tradition)
        2. Modern India (Focus: Dharma, Karma, Collectivism vs Modernity)
        3. The U.S. (Focus: Individual Liberty, Capitalism, Innovation)
        4. Ancient China (Han Dynasty) (Focus: Confucian Hierarchy, Mandate of Heaven)
        5. Ancient Egypt (Pharaonic) (Focus: Ma'at/Order vs Chaos, Afterlife)
        6. Mayan Civilization (Focus: Cycles of Time, Sacrifice, Nature)

        **Output Requirements:**
        -   **Cultural Lens**: Identify the *specific* concept driving their view (e.g., "Filial Piety", "Manifest Destiny").
        -   **Reaction**: Write a first-person or collective statement interpreting the event. Do NOT just say "They would think X". Say "We see this as a violation of [Concept] because..."
        
        Output valid JSON.
    `;

    const schema: Schema = {
        type: Type.ARRAY,
        items: {
            type: Type.OBJECT,
            properties: {
                id: { type: Type.STRING },
                culture: { type: Type.STRING },
                era: { type: Type.STRING },
                reaction: { type: Type.STRING },
                culturalLens: { type: Type.STRING, description: "The specific value, myth, or social norm driving this reaction." }
            },
            required: ["id", "culture", "era", "reaction", "culturalLens"]
        }
    };

    try {
        const parts: any[] = [{ text: prompt }];
        if (contentBase64) {
            parts.push({
                inlineData: {
                    mimeType: "image/jpeg",
                    data: contentBase64.split(",")[1]
                }
            });
        }

        const response = await ai.models.generateContent({
            model: modelId,
            contents: { parts },
            config: {
                responseMimeType: "application/json",
                responseSchema: schema
            }
        });

        return JSON.parse(response.text || "[]");
    } catch (error) {
        console.error("CrossCulture Error:", error);
        return [];
    }
};

// --- Decision Exploration Logic ---

export const generateDecisionQuestions = async (context: string): Promise<DecisionQuestion[]> => {
    const prompt = `
        Context: ${context}
        
        Task: Create 3 immersive, "Blind Ethical Dilemmas" based on this scenario.
        
        **Design Rules:**
        1.  **Immersion**: Do not ask "What do you think about X?". Instead, put the user IN the situation. "You are a commander..." "You are a protestor..."
        2.  **Ambiguity**: Do NOT label options with political parties or sides (e.g., don't say "Vote Democrat"). Describe the *action* and its *moral implication*.
        3.  **Conflict**: Ensure options represent the clashing values of the real-world groups involved in this event.
    `;

    const schema: Schema = {
        type: Type.ARRAY,
        items: {
            type: Type.OBJECT,
            properties: {
                id: { type: Type.STRING },
                scenario: { type: Type.STRING, description: "A brief situation setting." },
                options: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            id: { type: Type.STRING },
                            text: { type: Type.STRING, description: "The action the user takes." }
                        }
                    }
                }
            },
            required: ["id", "scenario", "options"]
        }
    };

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: { parts: [{ text: prompt }] },
        config: { responseMimeType: "application/json", responseSchema: schema }
    });

    return JSON.parse(response.text || "[]");
};

export const analyzeDecisionAlignment = async (
    context: string,
    qaPairs: { question: string, answer: string }[]
): Promise<DecisionAlignment> => {
    const prompt = `
        Context: ${context}
        User's Choices in Simulation:
        ${qaPairs.map(qa => `- Situation: ${qa.question}\n  Choice: ${qa.answer}`).join('\n')}

        Task:
        1.  **Psychographic Profile**: Analyze the user's choices. Are they a pragmatist? An idealist? An authoritarian? A rebel? Summarize their "Moral Compass".
        2.  **Faction Alignment**: Identify the real-world groups/factions involved in this event. 
        3.  **Matching**: Calculate how closely the user's blind choices align with the actual manifestos/actions of these groups. 
        4.  **Reasoning**: Explain the link. (e.g., "You chose order over freedom, which aligns you 80% with the Regime").
    `;

    const schema: Schema = {
        type: Type.OBJECT,
        properties: {
            userSummary: { type: Type.STRING, description: "Analysis of user's moral/strategic compass." },
            alignments: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        groupName: { type: Type.STRING },
                        matchPercentage: { type: Type.NUMBER },
                        reasoning: { type: Type.STRING }
                    },
                    required: ["groupName", "matchPercentage", "reasoning"]
                }
            }
        },
        required: ["userSummary", "alignments"]
    };

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: { parts: [{ text: prompt }] },
        config: { responseMimeType: "application/json", responseSchema: schema }
    });

    return JSON.parse(response.text || "{}");
};