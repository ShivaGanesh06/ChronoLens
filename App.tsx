import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { AppMode, HistoryPersona, TruthAnalysis, WhatIfScenario, TimeCrossReaction, CulturalPerspective } from './types';
import { analyzeHistoricalContext, analyzeParallelTruths, generateWhatIfScenario, generateTimeCrossReactions, generateEventVisualization, generateCrossCultureReactions } from './services/geminiService';
import HistoryOverlay from './components/HistoryOverlay';
import TruthPrism from './components/TruthPrism';
import WhatIfSimulation from './components/WhatIfSimulation';
import TimeCrossOverlay from './components/TimeCrossOverlay';
import GeneratedImageOverlay from './components/GeneratedImageOverlay';
import DecisionExploration from './components/DecisionExploration';
import CrossCultureOverlay from './components/CrossCultureOverlay';
import { Clock, Globe, Upload, Camera, Search, MapPin, GitBranch, Hourglass, Image as ImageIcon, Video, StopCircle, Globe2, Mic, Menu, X } from 'lucide-react';

// Speech Recognition Type
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

// Red Marker Icon
const redIcon = L.icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Custom Ripple Icon for selected location (Larger and Centered)
// The color is controlled via CSS variables in index.html set by App.tsx
const rippleIcon = L.divIcon({
  className: 'custom-ripple-icon',
  html: `<div class="water-ripple"></div>`,
  iconSize: [40, 40],
  iconAnchor: [20, 20] // Center of the div
});

// Component to handle map clicks & movement
const MapController = ({ 
    setPos, 
    centerPos 
}: { 
    setPos: (pos: { lat: number, lng: number }) => void, 
    centerPos: { lat: number, lng: number } | null 
}) => {
    const map = useMap();
    const [position, setPosition] = useState<L.LatLng | null>(null);

    useMapEvents({
        click(e) {
            setPosition(e.latlng);
            setPos(e.latlng);
            map.flyTo(e.latlng, map.getZoom(), { duration: 1.5 });
        },
    });

    useEffect(() => {
        if (centerPos) {
            map.flyTo(centerPos, 10, { duration: 2 });
            setPosition(new L.LatLng(centerPos.lat, centerPos.lng));
        }
    }, [centerPos, map]);

    return position === null ? null : (
        <>
            <Marker position={position} icon={redIcon}>
                <Popup className="font-mono">
                    <div className="text-xs">
                        <strong>COORDINATES LOCKED</strong><br/>
                        {position.lat.toFixed(4)}, {position.lng.toFixed(4)}
                    </div>
                </Popup>
            </Marker>
            {/* Ripple Effect Marker placed under the main marker */}
            <Marker position={position} icon={rippleIcon} zIndexOffset={-10} />
        </>
    );
}

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.HISTORY);
  const [selectedLocation, setSelectedLocation] = useState<{lat: number, lng: number} | null>(null);
  
  // Mobile Panel State
  const [isPanelOpen, setIsPanelOpen] = useState(true);

  // Media State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [contextText, setContextText] = useState<string>('');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [timeCrossEra, setTimeCrossEra] = useState<string>('Ancient Rome'); // Default
  
  // Analysis State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showDecisionExploration, setShowDecisionExploration] = useState(false);
  
  const [historyResult, setHistoryResult] = useState<HistoryPersona[] | null>(null);
  const [truthResult, setTruthResult] = useState<TruthAnalysis | null>(null);
  const [whatIfResult, setWhatIfResult] = useState<WhatIfScenario | null>(null);
  const [timeCrossResult, setTimeCrossResult] = useState<TimeCrossReaction[] | null>(null);
  const [crossCultureResult, setCrossCultureResult] = useState<CulturalPerspective[] | null>(null);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);

  // --- Dynamic Theme Effect ---
  useEffect(() => {
      const root = document.documentElement;
      let color = 'rgba(239, 68, 68, 0.6)'; // Default Red
      
      switch (mode) {
          case AppMode.HISTORY:
              color = 'rgba(212, 175, 55, 0.8)'; // Gold
              break;
          case AppMode.TIMECROSS:
              color = 'rgba(245, 158, 11, 0.8)'; // Amber
              break;
          case AppMode.TRUTH:
              color = 'rgba(6, 182, 212, 0.8)'; // Cyan
              break;
          case AppMode.CROSS_CULTURE:
              color = 'rgba(16, 185, 129, 0.8)'; // Emerald
              break;
      }
      root.style.setProperty('--ripple-color', color);
  }, [mode]);


  // --- Handlers ---

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadedImage(reader.result as string);
        setIsCameraActive(false);
      };
      reader.readAsDataURL(file);
    }
  };

  // Voice Input Logic
  const startListening = () => {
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
            setContextText(prev => prev + (prev ? ' ' : '') + transcript);
        };
        recognition.start();
    } else {
        alert("Speech recognition not supported in this browser.");
    }
  };

  // Camera Logic
  const startCamera = async () => {
      try {
          setUploadedImage(null); // Clear previous image
          setIsCameraActive(true);
          setTimeout(async () => {
              if (videoRef.current) {
                  const stream = await navigator.mediaDevices.getUserMedia({ video: true });
                  videoRef.current.srcObject = stream;
              }
          }, 100);
      } catch (err) {
          console.error("Camera error", err);
          alert("Could not access camera.");
          setIsCameraActive(false);
      }
  };

  const stopCamera = () => {
      if (videoRef.current && videoRef.current.srcObject) {
          const stream = videoRef.current.srcObject as MediaStream;
          stream.getTracks().forEach(track => track.stop());
      }
      setIsCameraActive(false);
  };

  const captureImage = () => {
      if (videoRef.current) {
          const canvas = document.createElement('canvas');
          canvas.width = videoRef.current.videoWidth;
          canvas.height = videoRef.current.videoHeight;
          canvas.getContext('2d')?.drawImage(videoRef.current, 0, 0);
          const dataUrl = canvas.toDataURL('image/jpeg');
          setUploadedImage(dataUrl);
          stopCamera();
      }
  };

  // Step 1: Trigger the Analysis Flow (Interrupted by Decision Exploration if applicable)
  const initiateAnalysisFlow = () => {
      // Basic Validations
      if (mode === AppMode.HISTORY) {
            if (!selectedLocation) {
                alert("Pinpoint the location on the map to proceed.");
                return;
            }
            if (!contextText.trim()) {
                alert("Please provide an Event Description.");
                return;
            }
      } else if (mode === AppMode.TRUTH || mode === AppMode.CROSS_CULTURE) {
           if (!contextText && !uploadedImage) {
                 alert("Provide text or an image to analyze.");
                 return;
            }
      } else if (mode === AppMode.TIMECROSS) {
           if (!contextText && !uploadedImage) {
                 alert("Provide a modern image or description to analyze.");
                 return;
            }
      }

      // If text is provided in relevant modes, offer Decision Exploration
      // NOTE: Decision Exploration REMOVED for AppMode.HISTORY as per user request
      if ((mode === AppMode.TRUTH || mode === AppMode.CROSS_CULTURE) && contextText.trim().length > 10) {
          setShowDecisionExploration(true);
      } else {
          // Skip directly to analysis
          executeAnalysis(); 
      }
  };

  // Step 2: The Actual Data Fetching
  const executeAnalysis = async () => {
    setShowDecisionExploration(false); // Close decision modal if open
    setIsAnalyzing(true);
    // On Mobile, close the panel after search to show results/map
    if (window.innerWidth < 768) {
        setIsPanelOpen(false);
    }
    
    try {
        if (mode === AppMode.HISTORY) {
            const results = await analyzeHistoricalContext(
                uploadedImage,
                selectedLocation!,
                contextText 
            );
            setHistoryResult(results.personas);
            if (results.location) {
                setSelectedLocation(results.location);
            }
        } else if (mode === AppMode.TIMECROSS) {
            const results = await generateTimeCrossReactions(uploadedImage, contextText, timeCrossEra, selectedLocation);
            setTimeCrossResult(results);
        } else if (mode === AppMode.CROSS_CULTURE) {
            const results = await generateCrossCultureReactions(uploadedImage, contextText, selectedLocation);
            setCrossCultureResult(results);
        } else {
            // Truth Mode
            const results = await analyzeParallelTruths(uploadedImage, contextText, selectedLocation);
            setTruthResult(results);
        }
    } catch (error) {
        console.error(error);
        alert("Temporal/Data Link Failed. Check Console.");
    } finally {
        setIsAnalyzing(false);
    }
  };

  const executeWhatIf = async () => {
      if (!contextText.trim()) {
          alert("Please describe the event first.");
          return;
      }
      setIsAnalyzing(true);
      try {
          const scenario = await generateWhatIfScenario(contextText);
          setWhatIfResult(scenario);
      } catch (e) {
          console.error(e);
          alert("Simulation failed.");
      } finally {
          setIsAnalyzing(false);
      }
  };

  const executeTruthViz = async () => {
      if (!contextText.trim()) {
          alert("Describe the context to visualize.");
          return;
      }
      setIsAnalyzing(true);
      try {
          const imgUrl = await generateEventVisualization(contextText);
          if (imgUrl) {
              setGeneratedImage(imgUrl);
          } else {
              alert("Visual construction failed.");
          }
      } catch (e) {
          console.error(e);
      } finally {
          setIsAnalyzing(false);
      }
  };

  // --- Render Helpers ---

  const getMapTiles = () => {
      return "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
  };

  const getModeColor = () => {
      if (mode === AppMode.HISTORY) return 'from-[#b8860b] to-[#d4af37]';
      if (mode === AppMode.TIMECROSS) return 'from-amber-700 to-amber-500';
      if (mode === AppMode.CROSS_CULTURE) return 'from-emerald-700 to-emerald-500';
      return 'from-cyan-600 to-cyan-400';
  }

  return (
    <div className="relative w-full h-full flex flex-col font-sans">
      
      {/* 1. Background Map Layer (Full Screen) */}
      <div className="absolute inset-0 z-0 w-full h-full">
          <MapContainer 
            center={[20.5937, 78.9629]} 
            zoom={4} 
            scrollWheelZoom={true} 
            // Important: Remove inline style to allow CSS class to handle full height
            className="leaflet-container"
            zoomControl={false}
          >
            <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                url={getMapTiles()}
            />
            <MapController setPos={setSelectedLocation} centerPos={selectedLocation} />
          </MapContainer>
      </div>

      {/* 2. Top Bar (Mode Switcher) */}
      {/* Hidden on very small screens if needed, or scrollable */}
      <div className="z-10 absolute top-0 left-0 w-full p-2 md:p-4 pointer-events-none flex justify-center">
          <div className="pointer-events-auto bg-[#0f172a]/90 backdrop-blur border border-white/10 rounded-full p-1 flex gap-2 shadow-2xl overflow-x-auto max-w-[95vw] scrollbar-hide">
              <button 
                onClick={() => setMode(AppMode.HISTORY)}
                className={`flex items-center gap-2 px-4 md:px-6 py-2 rounded-full transition-all duration-300 whitespace-nowrap text-xs md:text-sm ${mode === AppMode.HISTORY ? 'bg-[#d4af37] text-black font-bold shadow-lg' : 'text-gray-400 hover:text-white'}`}
              >
                  <Clock size={16} /> <span className="hidden md:inline">HISTORY</span>
              </button>
              <button 
                onClick={() => setMode(AppMode.TIMECROSS)}
                className={`flex items-center gap-2 px-4 md:px-6 py-2 rounded-full transition-all duration-300 whitespace-nowrap text-xs md:text-sm ${mode === AppMode.TIMECROSS ? 'bg-amber-600 text-white font-bold shadow-lg' : 'text-gray-400 hover:text-white'}`}
              >
                  <Hourglass size={16} /> <span className="hidden md:inline">TIME-CROSS</span>
              </button>
              <button 
                onClick={() => setMode(AppMode.CROSS_CULTURE)}
                className={`flex items-center gap-2 px-4 md:px-6 py-2 rounded-full transition-all duration-300 whitespace-nowrap text-xs md:text-sm ${mode === AppMode.CROSS_CULTURE ? 'bg-emerald-600 text-white font-bold shadow-lg' : 'text-gray-400 hover:text-white'}`}
              >
                  <Globe2 size={16} /> <span className="hidden md:inline">CULTURE</span>
              </button>
              <button 
                onClick={() => setMode(AppMode.TRUTH)}
                className={`flex items-center gap-2 px-4 md:px-6 py-2 rounded-full transition-all duration-300 whitespace-nowrap text-xs md:text-sm ${mode === AppMode.TRUTH ? 'bg-cyan-500 text-black font-bold shadow-lg' : 'text-gray-400 hover:text-white'}`}
              >
                  <Globe size={16} /> <span className="hidden md:inline">TRUTH</span>
              </button>
          </div>
      </div>

      {/* Mobile Menu Toggle (Visible only on mobile) */}
      <button 
        onClick={() => setIsPanelOpen(!isPanelOpen)}
        className="md:hidden absolute top-20 left-4 z-20 p-2 bg-[#0f172a] border border-white/20 rounded-full text-white shadow-lg"
      >
        {isPanelOpen ? <X size={24}/> : <Menu size={24}/>}
      </button>

      {/* 3. Side Panel (Controls) */}
      {/* Responsive adjustments: Full width on mobile, fixed width on desktop */}
      <div className={`
          z-10 absolute top-24 md:top-24 left-0 md:left-4 
          w-full md:w-96 
          bg-[#0f172a]/95 md:bg-[#0f172a]/90 backdrop-blur-md 
          border-y md:border border-white/10 md:rounded-xl 
          p-6 shadow-2xl transition-transform duration-300 ease-in-out
          flex flex-col max-h-[70vh] md:max-h-[85vh] overflow-y-auto group scrollbar-hide
          ${isPanelOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r via-white/20 from-transparent to-transparent opacity-50"></div>
          
          <div className="flex justify-between items-center mb-4">
            <h2 className={`text-xl md:text-2xl font-bold flex items-center gap-2 
                ${mode === AppMode.HISTORY ? 'text-[#d4af37] font-history' : 
                    mode === AppMode.TIMECROSS ? 'text-amber-500 font-history' : 
                    mode === AppMode.CROSS_CULTURE ? 'text-emerald-500 font-history' :
                    'text-cyan-400 font-mono'}`}>
                {mode === AppMode.HISTORY && <Clock size={24}/>}
                {mode === AppMode.TIMECROSS && <Hourglass size={24}/>}
                {mode === AppMode.CROSS_CULTURE && <Globe2 size={24}/>}
                {mode === AppMode.TRUTH && <Globe size={24}/>}
                
                {mode === AppMode.HISTORY ? 'TEMPORAL ANCHOR' : 
                mode === AppMode.TIMECROSS ? 'CHRONO BRIDGE' :
                mode === AppMode.CROSS_CULTURE ? 'CULTURE PRISM' :
                'INFO PARSER'}
            </h2>
            {/* Close button inside panel for mobile */}
            <button onClick={() => setIsPanelOpen(false)} className="md:hidden text-gray-400">
                <X size={20} />
            </button>
          </div>

          <div className="space-y-6">
              
              {/* Media Input Area */}
              <div>
                  <label className="block text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider flex justify-between items-center">
                      <span>Input Source</span>
                      {isCameraActive && <span className="text-red-500 animate-pulse flex items-center gap-1">● REC</span>}
                  </label>
                  
                  <div className="flex gap-2 mb-2 h-32 md:h-40">
                    {/* Upload/Camera Toggle Box */}
                    {isCameraActive ? (
                        <div className="flex-1 relative bg-black rounded overflow-hidden border border-gray-600">
                             <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                             <div className="absolute bottom-2 left-0 w-full flex justify-center gap-2">
                                <button onClick={captureImage} className="p-2 bg-white rounded-full text-black hover:scale-110 transition-transform"><Camera size={20}/></button>
                                <button onClick={stopCamera} className="p-2 bg-red-600 rounded-full text-white hover:bg-red-700"><StopCircle size={20}/></button>
                             </div>
                        </div>
                    ) : (
                        <div className="flex-1 flex flex-col gap-2">
                             <button 
                                onClick={() => fileInputRef.current?.click()}
                                className="flex-1 border border-dashed border-gray-600 rounded flex flex-col items-center justify-center text-gray-400 hover:border-white hover:bg-white/5 hover:text-white transition-all relative overflow-hidden"
                            >
                                {uploadedImage ? (
                                    <img src={uploadedImage} alt="Preview" className="absolute inset-0 w-full h-full object-cover" />
                                ) : (
                                    <>
                                        <Upload size={24} className="mb-2 opacity-50" />
                                        <span className="text-xs">Upload File</span>
                                    </>
                                )}
                            </button>
                            <button 
                                onClick={startCamera}
                                className="h-10 border border-gray-700 bg-gray-800 rounded flex items-center justify-center gap-2 text-xs text-gray-300 hover:text-white hover:bg-gray-700"
                            >
                                <Video size={14} /> Use Live Camera
                            </button>
                        </div>
                    )}
                    <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept="image/*" />
                  </div>

                  <div className="relative">
                      <textarea 
                        value={contextText}
                        onChange={(e) => setContextText(e.target.value)}
                        placeholder={
                            mode === AppMode.HISTORY ? "Describe the Event..." : 
                            mode === AppMode.TIMECROSS ? "Describe a Modern Event..." :
                            mode === AppMode.CROSS_CULTURE ? "Event to interpret..." :
                            "Paste news article..."
                        }
                        className="w-full bg-[#1e293b] border border-gray-700 rounded p-3 text-sm text-white focus:outline-none focus:border-white/30 h-20 md:h-24 resize-none transition-colors pr-12"
                      />
                      <button 
                        onClick={startListening}
                        className={`absolute right-2 bottom-2 p-2 rounded-full transition-all ${isListening ? 'bg-red-500 text-white animate-pulse' : 'bg-gray-700 text-gray-400 hover:text-white'}`}
                      >
                        <Mic size={16} />
                      </button>
                  </div>
              </div>

              {/* Time-Cross Specific Inputs */}
              {mode === AppMode.TIMECROSS && (
                  <div className="animate-in fade-in slide-in-from-left-4 duration-300">
                      <label className="block text-xs font-bold text-gray-500 mb-2 uppercase">Target Era/Timeline</label>
                      <input 
                        type="text"
                        value={timeCrossEra}
                        onChange={(e) => setTimeCrossEra(e.target.value)}
                        placeholder="e.g. 1942 India, Ancient Rome"
                        className="w-full bg-[#111] border border-gray-700 rounded px-3 py-2 text-white text-sm focus:border-amber-500 outline-none"
                      />
                  </div>
              )}

              {/* Action Buttons */}
              <div className="space-y-3 pb-8 md:pb-0">
                <button 
                    onClick={initiateAnalysisFlow}
                    disabled={isAnalyzing}
                    className={`w-full py-4 rounded-lg font-bold text-lg tracking-wider transition-all shadow-lg flex items-center justify-center gap-2 bg-gradient-to-r text-black hover:scale-[1.02] hover:shadow-xl
                        ${isAnalyzing ? 'bg-gray-600 cursor-not-allowed grayscale' : getModeColor()}`}
                >
                    {isAnalyzing ? (
                        <span className="animate-pulse flex items-center gap-2"><Clock size={18} className="animate-spin"/> PROCESSING...</span>
                    ) : (
                        <>
                            <Search size={20} strokeWidth={3} />
                            {mode === AppMode.HISTORY ? 'INITIATE' : 
                             mode === AppMode.TIMECROSS ? 'BRIDGE' :
                             mode === AppMode.CROSS_CULTURE ? 'INTERPRET' :
                             'DECONSTRUCT'}
                        </>
                    )}
                </button>

                {/* Sub-Actions */}
                <div className="grid grid-cols-1 gap-2">
                    {mode === AppMode.HISTORY && (
                        <button 
                            onClick={executeWhatIf}
                            disabled={isAnalyzing}
                            className="w-full py-3 rounded-lg font-bold text-xs tracking-wider transition-all border border-[#a855f7] text-[#a855f7] hover:bg-[#a855f7] hover:text-white flex items-center justify-center gap-2"
                        >
                            <GitBranch size={16} /> SIMULATE "WHAT IF?"
                        </button>
                    )}
                    
                    {mode === AppMode.TRUTH && (
                        <button 
                            onClick={executeTruthViz}
                            disabled={isAnalyzing}
                            className="w-full py-3 rounded-lg font-bold text-xs tracking-wider transition-all border border-green-500 text-green-500 hover:bg-green-500 hover:text-white flex items-center justify-center gap-2"
                        >
                            <ImageIcon size={16} /> VISUALIZE REALITY
                        </button>
                    )}
                </div>
              </div>

              {((mode === AppMode.HISTORY && !selectedLocation) || (mode !== AppMode.HISTORY && selectedLocation)) && (
                  <div className={`text-xs flex items-center gap-2 p-2 rounded border transition-all ${!selectedLocation ? 'text-red-400 bg-red-900/20 border-red-900/50 animate-pulse' : 'text-emerald-400 bg-emerald-900/20 border-emerald-900/50'}`}>
                      <MapPin size={12} /> 
                      {!selectedLocation ? "Pin location on map required" : `Location Locked: ${selectedLocation.lat.toFixed(2)}, ${selectedLocation.lng.toFixed(2)}`}
                  </div>
              )}
          </div>
      </div>

      {/* 5. Overlay Modals */}
      
      {showDecisionExploration && (
          <DecisionExploration 
            context={contextText}
            onComplete={executeAnalysis}
            onSkip={executeAnalysis}
          />
      )}

      {historyResult && (
          <HistoryOverlay 
            year={0} // Dynamically handled by AI now
            personas={historyResult} 
            onClose={() => setHistoryResult(null)} 
          />
      )}

      {truthResult && (
          <TruthPrism 
            analysis={truthResult} 
            onClose={() => setTruthResult(null)} 
          />
      )}

      {whatIfResult && (
          <WhatIfSimulation 
            scenario={whatIfResult} 
            onClose={() => setWhatIfResult(null)} 
          />
      )}

      {timeCrossResult && (
          <TimeCrossOverlay 
            reactions={timeCrossResult}
            onClose={() => setTimeCrossResult(null)}
          />
      )}

      {crossCultureResult && (
          <CrossCultureOverlay 
            perspectives={crossCultureResult}
            onClose={() => setCrossCultureResult(null)}
          />
      )}

      {generatedImage && (
          <GeneratedImageOverlay 
            imageUrl={generatedImage} 
            prompt={contextText} 
            onClose={() => setGeneratedImage(null)} 
          />
      )}

    </div>
  );
};

export default App;