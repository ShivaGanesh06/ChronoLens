import React, { useState, useEffect } from 'react';
import { WhatIfScenario, WhatIfOutcome } from '../types';
import { resolveWhatIfChoice } from '../services/geminiService';
import { GitBranch, AlertTriangle, ArrowRight, History, Zap, CheckCircle2, X, Volume2, Square } from 'lucide-react';

interface WhatIfSimulationProps {
    scenario: WhatIfScenario;
    onClose: () => void;
}

const WhatIfSimulation: React.FC<WhatIfSimulationProps> = ({ scenario, onClose }) => {
    const [outcome, setOutcome] = useState<WhatIfOutcome | null>(null);
    const [loading, setLoading] = useState(false);
    const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
    const [speaking, setSpeaking] = useState(false);

    // Cleanup speech on unmount
    useEffect(() => {
        return () => {
            window.speechSynthesis.cancel();
        };
    }, []);

    const handleChoice = async (choiceId: string) => {
        setSelectedChoiceId(choiceId);
        setLoading(true);
        try {
            const result = await resolveWhatIfChoice(scenario, choiceId);
            setOutcome(result);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleSpeakOutcome = () => {
        if (!outcome) return;
        
        if (speaking) {
            window.speechSynthesis.cancel();
            setSpeaking(false);
            return;
        }

        const text = `${outcome.outcomeText} Long term impact: ${outcome.longTermImpact}`;
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.onend = () => setSpeaking(false);
        window.speechSynthesis.speak(utterance);
        setSpeaking(true);
    };

    return (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#050a14]/95 backdrop-blur-xl p-4 overflow-hidden">
            {/* Background Effects */}
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-600 via-pink-500 to-purple-600 animate-pulse"></div>
            <div className="absolute -left-20 -top-20 w-96 h-96 bg-purple-600/10 rounded-full blur-[100px]"></div>
            <div className="absolute -right-20 -bottom-20 w-96 h-96 bg-blue-600/10 rounded-full blur-[100px]"></div>

            <div className="w-full max-w-4xl bg-[#0f172a]/80 border border-purple-500/30 rounded-2xl shadow-[0_0_80px_rgba(168,85,247,0.15)] overflow-hidden relative flex flex-col max-h-[90vh]">
                
                {/* Header */}
                <div className="bg-black/20 p-6 border-b border-purple-500/20 flex justify-between items-center z-10 shrink-0">
                     <div className="flex items-center gap-3">
                        <div className="p-2 bg-purple-500/10 rounded-lg text-purple-400">
                            <GitBranch size={24}/>
                        </div>
                        <div>
                            <h2 className="text-purple-400 font-mono text-xs tracking-[0.2em] uppercase mb-1">
                                Divergence Engine Active
                            </h2>
                            <h1 className="text-xl md:text-2xl font-bold text-white font-history tracking-wide shadow-black drop-shadow-md">
                                {scenario.title}
                            </h1>
                        </div>
                     </div>
                     <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors p-2 hover:bg-white/5 rounded-full">
                        <X size={24} />
                     </button>
                </div>

                <div className="flex-1 overflow-y-auto p-8 relative z-10 scrollbar-hide">
                    {!outcome ? (
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 animate-in fade-in zoom-in duration-500">
                            
                            {/* Left Column: Context & Identity */}
                            <div className="md:col-span-5 space-y-6">
                                <div className="bg-gradient-to-br from-[#1e1b4b] to-[#1e1e24] p-6 rounded-xl border border-purple-500/20 shadow-lg relative overflow-hidden group">
                                    <div className="absolute inset-0 bg-purple-500/5 group-hover:bg-purple-500/10 transition-colors"></div>
                                    <div className="relative z-10">
                                        <div className="text-[10px] text-purple-300 uppercase tracking-widest mb-3 border-b border-purple-500/20 pb-2">
                                            Current Embodiment
                                        </div>
                                        <div className="text-3xl font-bold text-white mb-1 font-history">{scenario.characterName}</div>
                                        <div className="text-sm text-purple-200/60 mb-4 font-mono">{scenario.characterRole}</div>
                                        <p className="text-gray-300 leading-relaxed text-sm">
                                            {scenario.context}
                                        </p>
                                    </div>
                                </div>

                                <div className="bg-yellow-900/10 p-6 rounded-xl border border-yellow-500/20 relative overflow-hidden">
                                     <div className="absolute -right-4 -top-4 text-yellow-500/10">
                                        <AlertTriangle size={100} />
                                     </div>
                                     <h3 className="text-yellow-500 font-bold mb-2 flex items-center gap-2 relative z-10">
                                        <AlertTriangle size={18} /> The Dilemma
                                     </h3>
                                     <p className="text-yellow-100/80 text-lg font-serif italic relative z-10">
                                        "{scenario.dilemma}"
                                     </p>
                                </div>
                            </div>

                            {/* Right Column: Choices */}
                            <div className="md:col-span-7 flex flex-col justify-center space-y-4">
                                <h3 className="text-white/50 text-xs uppercase tracking-widest mb-2 text-center">Select Historical Path</h3>
                                {scenario.choices.map((choice, idx) => (
                                    <button
                                        key={choice.id}
                                        onClick={() => handleChoice(choice.id)}
                                        disabled={loading}
                                        className={`group relative p-5 rounded-xl border transition-all duration-300 text-left overflow-hidden
                                            ${selectedChoiceId === choice.id 
                                                ? 'bg-purple-600 border-purple-400 scale-[1.02] shadow-[0_0_30px_rgba(168,85,247,0.4)]' 
                                                : 'bg-[#1e293b]/50 border-gray-700 hover:border-purple-500 hover:bg-[#1e293b] hover:-translate-y-1'
                                            }
                                        `}
                                    >
                                        <div className="absolute left-0 top-0 w-1 h-full bg-purple-500 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                                        <div className="flex items-center justify-between relative z-10">
                                            <div className="flex items-start gap-4">
                                                <span className={`flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold mt-0.5
                                                     ${selectedChoiceId === choice.id ? 'bg-white text-purple-600' : 'bg-gray-700 text-gray-400 group-hover:bg-purple-500 group-hover:text-white'}
                                                `}>
                                                    {idx + 1}
                                                </span>
                                                <span className={`text-lg font-medium leading-tight ${selectedChoiceId === choice.id ? 'text-white' : 'text-gray-200 group-hover:text-white'}`}>
                                                    {choice.text}
                                                </span>
                                            </div>
                                            {loading && selectedChoiceId === choice.id ? (
                                                <Zap className="text-white animate-spin" />
                                            ) : (
                                                <ArrowRight className={`transform transition-transform ${selectedChoiceId === choice.id ? 'text-white translate-x-2' : 'text-gray-600 group-hover:text-purple-400 group-hover:translate-x-1'}`} />
                                            )}
                                        </div>
                                    </button>
                                ))}
                            </div>

                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full max-w-2xl mx-auto animate-in zoom-in duration-700 space-y-8">
                            
                            <div className="flex flex-col items-center text-center">
                                <div className="w-16 h-16 rounded-full bg-purple-500/20 flex items-center justify-center text-purple-400 mb-6 shadow-[0_0_40px_rgba(168,85,247,0.3)]">
                                    <CheckCircle2 size={32} />
                                </div>
                                <h3 className="text-4xl font-history text-transparent bg-clip-text bg-gradient-to-r from-white via-purple-200 to-white mb-6">
                                    History Rewritten
                                </h3>
                                <div className="bg-black/40 p-8 rounded-2xl border-l-2 border-purple-500 backdrop-blur-sm relative">
                                    <button 
                                        onClick={handleSpeakOutcome}
                                        className="absolute top-4 right-4 text-purple-400 hover:text-white transition-colors"
                                    >
                                        {speaking ? <Square size={20} className="fill-current"/> : <Volume2 size={20} />}
                                    </button>
                                    <p className="text-xl text-gray-200 leading-relaxed font-serif">
                                        "{outcome.outcomeText}"
                                    </p>
                                </div>
                            </div>

                            <div className="w-full bg-[#1e293b]/50 p-6 rounded-xl border border-white/5 relative overflow-hidden group hover:border-purple-500/30 transition-colors">
                                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                                    <History size={64} />
                                </div>
                                <h4 className="text-purple-400 text-xs uppercase font-bold tracking-widest mb-3 flex items-center gap-2">
                                    <History size={14} /> Long Term Consequence
                                </h4>
                                <p className="text-gray-400 text-sm leading-relaxed relative z-10">
                                    {outcome.longTermImpact}
                                </p>
                            </div>

                            <button 
                                onClick={onClose}
                                className="px-8 py-3 bg-white text-black font-bold rounded-full hover:bg-purple-50 transition-all hover:scale-105 shadow-[0_0_20px_rgba(255,255,255,0.2)]"
                            >
                                Reset Timeline
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default WhatIfSimulation;