import React, { useState, useEffect } from 'react';
import { DecisionQuestion, DecisionAlignment } from '../types';
import { generateDecisionQuestions, analyzeDecisionAlignment } from '../services/geminiService';
import { BrainCircuit, ChevronRight, Check, AlertCircle, Loader2 } from 'lucide-react';

interface DecisionExplorationProps {
    context: string;
    onComplete: () => void; // Proceed to main analysis
    onSkip: () => void;
}

const DecisionExploration: React.FC<DecisionExplorationProps> = ({ context, onComplete, onSkip }) => {
    const [step, setStep] = useState<'prompt' | 'questions' | 'analysis'>('prompt');
    const [loading, setLoading] = useState(false);
    const [questions, setQuestions] = useState<DecisionQuestion[]>([]);
    const [answers, setAnswers] = useState<{ [key: string]: string }>({}); // questionId -> optionText
    const [alignment, setAlignment] = useState<DecisionAlignment | null>(null);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

    const startExploration = async () => {
        setLoading(true);
        try {
            const qs = await generateDecisionQuestions(context);
            setQuestions(qs);
            setStep('questions');
        } catch (e) {
            console.error(e);
            onSkip(); // Fallback if generation fails
        } finally {
            setLoading(false);
        }
    };

    const handleAnswer = (questionId: string, optionText: string) => {
        setAnswers(prev => ({ ...prev, [questionId]: optionText }));
        if (currentQuestionIndex < questions.length - 1) {
            setCurrentQuestionIndex(prev => prev + 1);
        } else {
            finishQuestions();
        }
    };

    const finishQuestions = async () => {
        setLoading(true);
        // Prepare data for analysis
        const qaPairs = questions.map(q => ({
            question: q.scenario,
            answer: answers[q.id] || "No Choice"
        }));

        try {
            const result = await analyzeDecisionAlignment(context, qaPairs);
            setAlignment(result);
            setStep('analysis');
        } catch (e) {
            console.error(e);
            onComplete(); // Skip visualization if analysis fails
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/90 backdrop-blur-md">
                <Loader2 className="animate-spin text-cyan-500 mb-4" size={48} />
                <p className="text-cyan-400 font-mono animate-pulse">Constructing Simulation Matrix...</p>
            </div>
        );
    }

    if (step === 'prompt') {
        return (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-6">
                <div className="max-w-xl w-full bg-[#1e293b] border border-cyan-500/30 rounded-xl p-8 shadow-2xl animate-in zoom-in duration-300">
                    <div className="flex justify-center mb-6">
                        <div className="p-4 bg-cyan-900/30 rounded-full text-cyan-400">
                            <BrainCircuit size={48} />
                        </div>
                    </div>
                    <h2 className="text-2xl font-bold text-white text-center mb-4 font-history">
                        Step Inside The Scenario
                    </h2>
                    <p className="text-gray-300 text-center mb-8 leading-relaxed">
                        Before we reveal the historical or factual perspectives, would you like to navigate this situation yourself? 
                        <br/><br/>
                        We will present you with blind ethical choices to see where your own moral compass aligns.
                    </p>
                    <div className="flex gap-4">
                        <button 
                            onClick={onSkip}
                            className="flex-1 py-3 rounded-lg border border-gray-600 text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
                        >
                            Skip & Show Analysis
                        </button>
                        <button 
                            onClick={startExploration}
                            className="flex-1 py-3 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold shadow-lg shadow-cyan-900/20 transition-all transform hover:scale-105"
                        >
                            Enter Simulation
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (step === 'questions' && questions.length > 0) {
        const q = questions[currentQuestionIndex];
        return (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-6">
                <div className="max-w-2xl w-full bg-[#0f172a] border border-gray-700 rounded-xl overflow-hidden shadow-2xl animate-in slide-in-from-right duration-300">
                    <div className="bg-gray-800/50 p-4 flex justify-between items-center border-b border-gray-700">
                        <span className="text-xs text-gray-400 uppercase tracking-widest">Decision Point {currentQuestionIndex + 1} / {questions.length}</span>
                        <div className="flex gap-1">
                            {questions.map((_, i) => (
                                <div key={i} className={`w-2 h-2 rounded-full ${i === currentQuestionIndex ? 'bg-cyan-500' : i < currentQuestionIndex ? 'bg-gray-400' : 'bg-gray-700'}`}></div>
                            ))}
                        </div>
                    </div>
                    <div className="p-8">
                        <h3 className="text-xl text-white font-serif leading-relaxed mb-8 border-l-4 border-cyan-500 pl-4">
                            "{q.scenario}"
                        </h3>
                        <div className="space-y-4">
                            {q.options.map((opt) => (
                                <button
                                    key={opt.id}
                                    onClick={() => handleAnswer(q.id, opt.text)}
                                    className="w-full text-left p-4 rounded-lg bg-[#1e293b] border border-gray-700 text-gray-200 hover:bg-cyan-900/20 hover:border-cyan-500 hover:text-white transition-all group"
                                >
                                    <div className="flex items-center justify-between">
                                        <span>{opt.text}</span>
                                        <ChevronRight className="opacity-0 group-hover:opacity-100 text-cyan-400 transition-opacity" size={20} />
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (step === 'analysis' && alignment) {
        return (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 overflow-y-auto">
                <div className="max-w-4xl w-full bg-[#0f172a] border border-cyan-500/30 rounded-2xl p-8 shadow-2xl animate-in fade-in zoom-in duration-500 my-8">
                    
                    <div className="text-center mb-8">
                        <div className="inline-block p-3 bg-green-500/10 rounded-full text-green-400 mb-4">
                            <Check size={32} />
                        </div>
                        <h2 className="text-3xl font-bold text-white mb-2 font-history">Simulation Complete</h2>
                        <p className="text-gray-400">Here is where you stand in history.</p>
                    </div>

                    <div className="bg-[#1e293b]/50 p-6 rounded-xl border border-gray-700 mb-8">
                        <h3 className="text-cyan-400 text-sm font-bold uppercase tracking-widest mb-3 flex items-center gap-2">
                            <BrainCircuit size={16} /> Your Strategic Profile
                        </h3>
                        <p className="text-gray-200 text-lg leading-relaxed italic">
                            "{alignment.userSummary}"
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                        {alignment.alignments.map((align, idx) => (
                            <div key={idx} className="bg-[#1e293b] p-6 rounded-xl border border-gray-700 relative overflow-hidden">
                                <div 
                                    className="absolute bottom-0 left-0 h-1 bg-cyan-500 transition-all duration-1000"
                                    style={{ width: `${align.matchPercentage}%` }}
                                ></div>
                                <div className="flex justify-between items-start mb-4">
                                    <h4 className="text-xl font-bold text-white">{align.groupName}</h4>
                                    <span className="text-2xl font-mono font-bold text-cyan-500">{align.matchPercentage}%</span>
                                </div>
                                <p className="text-sm text-gray-400">
                                    {align.reasoning}
                                </p>
                            </div>
                        ))}
                    </div>

                    <div className="flex justify-center">
                        <button 
                            onClick={onComplete}
                            className="px-8 py-3 bg-white text-black font-bold rounded-full hover:bg-gray-200 transition-colors shadow-[0_0_20px_rgba(255,255,255,0.2)] flex items-center gap-2"
                        >
                            Reveal Full Analysis <ChevronRight size={20} />
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return null;
};

export default DecisionExploration;