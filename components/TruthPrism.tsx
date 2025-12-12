import React, { useState, useEffect } from 'react';
import { TruthAnalysis } from '../types';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { Share2, ShieldCheck, ArrowRightLeft, X, Volume2, Square } from 'lucide-react';

interface TruthPrismProps {
    analysis: TruthAnalysis;
    onClose: () => void;
}

const COLORS = ['#06b6d4', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981'];

const TruthPrism: React.FC<TruthPrismProps> = ({ analysis, onClose }) => {
    const [speaking, setSpeaking] = useState(false);
    
    // Transform data for Pie Chart (Bias Composition)
    const chartData = [
        { name: 'Neutral Spectator', value: analysis.neutralSpectator.biasScore },
        ...analysis.nodes.map(node => ({
            name: node.title,
            value: node.biasScore
        }))
    ];

    useEffect(() => {
        return () => {
            window.speechSynthesis.cancel();
        };
    }, []);

    const handleSpeakTruth = () => {
        if (speaking) {
            window.speechSynthesis.cancel();
            setSpeaking(false);
            return;
        }

        window.speechSynthesis.cancel();
        const textToRead = `Objective Truth Assessment: ${analysis.actualTruth}. Misinformation Risk Level: ${analysis.misinformationRisk}.`;
        const utterance = new SpeechSynthesisUtterance(textToRead);
        utterance.onend = () => setSpeaking(false);
        window.speechSynthesis.speak(utterance);
        setSpeaking(true);
    };

    return (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#050a14]/90 backdrop-blur-md p-4 overflow-hidden">
             <div className="w-full max-w-7xl h-[90vh] bg-[#0f172a] border border-cyan-500/30 rounded-xl shadow-[0_0_50px_rgba(6,182,212,0.1)] flex flex-col relative overflow-hidden animate-in fade-in zoom-in duration-300">
                
                {/* Decoration Lines */}
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-cyan-500 to-transparent"></div>
                
                {/* Close Button */}
                <button onClick={onClose} className="absolute top-4 right-4 text-cyan-400 hover:text-white z-50 font-mono text-sm bg-cyan-950/80 px-3 py-1 rounded border border-cyan-500/20 backdrop-blur-md flex items-center gap-2 hover:bg-cyan-900/80 transition-all">
                    [ TERMINATE ] <X size={14} />
                </button>

                <div className="p-6 border-b border-cyan-500/10 shrink-0">
                    <h1 className="text-2xl md:text-3xl font-bold text-white mb-2 tracking-tighter flex items-center gap-3">
                        <Share2 className="text-cyan-400" />
                        TRUTH PRISM <span className="text-cyan-500/50 text-lg font-mono font-normal"> // DECONSTRUCTION</span>
                    </h1>
                    <div className="flex gap-4 items-center">
                        <div className={`px-3 py-1 rounded text-xs font-bold border ${analysis.misinformationRisk === 'HIGH' ? 'border-red-500 text-red-500 bg-red-500/10' : 'border-green-500 text-green-500 bg-green-500/10'}`}>
                            RISK LEVEL: {analysis.misinformationRisk}
                        </div>
                        <span className="text-gray-500 text-[10px] md:text-xs uppercase tracking-wider hidden md:inline-block">Bias = Distance from Objective Reality</span>
                    </div>
                </div>

                <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
                    {/* Left: Truth & Stats */}
                    <div className="w-full md:w-1/3 p-6 border-r border-cyan-500/10 flex flex-col overflow-y-auto bg-black/20 gap-6">
                        
                        <div className="p-6 bg-gradient-to-br from-green-900/20 to-black border border-green-500/30 rounded-xl shadow-lg shrink-0 relative group">
                            <div className="flex justify-between items-start mb-3">
                                <h3 className="text-green-400 text-xs font-bold flex items-center gap-2 uppercase tracking-widest">
                                    <ShieldCheck size={16} /> Objective Core (The Truth)
                                </h3>
                                <button 
                                    onClick={handleSpeakTruth}
                                    className="text-green-500/50 hover:text-green-400 transition-colors"
                                    title="Read Truth"
                                >
                                    {speaking ? <Square size={16} className="fill-current"/> : <Volume2 size={16} />}
                                </button>
                            </div>
                            <p className="text-gray-200 text-sm leading-relaxed font-serif">
                                {analysis.actualTruth}
                            </p>
                        </div>

                        <div className="flex-1 min-h-[300px] relative bg-[#1e293b]/30 rounded-xl p-4 border border-cyan-500/10 flex flex-col">
                             <h3 className="text-cyan-500/60 text-xs font-mono mb-2 uppercase text-center">Bias Distribution Model</h3>
                             <div className="flex-1 w-full min-h-0">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={chartData}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius="50%"
                                            outerRadius="80%"
                                            fill="#8884d8"
                                            paddingAngle={5}
                                            dataKey="value"
                                        >
                                            {chartData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', fontSize: '12px' }} />
                                        <Legend verticalAlign="bottom" height={36} wrapperStyle={{fontSize: '10px'}} />
                                    </PieChart>
                                </ResponsiveContainer>
                             </div>
                        </div>
                    </div>

                    {/* Right: Perspectives */}
                    <div className="w-full md:w-2/3 p-6 overflow-y-auto bg-[#0f172a]">
                        <div className="grid grid-cols-1 gap-6 pb-10">
                            
                            {/* Neutral Spectator Card */}
                            <div className="bg-[#1e293b]/50 rounded-xl p-6 border border-slate-700 relative overflow-hidden">
                                <div className="absolute left-0 top-0 bottom-0 w-1 bg-gray-500"></div>
                                <div className="flex justify-between items-center mb-4">
                                    <h3 className="text-lg font-bold text-gray-200">Neutral Spectator</h3>
                                    <div className="flex flex-col items-end">
                                        <span className="text-[10px] text-gray-500 uppercase">Divergence</span>
                                        <div className="w-32 h-2 bg-gray-700 rounded-full mt-1 overflow-hidden">
                                            <div className="h-full bg-gray-400 transition-all duration-1000" style={{width: `${analysis.neutralSpectator.biasScore}%`}}></div>
                                        </div>
                                        <span className="text-xs font-mono text-gray-400 mt-1">{analysis.neutralSpectator.biasScore}%</span>
                                    </div>
                                </div>
                                <p className="text-slate-300 text-sm italic leading-relaxed">"{analysis.neutralSpectator.summary}"</p>
                            </div>

                            {/* Node Cards */}
                            {analysis.nodes.map((node, idx) => {
                                const color = COLORS[(idx + 1) % COLORS.length];
                                return (
                                    <div key={node.id} className="group relative bg-[#1e293b] rounded-xl p-6 border border-slate-700 hover:border-cyan-500/50 transition-all duration-300">
                                        <div className="absolute left-0 top-0 bottom-0 w-1 transition-colors" style={{backgroundColor: color}}></div>
                                        
                                        <div className="flex flex-col md:flex-row justify-between md:items-start mb-4 gap-4">
                                            <div>
                                                <div className="flex items-center gap-2 mb-1 flex-wrap">
                                                    <h3 className="text-xl font-bold text-white">{node.title}</h3>
                                                    <ArrowRightLeft size={14} className="text-slate-600" />
                                                    <span className="text-xs text-cyan-500 font-mono uppercase bg-cyan-950/30 px-2 py-0.5 rounded border border-cyan-500/20">{node.viewpoint}</span>
                                                </div>
                                            </div>
                                            
                                            <div className="flex flex-col md:items-end min-w-[140px]">
                                                <span className="text-[10px] text-slate-500 uppercase tracking-wider">Distance From Truth</span>
                                                <div className="w-full h-3 bg-slate-800 rounded-full mt-1 overflow-hidden relative">
                                                    <div 
                                                        className="h-full transition-all duration-1000 shadow-[0_0_10px_rgba(0,0,0,0.5)]" 
                                                        style={{
                                                            width: `${node.biasScore}%`,
                                                            backgroundColor: color
                                                        }}
                                                    ></div>
                                                </div>
                                                <span className="text-sm font-mono font-bold mt-1" style={{color: color}}>{node.biasScore}% Divergence</span>
                                            </div>
                                        </div>
                                        
                                        <p className="text-slate-300 mb-4 leading-relaxed pl-2 italic text-sm border-l border-slate-700">
                                            "{node.summary}"
                                        </p>

                                        <div className="flex flex-wrap gap-2">
                                            {node.keyArguments.map((arg, i) => (
                                                <span key={i} className="px-3 py-1 bg-slate-900/50 rounded-full text-xs text-slate-400 border border-slate-800 hover:border-slate-600 transition-colors cursor-default">
                                                    {arg}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TruthPrism;