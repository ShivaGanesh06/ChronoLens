import React, { useState, useRef, useEffect } from 'react';
import { TimeCrossReaction, ChatMessage } from '../types';
import { debateWithHistoricalFigure } from '../services/geminiService';
import { Hourglass, User, MessageCircle, Zap, Send, Mic, X, Volume2, Square } from 'lucide-react';

interface TimeCrossOverlayProps {
    reactions: TimeCrossReaction[];
    onClose: () => void;
}

const TimeCrossOverlay: React.FC<TimeCrossOverlayProps> = ({ reactions, onClose }) => {
    const [debateMode, setDebateMode] = useState(false);
    
    // Debate Config State
    const [debateTopic, setDebateTopic] = useState('');
    const [targetName, setTargetName] = useState('');
    const [targetEra, setTargetEra] = useState('');
    const [hasStarted, setHasStarted] = useState(false);
    
    // Chat State
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    // TTS State
    const [speakingId, setSpeakingId] = useState<string | null>(null);

    // Cleanup speech on unmount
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

    // Auto-fill from a reaction card if user wants to debate one of them
    const selectReactionForDebate = (r: TimeCrossReaction) => {
        setTargetName(r.personaTitle);
        setTargetEra(r.era);
        setDebateMode(true);
    };

    const handleStartDebate = async () => {
        if(!debateTopic || !targetName || !targetEra) return;
        setHasStarted(true);
        setLoading(true);
        
        // Initial system message logic
        const initialGreeting = `I am ${targetName} from ${targetEra}. You wish to challenge me on "${debateTopic}"? Speak your mind, modern one, but expect no mercy for weak arguments.`;
        
        setMessages([{
            id: 'init',
            sender: 'ai',
            senderName: targetName,
            text: initialGreeting,
            timestamp: Date.now()
        }]);
        setLoading(false);
    };

    const handleSendMessage = async () => {
        if (!input.trim()) return;
        
        const userMsg: ChatMessage = {
            id: Date.now().toString(),
            sender: 'user',
            text: input,
            timestamp: Date.now()
        };
        
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setLoading(true);

        const apiHistory = messages.map(m => ({
            role: m.sender === 'user' ? 'user' : 'model',
            content: m.text
        }));

        try {
            const responseText = await debateWithHistoricalFigure(
                apiHistory, 
                input, 
                targetName, 
                targetEra, 
                debateTopic
            );
            
            const aiMsg: ChatMessage = {
                id: (Date.now() + 1).toString(),
                sender: 'ai',
                senderName: targetName,
                text: responseText,
                timestamp: Date.now()
            };
            setMessages(prev => [...prev, aiMsg]);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if(scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    return (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#000]/85 backdrop-blur-md p-4 overflow-hidden">
             <div className="w-full max-w-6xl flex flex-col items-center h-[90vh] relative bg-[#0f172a]/50 rounded-xl border border-gray-800 shadow-2xl overflow-hidden">
                
                {/* Close Button */}
                <button onClick={onClose} className="absolute top-4 right-4 text-white/50 hover:text-white z-50 p-2 bg-black/50 rounded-full hover:bg-amber-600 transition-all">
                    <X size={24} />
                </button>

                <div className="w-full p-6 text-center border-b border-gray-700 bg-[#0f172a]">
                    <div className="flex items-center justify-center gap-3 mb-2 text-amber-500 animate-pulse">
                        <Hourglass size={24} />
                        <span className="font-mono text-sm tracking-widest uppercase">Temporal Bridge Active</span>
                    </div>
                    <h1 className="text-3xl md:text-5xl font-history text-white text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-white to-amber-200">
                        {debateMode ? 'CHRONO-DEBATE: USER vs HISTORY' : 'TIME-CROSS REACTIONS'}
                    </h1>
                    
                    {!hasStarted && (
                        <button 
                            onClick={() => setDebateMode(!debateMode)}
                            className="mt-4 px-6 py-2 border border-amber-500 text-amber-500 rounded-full hover:bg-amber-500 hover:text-black transition-colors"
                        >
                            {debateMode ? '← Back to Reactions' : 'Challenge History (Debate Mode) →'}
                        </button>
                    )}
                </div>

                <div className="flex-1 w-full overflow-y-auto p-6 bg-[#111]/50">
                    {!debateMode ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 w-full">
                            {reactions.map((r, idx) => (
                                <div 
                                    key={idx} 
                                    className="bg-[#111] border border-gray-800 rounded-xl overflow-hidden hover:border-amber-500/50 transition-all duration-500 group flex flex-col h-full relative"
                                >
                                    <div className="h-2 bg-gradient-to-r from-amber-700 to-amber-500"></div>
                                    <div className="p-6 flex flex-col h-full relative z-10">
                                        <div className="absolute top-4 right-4 text-[40px] font-bold text-white/5 font-history select-none">
                                            {r.year}
                                        </div>

                                        <div className="mb-4">
                                            <div className="text-amber-500 text-xs font-bold uppercase tracking-wider mb-1">{r.era}</div>
                                            <div className="text-2xl font-history text-white leading-tight">{r.personaTitle}</div>
                                        </div>

                                        <div className="flex-1 mb-4">
                                            <div className="text-gray-500 text-xs italic mb-2 flex items-center gap-2">
                                                <span className="w-1.5 h-1.5 rounded-full bg-gray-500"></span>
                                                Emotional State: <span className="text-gray-300">{r.emotionalState}</span>
                                            </div>
                                            <p className="text-gray-300 text-sm leading-relaxed font-serif border-l border-amber-500/30 pl-3">
                                                "{r.reaction}"
                                            </p>
                                        </div>

                                        <div className="mt-auto space-y-2">
                                            <button 
                                                onClick={() => handleSpeak(r.reaction, idx.toString())}
                                                className={`w-full py-2 rounded text-xs font-bold uppercase transition-colors flex items-center justify-center gap-2 
                                                    ${speakingId === idx.toString() ? 'bg-amber-500 text-black' : 'bg-gray-800 text-amber-500 hover:bg-gray-700'}`}
                                            >
                                                 {speakingId === idx.toString() ? <><Square size={14} className="fill-current"/> Stop</> : <><Volume2 size={14} /> Listen</>}
                                            </button>
                                            
                                            <button 
                                                onClick={() => selectReactionForDebate(r)}
                                                className="w-full py-2 bg-transparent border border-amber-900 hover:bg-amber-900/50 text-gray-400 hover:text-white rounded text-xs font-bold uppercase transition-colors"
                                            >
                                                Debate this Persona
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="w-full max-w-4xl mx-auto bg-[#111] border border-gray-800 rounded-xl p-8 flex flex-col h-full">
                            {!hasStarted ? (
                                <div className="space-y-6 m-auto w-full max-w-lg">
                                    <h3 className="text-xl text-white font-mono text-center mb-6">Configure Your Opponent</h3>
                                    <input 
                                        type="text" 
                                        placeholder="Opponent Name (e.g. Martin Luther King, Julius Caesar)"
                                        className="w-full bg-[#222] border border-gray-700 p-4 rounded text-white focus:border-amber-500 outline-none"
                                        value={targetName}
                                        onChange={(e) => setTargetName(e.target.value)}
                                    />
                                    <input 
                                        type="text" 
                                        placeholder="Era / Year (e.g. 1963, Ancient Rome)"
                                        className="w-full bg-[#222] border border-gray-700 p-4 rounded text-white focus:border-amber-500 outline-none"
                                        value={targetEra}
                                        onChange={(e) => setTargetEra(e.target.value)}
                                    />
                                    <input 
                                        type="text" 
                                        placeholder="Debate Topic (e.g. Freedom, War, Democracy)"
                                        className="w-full bg-[#222] border border-gray-700 p-4 rounded text-white focus:border-amber-500 outline-none"
                                        value={debateTopic}
                                        onChange={(e) => setDebateTopic(e.target.value)}
                                    />
                                    <button 
                                        onClick={handleStartDebate}
                                        disabled={loading}
                                        className="w-full py-4 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded flex items-center justify-center gap-2 text-lg shadow-lg hover:shadow-amber-900/50 transition-all"
                                    >
                                        {loading ? <Zap className="animate-spin"/> : <MessageCircle />}
                                        ENTER THE ARENA
                                    </button>
                                </div>
                            ) : (
                                <div className="flex flex-col h-full">
                                    {/* Chat Header */}
                                    <div className="border-b border-gray-800 pb-4 mb-4 flex justify-between items-center">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 bg-amber-500 rounded-full flex items-center justify-center text-black font-bold text-xl">
                                                {targetName.charAt(0)}
                                            </div>
                                            <div>
                                                <h2 className="text-xl font-bold text-white">{targetName}</h2>
                                                <div className="text-xs text-amber-500 uppercase tracking-widest">{targetEra}</div>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-xs text-gray-500 uppercase">Topic</div>
                                            <div className="text-gray-300 font-bold max-w-[200px] truncate">{debateTopic}</div>
                                        </div>
                                    </div>

                                    {/* Chat Area */}
                                    <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-6 pr-4">
                                        {messages.map(m => (
                                            <div key={m.id} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                                                <div className={`max-w-[80%] p-4 rounded-lg text-sm leading-relaxed ${
                                                    m.sender === 'user' 
                                                    ? 'bg-gray-800 text-white rounded-tr-none' 
                                                    : 'bg-amber-900/20 text-amber-100 border border-amber-500/20 rounded-tl-none font-serif'
                                                }`}>
                                                    <div className="flex justify-between items-start mb-1">
                                                        <span>{m.text}</span>
                                                    </div>
                                                    {m.sender === 'ai' && (
                                                        <div className="mt-2 flex justify-end">
                                                            <button 
                                                                onClick={() => handleSpeak(m.text, m.id)}
                                                                className="text-amber-500/50 hover:text-amber-500 transition-colors"
                                                                title="Listen"
                                                            >
                                                                {speakingId === m.id ? <Square size={14} className="fill-current"/> : <Volume2 size={14} />}
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                        {loading && (
                                            <div className="text-amber-500 text-sm italic animate-pulse">
                                                {targetName} is formulating a rebuttal...
                                            </div>
                                        )}
                                    </div>

                                    {/* Input Area */}
                                    <div className="pt-4 border-t border-gray-800 mt-4 flex gap-2">
                                        <input 
                                            type="text"
                                            value={input}
                                            onChange={(e) => setInput(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                                            placeholder="Type your argument..."
                                            className="flex-1 bg-[#222] border border-gray-700 rounded p-3 text-white focus:border-amber-500 outline-none"
                                        />
                                        <button 
                                            onClick={handleSendMessage}
                                            className="p-3 bg-amber-600 text-white rounded hover:bg-amber-700"
                                        >
                                            <Send size={20} />
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
             </div>
        </div>
    );
};

export default TimeCrossOverlay;