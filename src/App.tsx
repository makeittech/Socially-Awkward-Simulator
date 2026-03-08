import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { SCENARIOS } from './constants';
import { Scenario, Message, SimulationState } from './types';
import { ScenarioCard } from './components/ScenarioCard';
import { ChatInterface } from './components/ChatInterface';
import { AwkwardnessMeter } from './components/AwkwardnessMeter';
import { getNPCResponse, generateTTS, getHelpAdvice } from './services/gemini';
import { playPCMBase64 } from './utils/audio';
import { RefreshCw, ShieldAlert, Trophy, Home, Info, Volume2, VolumeX, LifeBuoy } from 'lucide-react';

declare global {
  interface Window {
    aistudio?: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

export default function App() {
  const [state, setState] = useState<SimulationState>({
    scenario: null,
    messages: [],
    awkwardness: 10,
    isGameOver: false,
    isWon: false,
    dismissedSuccess: false,
    feedback: null,
    isChallengeMode: false,
    zeroAwkwardnessCount: 0,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [hasCustomKey, setHasCustomKey] = useState(false);
  const [helpAdvice, setHelpAdvice] = useState<string | null>(null);
  const [isGettingHelp, setIsGettingHelp] = useState(false);

  useEffect(() => {
    const checkKey = async () => {
      if (window.aistudio?.hasSelectedApiKey) {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        setHasCustomKey(hasKey);
      }
    };
    checkKey();
  }, []);

  const handleSelectKey = async () => {
    if (window.aistudio?.openSelectKey) {
      await window.aistudio.openSelectKey();
      setHasCustomKey(true);
    }
  };

  // Challenge Mode: Awkwardness growth over time
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (state.scenario && !state.isGameOver && !isLoading && state.isChallengeMode) {
      interval = setInterval(() => {
        setState(prev => {
          const nextAwkwardness = Math.min(prev.awkwardness + 0.1, 100);
          const isGameOver = nextAwkwardness >= 100;
          
          return {
            ...prev,
            awkwardness: nextAwkwardness,
            isGameOver,
            feedback: isGameOver ? "The silence became unbearable. You've reached critical awkwardness." : prev.feedback
          };
        });
      }, 500); // Grow every 500ms
    }

    return () => clearInterval(interval);
  }, [state.scenario, state.isGameOver, isLoading, state.isChallengeMode]);

  const startScenario = async (scenario: Scenario) => {
    setState(prev => ({
      ...prev,
      scenario,
      messages: [{ role: 'model', text: scenario.initialMessage }],
      awkwardness: 15,
      isGameOver: false,
      isWon: false,
      dismissedSuccess: false,
      feedback: null,
      zeroAwkwardnessCount: 0,
    }));
    setHelpAdvice(null);

    const audioData = await generateTTS(scenario.initialMessage, scenario.voiceName);
    if (!isMuted && audioData) {
      playPCMBase64(audioData);
    }
  };

  const handleSendMessage = async (text: string) => {
    if (!state.scenario || state.isGameOver) return;

    const userMessage: Message = { role: 'user', text };
    const newMessages = [...state.messages, userMessage];
    
    setState(prev => ({ ...prev, messages: newMessages }));
    setIsLoading(true);
    setHelpAdvice(null);

    try {
      const response = await getNPCResponse(state.scenario, newMessages, state.awkwardness);
      
      const modelMessage: Message = {
        role: 'model',
        text: response.text,
        awkwardnessDelta: response.awkwardnessDelta,
        internalThought: response.internalThought,
        audioData: response.audioData,
      };

      if (!isMuted && response.audioData) {
        playPCMBase64(response.audioData);
      }

      const newAwkwardness = Math.min(Math.max(state.awkwardness + response.awkwardnessDelta, 0), 100);
      
      const newZeroCount = newAwkwardness === 0 ? state.zeroAwkwardnessCount + 1 : 0;
      const isSuccess = newZeroCount >= 2;
      const isGameOver = newAwkwardness >= 100 || response.isGameOver;

      setState(prev => ({
        ...prev,
        messages: [...prev.messages, modelMessage],
        awkwardness: newAwkwardness,
        zeroAwkwardnessCount: newZeroCount,
        isGameOver,
        isWon: prev.isWon || isSuccess,
        feedback: isSuccess && !prev.isWon
          ? "Incredible. You've achieved social nirvana. The interaction is perfectly natural."
          : (isGameOver ? (response.feedback || "You've reached critical awkwardness. The social fabric has dissolved.") : prev.feedback),
      }));
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const reset = () => {
    setState(prev => ({
      ...prev,
      scenario: null,
      messages: [],
      awkwardness: 10,
      isGameOver: false,
      isWon: false,
      dismissedSuccess: false,
      feedback: null,
      zeroAwkwardnessCount: 0,
    }));
    setHelpAdvice(null);
  };

  const dismissSuccess = () => {
    setState(prev => ({ ...prev, dismissedSuccess: true }));
  };

  const toggleChallengeMode = () => {
    setState(prev => ({ ...prev, isChallengeMode: !prev.isChallengeMode }));
  };

  const handleGetHelp = async () => {
    if (!state.scenario || state.isGameOver || isGettingHelp) return;
    setIsGettingHelp(true);
    try {
      const advice = await getHelpAdvice(state.scenario, state.messages, state.awkwardness);
      setHelpAdvice(advice);
    } catch (error) {
      console.error(error);
    } finally {
      setIsGettingHelp(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0b] text-zinc-100 selection:bg-blue-500/30">
      <div className="scanline" />
      
      <main className="max-w-5xl mx-auto px-6 py-12 relative z-20">
        {/* Header */}
        <header className="mb-12 flex justify-between items-end">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
              <span className="text-[10px] font-mono text-blue-500 uppercase tracking-[0.3em] font-bold">
                Social Dynamics Training Module v2.4
              </span>
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-white">
              Socially Awkward <span className="text-zinc-500 italic">Simulator</span>
            </h1>
          </div>
          
          {state.scenario && (
            <div className="flex items-center gap-4">
              <button
                onClick={() => setIsMuted(!isMuted)}
                className={`p-2 rounded-xl border transition-colors ${isMuted ? 'bg-red-500/10 border-red-500/30 text-red-400' : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'}`}
                title={isMuted ? "Unmute Audio" : "Mute Audio (Saves Quota)"}
              >
                {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              </button>
              {!hasCustomKey && (
                <button
                  onClick={handleSelectKey}
                  className="px-4 py-2 rounded-xl border border-blue-500/30 bg-blue-500/10 text-blue-400 text-[10px] font-mono uppercase tracking-widest hover:bg-blue-500/20 transition-colors"
                >
                  Use Own API Key
                </button>
              )}
              <button 
                onClick={reset}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-mono uppercase tracking-widest hover:bg-zinc-800 transition-colors"
              >
                <Home size={14} />
                Abort Sim
              </button>
            </div>
          )}
        </header>

        <AnimatePresence mode="wait">
          {!state.scenario ? (
            <motion.div
              key="selection"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              <div className="md:col-span-2 mb-4">
                <div className="p-8 rounded-3xl bg-blue-600/5 border border-blue-500/20 flex flex-col md:flex-row gap-8 items-center">
                  <div className="flex-1">
                    <h2 className="text-2xl font-bold mb-2">Welcome, Trainee.</h2>
                    <p className="text-zinc-400 leading-relaxed mb-6">
                      This simulator prepares you for the most harrowing environments known to humanity: 
                      <span className="text-zinc-200"> everyday social interactions.</span> Choose a scenario 
                      to begin your calibration.
                    </p>
                    
                    <button 
                      onClick={toggleChallengeMode}
                      className={`flex items-center gap-3 px-6 py-3 rounded-2xl border transition-all ${
                        state.isChallengeMode 
                          ? 'bg-red-500/10 border-red-500/50 text-red-400' 
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${state.isChallengeMode ? 'border-red-400' : 'border-zinc-600'}`}>
                        {state.isChallengeMode && <div className="w-2 h-2 bg-red-400 rounded-full" />}
                      </div>
                      <div className="text-left">
                        <div className="text-xs font-bold uppercase tracking-widest">Challenge Mode</div>
                        <div className="text-[10px] opacity-60">Cringe grows during silence</div>
                      </div>
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-4 w-full md:w-auto">
                    <div className="p-4 rounded-2xl bg-zinc-900/50 border border-zinc-800 text-center">
                      <div className="text-2xl font-bold text-white">{SCENARIOS.length}</div>
                      <div className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest">Modules</div>
                    </div>
                    <div className="p-4 rounded-2xl bg-zinc-900/50 border border-zinc-800 text-center">
                      <div className="text-2xl font-bold text-white">∞</div>
                      <div className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest">Anxiety</div>
                    </div>
                  </div>
                </div>
              </div>
              
              {SCENARIOS.map((s) => (
                <ScenarioCard key={s.id} scenario={s} onSelect={startScenario} />
              ))}
            </motion.div>
          ) : (
            <motion.div
              key="simulation"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-8"
            >
              {/* Sidebar Info */}
              <div className="lg:col-span-1 space-y-6">
                <div className="p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800 space-y-6">
                  <div>
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-xs font-mono text-zinc-500 uppercase tracking-widest">Live Status</h3>
                      {state.isChallengeMode && (
                        <span className="text-[9px] font-mono text-red-500 font-bold uppercase animate-pulse">
                          Challenge Active
                        </span>
                      )}
                    </div>
                    <AwkwardnessMeter value={state.awkwardness} />
                  </div>
                  
                  <div className="pt-6 border-t border-zinc-800/50">
                    <h3 className="text-xs font-mono text-zinc-500 uppercase tracking-widest mb-3">Scenario Protocol</h3>
                    <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800">
                      <h4 className="font-semibold text-sm mb-1">{state.scenario.title}</h4>
                      <p className="text-xs text-zinc-500 leading-relaxed">{state.scenario.description}</p>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-zinc-800/50">
                    <div className="flex items-center gap-2 text-blue-400 mb-2">
                      <Info size={14} />
                      <span className="text-[10px] font-mono uppercase tracking-widest font-bold">Training Tip</span>
                    </div>
                    <p className="text-[11px] text-zinc-400 italic leading-relaxed mb-4">
                      "Sometimes, saying nothing is worse than saying the wrong thing. But often, the wrong thing is much, much worse."
                    </p>
                    
                    {!state.isGameOver && !state.isWon && (
                      <div className="space-y-3">
                        <button
                          onClick={handleGetHelp}
                          disabled={isGettingHelp || isLoading}
                          className="w-full py-2.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400 text-xs font-bold uppercase tracking-widest hover:bg-blue-500/20 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                          <LifeBuoy size={14} />
                          {isGettingHelp ? 'Analyzing...' : 'I Need Help'}
                        </button>
                        
                        {helpAdvice && (
                          <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-300 leading-relaxed"
                          >
                            <span className="font-bold block mb-1">Coach's Advice:</span>
                            {helpAdvice}
                          </motion.div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {(state.isGameOver || (state.isWon && !state.dismissedSuccess)) && (
                  <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={`p-6 rounded-2xl border ${state.isGameOver ? 'bg-red-500/10 border-red-500/30' : 'bg-emerald-500/10 border-emerald-500/30'}`}
                  >
                    <div className="flex items-center gap-3 mb-4">
                      {state.isGameOver ? (
                        <ShieldAlert className="text-red-400" size={24} />
                      ) : (
                        <Trophy className="text-emerald-400" size={24} />
                      )}
                      <h3 className="font-bold text-lg">
                        {state.isGameOver ? 'Simulation Failed' : 'Simulation Complete'}
                      </h3>
                    </div>
                    <p className="text-sm text-zinc-300 mb-6 leading-relaxed">
                      {state.feedback}
                    </p>
                    <div className="space-y-3">
                      {state.isWon && !state.isGameOver && (
                        <button 
                          onClick={dismissSuccess}
                          className="w-full py-3 rounded-xl bg-emerald-500 text-black text-xs font-bold uppercase tracking-widest hover:bg-emerald-400 transition-colors flex items-center justify-center gap-2"
                        >
                          Continue Conversation
                        </button>
                      )}
                      <button 
                        onClick={reset}
                        className="w-full py-3 rounded-xl bg-white text-black text-xs font-bold uppercase tracking-widest hover:bg-zinc-200 transition-colors flex items-center justify-center gap-2"
                      >
                        <RefreshCw size={14} />
                        Return to Hub
                      </button>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Chat Area */}
              <div className="lg:col-span-2">
                <ChatInterface 
                  messages={state.messages}
                  onSendMessage={handleSendMessage}
                  isLoading={isLoading}
                  scenario={state.scenario}
                  awkwardness={state.awkwardness}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer Decoration */}
      <footer className="fixed bottom-6 left-6 right-6 flex justify-between items-center pointer-events-none opacity-20 z-10">
        <div className="text-[10px] font-mono uppercase tracking-[0.5em]">System: Operational</div>
        <div className="text-[10px] font-mono uppercase tracking-[0.5em]">Anxiety Levels: Nominal</div>
      </footer>
    </div>
  );
}
