import React, { useState, useRef, useEffect } from 'react';
import { HistoryPersona, ChatMessage } from '../types';
import { chatWithPersona, generatePOVImage } from '../services/geminiService';
import { MessageSquare, User, Mic, Send, Glasses, X, Volume2, Square } from 'lucide-react';
import GeneratedImageOverlay from './GeneratedImageOverlay';

// Speech Recognition Type
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

interface HistoryOverlayProps {
    year: number;
    personas: HistoryPersona[];
    onClose: () => void;
}

const HistoryOverlay: React.FC<HistoryOverlayProps> = ({ year, personas, onClose }) => {
    const [selectedPersona, setSelectedPersona] = useState<HistoryPersona>(personas[0]);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [povImage, setPovImage] = useState<string | null>(null);
    const [generatingPov, setGeneratingPov] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);
    
    // TTS State
    const [speakingId, setSpeakingId] = useState<string | null>(null);

    useEffect(() => {
        // Initialize chat with the persona's opening statement
        setMessages([{
            id: 'init',
            sender: 'ai',
            senderName: selectedPersona.name,
            text: selectedPersona.initialPerspective,
            timestamp: Date.now()
        }]);
    }, [selectedPersona]);

    useEffect(() => {
        if(scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    // Cleanup speech when component unmounts
    useEffect(() => {
        return () => {
            window.speechSynthesis.cancel();
        };
    }, []);

    const handleSend = async () => {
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

        // Convert messages for API history
        const apiHistory = messages.map(m => ({
            role: m.sender === 'user' ? 'user' : 'model',
            content: m.text
        }));

        try {
            const responseText = await chatWithPersona(apiHistory, input, selectedPersona);
            const aiMsg: ChatMessage = {
                id: (Date.now() + 1).toString(),
                sender: 'ai',
                senderName: selectedPersona.name,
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

    const handleVoiceInput = () => {
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            const recognition = new SpeechRecognition();
            recognition.continuous = false;
            recognition.interimResults = false;
            recognition.lang = 'en-US';

            recognition.onstart = () => setIsListening(true);
            recognition.onend = () => setIsListening(false);
            recognition.onerror = () => setIsListening(false);
            recognition.onresult = (event: any) => {
                const transcript = event.results[0][0].transcript;
                setInput(prev => prev + (prev ? ' ' : '') + transcript);
            };
            recognition.start();
        } else {
            alert("Speech recognition not supported in this browser.");
        }
    };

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

    const handleGeneratePOV = async (e: React.MouseEvent, persona: HistoryPersona) => {
        e.stopPropagation();
        setGeneratingPov(true);
        const img = await generatePOVImage(persona.name, persona.initialPerspective);
        setPovImage(img);
        setGeneratingPov(false);
    };

    return (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="w-full max-w-5xl h-[85vh] bg-[#1a1a1a] border border-[#d4af37] rounded-lg shadow-2xl flex flex-col md:flex-row overflow-hidden relative animate-in fade-in zoom-in duration-300">
                
                {/* Close Button */}
                <button onClick={onClose} className="absolute top-4 right-4 text-[#d4af37] hover:text-white z-50 bg-black/50 p-2 rounded-full backdrop-blur-md border border-[#d4af37]/30 transition-all hover:scale-110">
                    <X size={20} />
                </button>

                {/* Left: Persona Switcher */}
                <div className="w-full md:w-1/3 border-b md:border-b-0 md:border-r border-[#333] bg-[#111] p-4 flex flex-col gap-3 overflow-y-auto">
                    <h2 className="text-[#d4af37] font-history text-lg mb-2 text-center tracking-widest border-b border-[#333] pb-2 sticky top-0 bg-[#111] z-10 pt-2">
                        FIGURES OF {year || 'HISTORY'}
                    </h2>
                    {personas.map(p => (
                        <div key={p.id} className="relative group">
                            <button
                                onClick={() => setSelectedPersona(p)}
                                className={`w-full p-3 rounded-lg text-left transition-all duration-300 border ${
                                    selectedPersona.id === p.id 
                                    ? 'bg-[#d4af37]/20 border-[#d4af37] text-[#d4af37]' 
                                    : 'bg-[#222] border-transparent text-gray-400 hover:bg-[#333]'
                                }`}
                            >
                                <div className="flex items-center gap-3">
                                    <div className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center overflow-hidden border border-[#d4af37]/30 ${
                                        selectedPersona.id === p.id ? 'bg-[#d4af37] text-black' : 'bg-[#333]'
                                    }`}>
                                        {p.avatarUrl ? (
                                            <img src={p.avatarUrl} alt={p.name} className="w-full h-full object-cover" />
                                        ) : (
                                            <User size={16} />
                                        )}
                                    </div>
                                    <div className="overflow-hidden flex-1">
                                        <div className="font-bold text-sm truncate">{p.name}</div>
                                        <div className="text-xs opacity-70 uppercase tracking-wider truncate">{p.role}</div>
                                    </div>
                                </div>
                            </button>
                            {/* Spectacles Button */}
                            <button 
                                onClick={(e) => handleGeneratePOV(e, p)}
                                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-black/50 hover:bg-[#d4af37] text-white hover:text-black rounded-full opacity-0 group-hover:opacity-100 transition-all z-10"
                                title="See through their eyes"
                            >
                                <Glasses size={14} />
                            </button>
                        </div>
                    ))}
                    
                    <div className="mt-auto pt-4 text-xs text-gray-600 italic px-2 hidden md:block">
                        "Click the spectacles to see their reality."
                    </div>
                </div>

                {/* Right: Chat Interface */}
                <div className="w-full md:w-2/3 flex flex-col bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] relative">
                    {/* Header */}
                    <div className="p-4 border-b border-[#333] flex justify-between items-center bg-[#111]/90 backdrop-blur-sm sticky top-0 z-10">
                        <span className="text-gray-400 text-sm font-mono">CONNECTION ESTABLISHED</span>
                        <div className="flex flex-col items-end mr-10"> 
                             <div className="flex gap-2 items-center">
                                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                                <span className="text-[#d4af37] text-xs font-bold uppercase">Live Memory Feed</span>
                             </div>
                             <span className="text-gray-500 text-[10px] uppercase">{selectedPersona.role}</span>
                        </div>
                    </div>

                    {/* Messages */}
                    <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6">
                        {messages.map(m => (
                            <div key={m.id} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[85%] p-4 rounded-lg shadow-md relative group ${
                                    m.sender === 'user' 
                                    ? 'bg-[#d4af37] text-black rounded-tr-none' 
                                    : 'bg-[#222] border border-[#444] text-gray-200 rounded-tl-none'
                                }`}>
                                    {m.sender === 'ai' && (
                                        <div className="text-xs text-[#d4af37] font-bold mb-1 uppercase tracking-wider flex justify-between">
                                            <span>{m.senderName}</span>
                                            <button 
                                                onClick={() => handleSpeak(m.text, m.id)}
                                                className="opacity-50 hover:opacity-100 hover:text-white transition-opacity"
                                                title="Read Aloud"
                                            >
                                                {speakingId === m.id ? <Square size={12} className="fill-current"/> : <Volume2 size={12} />}
                                            </button>
                                        </div>
                                    )}
                                    <p className="leading-relaxed font-serif text-lg">
                                        {m.text}
                                    </p>
                                </div>
                            </div>
                        ))}
                        {loading && (
                            <div className="text-gray-500 text-sm italic animate-pulse ml-4">
                                Reconstructing audio patterns...
                            </div>
                        )}
                        {generatingPov && (
                            <div className="text-[#d4af37] text-sm italic animate-pulse ml-4 flex items-center gap-2">
                                <Glasses size={16} /> Rendering visual cortex data...
                            </div>
                        )}
                    </div>

                    {/* Input */}
                    <div className="p-4 bg-[#111] border-t border-[#333]">
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                                placeholder={`Ask ${selectedPersona.name} about their experience...`}
                                className="flex-1 bg-[#222] border border-[#444] text-white p-3 rounded focus:outline-none focus:border-[#d4af37] font-mono text-sm"
                            />
                            <button 
                                onClick={handleVoiceInput}
                                className={`p-3 rounded border border-[#444] transition-all ${isListening ? 'bg-red-500 text-white animate-pulse' : 'bg-[#222] text-gray-400 hover:text-white'}`}
                            >
                                <Mic size={20} />
                            </button>
                            <button 
                                onClick={handleSend}
                                className="p-3 bg-[#d4af37] text-black font-bold rounded hover:bg-[#b5952f] transition-colors"
                            >
                                <Send size={20} />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            
            {povImage && (
                <GeneratedImageOverlay 
                    imageUrl={povImage} 
                    prompt={`POV: ${selectedPersona.name}`} 
                    onClose={() => setPovImage(null)} 
                />
            )}
        </div>
    );
};

export default HistoryOverlay;