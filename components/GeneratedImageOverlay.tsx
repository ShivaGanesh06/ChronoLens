import React from 'react';
import { Download, X } from 'lucide-react';

interface GeneratedImageOverlayProps {
    imageUrl: string;
    prompt: string;
    onClose: () => void;
}

const GeneratedImageOverlay: React.FC<GeneratedImageOverlayProps> = ({ imageUrl, prompt, onClose }) => {
    return (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-xl p-6 animate-in fade-in duration-300">
            <div className="relative max-w-5xl w-full flex flex-col items-center">
                <button 
                    onClick={onClose}
                    className="absolute -top-12 right-0 text-gray-400 hover:text-white transition-colors"
                >
                    <X size={32} />
                </button>

                <div className="bg-[#111] border border-gray-800 rounded-lg p-2 shadow-2xl relative group">
                    <img 
                        src={imageUrl} 
                        alt="Generated Historical Scene" 
                        className="max-h-[80vh] w-auto object-contain rounded"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-6 rounded">
                        <p className="text-white font-serif italic text-lg mb-4">"{prompt}"</p>
                        <a 
                            href={imageUrl} 
                            download="chronoscope-vision.png"
                            className="inline-flex items-center gap-2 bg-white text-black px-4 py-2 rounded font-bold hover:bg-gray-200 transition-colors w-fit"
                        >
                            <Download size={18} /> Download Vision
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default GeneratedImageOverlay;