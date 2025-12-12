import React, { useState, useEffect } from 'react';
import { CulturalPerspective } from '../types';
import { Globe2, Scroll, BookOpen, Compass, X, Volume2, Square } from 'lucide-react';

interface CrossCultureOverlayProps {
    perspectives: CulturalPerspective[];
    onClose: () => void;
}

const CrossCultureOverlay: React.FC<CrossCultureOverlayProps> = ({ perspectives, onClose }) => {
    const [speakingId, setSpeakingId] = useState<string | null>(null);

    // Cleanup speech when component unmounts
    useEffect(() => {
        return () => {
            window.speechSynthesis.cancel();
        };
    }, []);

    const handleSpeak = (text: string, id: string) => {
        if (speakingId === id) {
            window.speechSynthesis.cancel();
            setSpeakingId(null);
            return;
        }

        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.onend = () => setSpeakingId(null);
        window.speechSynthesis.speak(utterance);
        setSpeakingId(id);
    };

    return (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#050a14]/95 backdrop-blur-md p-4 overflow-hidden">
             <div className="w-full max-w-7xl h-[90vh] flex flex-col items-center relative bg-[#0f172a] border border-gray-800 rounded-xl shadow-2xl overflow-hidden">
                
                {/* Header */}
                <div className="w-full p-6 text-center relative z-10 border-b border-gray-800 bg-[#0f172a]">
                     <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors bg-black/50 p-2 rounded-full hover:bg-emerald-600">
                        <X size={24} />
                     </button>
                     <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-emerald-900/30 border border-emerald-500/30 text-emerald-400 text-xs font-mono mb-2">
                        <Globe2 size={14} /> CROSS-CULTURE REACTION ENGINE
                     </div>
                     <h1 className="text-3xl md:text-5xl font-history text-transparent bg-clip-text bg-gradient-to-r from-emerald-200 via-white to-emerald-200">
                        Anthropological Prism
                     </h1>
                </div>

                {/* Content Grid */}
                <div className="flex-1 w-full overflow-y-auto p-6 bg-[#111]/50">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {perspectives.map((p, idx) => (
                            <div 
                                key={idx} 
                                className="group bg-[#0f172a] border border-gray-800 rounded-xl overflow-hidden hover:border-emerald-500/50 transition-all duration-500 flex flex-col relative"
                            >
                                {/* Decorative Era Tag */}
                                <div className="absolute top-4 right-4 text-[10px] font-bold uppercase tracking-widest text-gray-600 bg-black/50 px-2 py-1 rounded backdrop-blur">
                                    {p.era}
                                </div>

                                <div className="p-6 flex flex-col h-full">
                                    <div className="mb-4">
                                        <div className="w-12 h-12 rounded-full bg-emerald-900/20 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-3 group-hover:scale-110 transition-transform">
                                            {p.era.toLowerCase().includes('ancient') ? <Scroll size={24} /> : <Compass size={24} />}
                                        </div>
                                        <h3 className="text-xl font-bold text-white font-history">{p.culture}</h3>
                                        <div className="text-xs text-emerald-500/70 uppercase tracking-wider flex items-center gap-1 mt-1">
                                            <BookOpen size={12} /> Lens: {p.culturalLens}
                                        </div>
                                    </div>

                                    <div className="flex-1 relative mb-4">
                                        <div className="absolute top-0 bottom-0 left-0 w-[2px] bg-gradient-to-b from-emerald-900 to-transparent"></div>
                                        <p className="pl-4 text-gray-300 text-sm leading-relaxed font-serif italic">
                                            "{p.reaction}"
                                        </p>
                                    </div>

                                    <button 
                                        onClick={() => handleSpeak(p.reaction, p.id || idx.toString())}
                                        className={`mt-auto flex items-center justify-center gap-2 py-2 w-full rounded transition-all ${speakingId === (p.id || idx.toString()) ? 'bg-emerald-500 text-black' : 'bg-emerald-900/20 text-emerald-400 hover:bg-emerald-900/40'}`}
                                    >
                                        {speakingId === (p.id || idx.toString()) ? <><Square size={14} className="fill-current"/> Stop Reading</> : <><Volume2 size={14} /> Listen</>}
                                    </button>
                                </div>
                                <div className="h-1 bg-gradient-to-r from-emerald-900 via-emerald-600 to-emerald-900 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500"></div>
                            </div>
                        ))}
                    </div>
                </div>

             </div>
        </div>
    );
};

export default CrossCultureOverlay;