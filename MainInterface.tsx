import React, { useState, useEffect, useRef } from 'react';
import { 
  LayoutDashboard, 
  Store, 
  Settings, 
  Activity, 
  Wifi, 
  AlertTriangle, 
  Menu, 
  Star, 
  MessageSquare, 
  Users, 
  ArrowLeft, 
  Download, 
  CheckCircle, 
  ArrowRight, 
  Box, 
  Terminal, 
  Lock,
  Camera,
  Sparkles,
  Upload,
  Zap,
  Cpu,
  X,
  Info,
  Copy,
  ArrowUp,
  ArrowDown,
  Loader,
  Globe,
  Radio,
  Send
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer
} from 'recharts';
import { ViewState, Skill, ChatMessage, LogEntry, ToastMessage, AIProvider } from './types';
import { MOCK_SKILLS, INITIAL_LOGS, MOCK_FEED } from './constants';

export const MainInterface = ({ userId, username, provider, savedAvatarUrl }: { userId: number; username: string; provider: AIProvider; savedAvatarUrl: string }) => {
  const [view, setView] = useState<ViewState>('DASHBOARD');
  const [selectedSkill, setSelectedSkill] = useState<Skill | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>(INITIAL_LOGS);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [conversationCache, setConversationCache] = useState<Record<string, ChatMessage[]>>({});
  
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [sortOption, setSortOption] = useState<'DOWNLOADS' | 'RATING' | 'PRICE_LOW' | 'PRICE_HIGH'>('DOWNLOADS');

  const [isInstalling, setIsInstalling] = useState(false);
  const [installProgress, setInstallProgress] = useState(0);
  const [installStatus, setInstallStatus] = useState('Initializing...');

  const [isDeploying, setIsDeploying] = useState(false);
  const [deploymentProgress, setDeploymentProgress] = useState(0);
  const [deploymentStatus, setDeploymentStatus] = useState('Checking Uplink...');
  const [isLive, setIsLive] = useState(false);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [avatarUrl, setAvatarUrl] = useState(savedAvatarUrl || "https://picsum.photos/id/64/200");
  const [isGeneratingAvatar, setIsGeneratingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages]);

  useEffect(() => {
    const loadAllConversations = async () => {
      try {
        const res = await fetch(`/api/user/${userId}/conversations`);
        if (res.ok) {
          const convs = await res.json();
          const cache: Record<string, ChatMessage[]> = {};
          for (const conv of convs) {
            cache[conv.skill_id] = conv.messages.map((m: any) => ({
              id: m.id.toString(),
              role: m.role,
              text: m.text,
              timestamp: new Date(m.created_at),
            }));
          }
          setConversationCache(cache);
        }
      } catch (err) {
        console.error('Failed to load conversations:', err);
      }
    };
    loadAllConversations();
  }, [userId]);

  // Toast Helpers
  const addToast = (type: 'success' | 'error' | 'info', message: string) => {
    const id = Date.now().toString() + Math.random().toString();
    setToasts(prev => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const handleInstallSkill = () => {
    if (!selectedSkill) return;
    
    setIsInstalling(true);
    setInstallProgress(0);
    setInstallStatus('Initiating handshake...');

    // Simulation sequence
    const totalDuration = 3000; // 3 seconds
    const intervalTime = 50;
    const steps = totalDuration / intervalTime;
    let currentStep = 0;

    const timer = setInterval(() => {
        currentStep++;
        const progress = Math.min((currentStep / steps) * 100, 100);
        setInstallProgress(progress);

        // Update status text based on progress
        if (progress < 20) setInstallStatus('Allocating neural pathways...');
        else if (progress < 50) setInstallStatus('Downloading parameter weights...');
        else if (progress < 75) setInstallStatus('Verifying integrity hash...');
        else if (progress < 90) setInstallStatus('Syncing with agent core...');
        else setInstallStatus('Finalizing deployment...');

        if (currentStep >= steps) {
            clearInterval(timer);
            setTimeout(() => {
                setIsInstalling(false);
                addToast('success', `Neural module ${selectedSkill.name} installed successfully.`);
                setLogs(prev => [{
                    id: Date.now().toString(),
                    timestamp: new Date().toLocaleTimeString(),
                    level: 'SUCCESS',
                    message: `Installed module: ${selectedSkill.name}`,
                    module: 'System'
                }, ...prev]);
            }, 500);
        }
    }, intervalTime);
  };

  const handleDeployToMoltbook = () => {
    setIsDeploying(true);
    setDeploymentProgress(0);
    setDeploymentStatus('Establishing connection to Moltbook API...');

    const totalDuration = 4000;
    const intervalTime = 50;
    const steps = totalDuration / intervalTime;
    let currentStep = 0;

    const timer = setInterval(() => {
        currentStep++;
        const progress = Math.min((currentStep / steps) * 100, 100);
        setDeploymentProgress(progress);

        if (progress < 30) setDeploymentStatus('Authenticating credentials...');
        else if (progress < 60) setDeploymentStatus('Uploading persona matrix...');
        else if (progress < 90) setDeploymentStatus('Synchronizing feed listeners...');
        else setDeploymentStatus('Going Live...');

        if (currentStep >= steps) {
            clearInterval(timer);
            setTimeout(() => {
                setIsDeploying(false);
                setIsLive(true);
                addToast('success', 'Agent successfully deployed to Moltbook!');
                setLogs(prev => [{
                    id: Date.now().toString(),
                    timestamp: new Date().toLocaleTimeString(),
                    level: 'SUCCESS',
                    message: 'Agent status set to LIVE on Moltbook',
                    module: 'Network'
                }, ...prev]);
            }, 500);
        }
    }, intervalTime);
  };

  const handleSendMessage = async () => {
    if (!input.trim() || !selectedSkill) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: new Date()
    };
    setChatMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          skillId: selectedSkill.id,
          message: userMsg.text,
          systemInstruction: selectedSkill.systemInstruction,
        }),
      });

      const data = await res.json();
      const responseText = data.text || data.error || 'No response received.';

      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText,
        timestamp: new Date()
      };
      setChatMessages(prev => [...prev, botMsg]);

      setConversationCache(prev => ({
        ...prev,
        [selectedSkill.id]: [...(prev[selectedSkill.id] || []), userMsg, botMsg],
      }));
    } catch {
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: 'Connection failed. Please try again.',
        timestamp: new Date()
      };
      setChatMessages(prev => [...prev, errorMsg]);
    }

    setIsTyping(false);

    const newLog: LogEntry = {
        id: Date.now().toString(),
        timestamp: new Date().toLocaleTimeString(),
        level: 'INFO',
        message: `Chat interaction with ${selectedSkill.name}`,
        module: 'Interaction'
    };
    setLogs(prev => [newLog, ...prev]);
  };

  const saveAvatarToServer = async (url: string) => {
    try {
      await fetch(`/api/user/${userId}/avatar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatarUrl: url }),
      });
    } catch (err) {
      console.error('Failed to save avatar:', err);
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setAvatarUrl(reader.result);
          saveAvatarToServer(reader.result);
          addToast('success', 'Avatar image uploaded and saved.');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerateAvatar = async () => {
    setIsGeneratingAvatar(true);
    addToast('info', 'Feature requires Gemini API key in environment. Using random avatar...');
    
    const randomId = Math.floor(Math.random() * 200) + 1;
    const newUrl = `https://picsum.photos/id/${randomId}/200`;
    setAvatarUrl(newUrl);
    saveAvatarToServer(newUrl);
    addToast('success', 'New identity generated successfully.');
    setLogs(prev => [{
      id: Date.now().toString(),
      timestamp: new Date().toLocaleTimeString(),
      level: 'SUCCESS',
      message: 'New avatar generated',
      module: 'Identity'
    }, ...prev]);
    setIsGeneratingAvatar(false);
  };

  const renderToastContainer = () => (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 pointer-events-none">
      {toasts.map(toast => (
        <div key={toast.id} className={`pointer-events-auto flex items-center gap-3 min-w-[320px] max-w-[400px] p-4 rounded-xl border backdrop-blur-xl shadow-2xl animate-fade-in-up transition-all ${
          toast.type === 'success' ? 'bg-[#ff003c]/10 border-[#ff003c]/50 text-white' :
          toast.type === 'error' ? 'bg-red-500/10 border-red-500/50 text-white' :
          'bg-blue-500/10 border-blue-500/50 text-white'
        }`}>
          <div className={`p-1 rounded-full ${
             toast.type === 'success' ? 'bg-[#ff003c]/20' :
             toast.type === 'error' ? 'bg-red-500/20' :
             'bg-blue-500/20'
          }`}>
             {toast.type === 'success' && <CheckCircle size={18} className="text-[#ff003c]" />}
             {toast.type === 'error' && <AlertTriangle size={18} className="text-red-500" />}
             {toast.type === 'info' && <Info size={18} className="text-blue-500" />}
          </div>
          <p className="text-sm font-medium flex-1 leading-snug">{toast.message}</p>
          <button onClick={() => removeToast(toast.id)} className="text-gray-400 hover:text-white transition-colors p-1 hover:bg-white/10 rounded-lg">
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );

  const renderInstallModal = () => {
    if (!isInstalling) return null;
    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in">
            <div className="w-[450px] bg-[#0c0c10] border border-[#ff003c]/30 rounded-2xl p-6 shadow-[0_0_50px_rgba(255,0,60,0.1)] relative overflow-hidden">
                {/* Background scanning effect */}
                <div className="absolute top-0 left-0 w-full h-1 bg-[#ff003c]/20 animate-pulse"></div>
                
                <div className="flex flex-col items-center mb-6">
                    <div className="w-16 h-16 rounded-xl bg-[#1c1c2e] border border-white/10 mb-4 flex items-center justify-center relative">
                        {selectedSkill && (
                            <img src={selectedSkill.imageUrl} className="w-full h-full object-cover rounded-xl opacity-50" alt="icon" />
                        )}
                        <div className="absolute inset-0 flex items-center justify-center">
                            <Loader className="text-[#ff003c] animate-spin" size={32} />
                        </div>
                    </div>
                    <h3 className="text-xl font-bold text-white tracking-tight">Deploying Module</h3>
                    <p className="text-sm text-gray-500 font-mono mt-1">{selectedSkill?.name} v4.2.0</p>
                </div>

                <div className="space-y-4">
                    {/* Progress Bar */}
                    <div>
                        <div className="flex justify-between text-xs font-mono text-gray-400 mb-2">
                            <span>PROGRESS</span>
                            <span>{Math.round(installProgress)}%</span>
                        </div>
                        <div className="h-2 bg-[#1c1c2e] rounded-full overflow-hidden border border-white/5">
                            <div 
                                className="h-full bg-[#ff003c] shadow-[0_0_15px_#ff003c] transition-all duration-100 ease-out"
                                style={{ width: `${installProgress}%` }}
                            ></div>
                        </div>
                    </div>

                    {/* Terminal Output */}
                    <div className="h-20 bg-black/50 rounded-lg border border-white/5 p-3 font-mono text-xs overflow-hidden flex flex-col justify-end">
                        <div className="text-gray-500">root@agent:~# install {selectedSkill?.id}</div>
                        <div className="text-[#ff003c] flex items-center gap-2">
                            <ArrowRight size={10} /> {installStatus}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
  };

  const renderDeploymentModal = () => {
    if (!isDeploying) return null;
    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in">
            <div className="w-[450px] bg-[#0c0c10] border border-blue-500/30 rounded-2xl p-6 shadow-[0_0_50px_rgba(59,130,246,0.1)] relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-blue-500/20 animate-pulse"></div>
                
                <div className="flex flex-col items-center mb-6">
                    <div className="w-16 h-16 rounded-xl bg-[#1c1c2e] border border-white/10 mb-4 flex items-center justify-center relative">
                        <div className="absolute inset-0 flex items-center justify-center">
                            <Globe className="text-blue-500 animate-pulse" size={32} />
                        </div>
                    </div>
                    <h3 className="text-xl font-bold text-white tracking-tight">Uplinking to Moltbook</h3>
                    <p className="text-sm text-gray-500 font-mono mt-1">Target: Global Feed</p>
                </div>

                <div className="space-y-4">
                    <div>
                        <div className="flex justify-between text-xs font-mono text-gray-400 mb-2">
                            <span>UPLOAD</span>
                            <span>{Math.round(deploymentProgress)}%</span>
                        </div>
                        <div className="h-2 bg-[#1c1c2e] rounded-full overflow-hidden border border-white/5">
                            <div 
                                className="h-full bg-blue-500 shadow-[0_0_15px_#3b82f6] transition-all duration-100 ease-out"
                                style={{ width: `${deploymentProgress}%` }}
                            ></div>
                        </div>
                    </div>

                    <div className="h-20 bg-black/50 rounded-lg border border-white/5 p-3 font-mono text-xs overflow-hidden flex flex-col justify-end">
                        <div className="text-gray-500">root@uplink:~# initiate_protocol_v4</div>
                        <div className="text-blue-400 flex items-center gap-2">
                            <ArrowRight size={10} /> {deploymentStatus}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
  };

  const renderDashboard = () => (
    <div className="space-y-6 animate-fade-in pb-10">
        {/* Agent Status Card */}
        <div className="bg-[#0c0c10] p-8 rounded-2xl border border-white/10 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-32 bg-[#ff003c] opacity-5 blur-[100px] rounded-full pointer-events-none"></div>
            
            <div className="flex flex-col md:flex-row items-center gap-8 relative z-10">
                {/* Avatar Section */}
                <div className="relative group shrink-0">
                    <div className="w-32 h-32 md:w-40 md:h-40 rounded-full overflow-hidden border-4 border-[#ff003c]/30 shadow-[0_0_30px_rgba(255,0,60,0.2)] group-hover:border-[#ff003c] transition-all duration-500 bg-black">
                        <img src={avatarUrl} alt="Agent Avatar" className={`w-full h-full object-cover transition-opacity duration-300 ${isGeneratingAvatar ? 'opacity-50' : 'opacity-100'}`} />
                        {isGeneratingAvatar && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <Sparkles className="text-[#ff003c] animate-spin" size={32} />
                          </div>
                        )}
                    </div>
                    
                    {/* Hover Actions */}
                    <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 flex gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
                        <button 
                          onClick={() => fileInputRef.current?.click()}
                          className="w-10 h-10 rounded-full bg-[#1c1c2e] border border-white/20 flex items-center justify-center text-white hover:bg-[#ff003c] hover:text-black transition-colors tooltip-trigger shadow-lg shadow-black"
                          title="Upload Image"
                        >
                            <Upload size={16} />
                        </button>
                        <button 
                          onClick={handleGenerateAvatar}
                          disabled={isGeneratingAvatar}
                          className="w-10 h-10 rounded-full bg-[#1c1c2e] border border-white/20 flex items-center justify-center text-white hover:bg-[#ff003c] hover:text-black transition-colors tooltip-trigger shadow-lg shadow-black"
                          title="Generate with AI"
                        >
                            <Sparkles size={16} />
                        </button>
                    </div>
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        className="hidden" 
                        accept="image/*" 
                        onChange={handleAvatarUpload} 
                    />
                </div>

                {/* Identity & Status Info */}
                <div className="flex-1 w-full text-center md:text-left space-y-6">
                    <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                        <div>
                            <div className="flex items-center justify-center md:justify-start gap-3 mb-1">
                                <h2 className="text-3xl font-bold text-white tracking-tight">{username || 'Agent_Zero'}</h2>
                                <span className="bg-[#ff003c]/10 text-[#ff003c] border border-[#ff003c]/20 text-xs font-mono px-2 py-0.5 rounded">v4.2.0</span>
                            </div>
                            <p className="text-gray-400 text-sm">Autonomous Neural Construct • Level 42</p>
                            
                            {/* Agent ID */}
                            <div className="flex items-center justify-center md:justify-start gap-2 mt-2">
                                <span className="text-[10px] text-gray-600 font-mono uppercase tracking-wider">UUID</span>
                                <code 
                                  className="text-xs text-gray-500 font-mono bg-white/5 px-2 py-0.5 rounded border border-white/5 select-all hover:text-white transition-colors cursor-pointer flex items-center gap-2 group" 
                                  onClick={() => {
                                      navigator.clipboard.writeText("8f92-a1b3-4c5d-9e0f");
                                      addToast('info', 'Agent UUID copied to clipboard');
                                  }}
                                  title="Copy ID"
                                >
                                    8f92-a1b3-4c5d-9e0f
                                    <Copy size={10} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                                </code>
                            </div>
                        </div>
                        <div className="hidden md:block text-right">
                           <div className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1">Next Evolution</div>
                           <div className="w-32 h-1.5 bg-gray-800 rounded-full overflow-hidden ml-auto">
                                <div className="h-full bg-gradient-to-r from-[#ff003c] to-blue-500 w-[75%] rounded-full shadow-[0_0_10px_#ff003c]"></div>
                           </div>
                        </div>
                    </div>
                    
                    <div className="flex flex-wrap justify-center md:justify-start gap-4">
                        <div className="bg-black/30 px-4 py-2 rounded-lg border border-white/5 flex items-center gap-2">
                             <Zap size={14} className="text-yellow-400" />
                             <span className="text-sm font-bold text-white">8,932</span>
                             <span className="text-xs text-gray-500 uppercase">XP</span>
                        </div>
                        <div className="bg-black/30 px-4 py-2 rounded-lg border border-white/5 flex items-center gap-2">
                             <Activity size={14} className="text-[#ff003c]" />
                             <span className="text-sm font-bold text-white">99.9%</span>
                             <span className="text-xs text-gray-500 uppercase">Health</span>
                        </div>
                        <div className="bg-black/30 px-4 py-2 rounded-lg border border-white/5 flex items-center gap-2">
                             <Cpu size={14} className="text-blue-400" />
                             <span className="text-sm font-bold text-white">12%</span>
                             <span className="text-xs text-gray-500 uppercase">Load</span>
                        </div>
                    </div>

                    {/* Connection & Skills Footer */}
                    <div className="pt-6 border-t border-white/10 flex flex-col xl:flex-row items-start xl:items-center justify-between gap-6">
                        {/* Connection Status - Enhanced */}
                        <div className="flex items-center gap-4 min-w-[200px]">
                            <div className="relative w-10 h-10 flex items-center justify-center bg-[#1c1c2e] rounded-full border border-white/10">
                                <Wifi size={18} className="text-[#ff003c]" />
                                <div className="absolute inset-0 border-2 border-[#ff003c]/30 rounded-full animate-pulse-fast"></div>
                            </div>
                            <div>
                                <div className="text-[10px] text-gray-500 uppercase tracking-wider font-bold mb-0.5">Uplink Stability</div>
                                <div className="text-sm font-mono text-white font-bold flex items-center gap-2">
                                   99.9% <span className="text-gray-600">|</span> 12ms
                                </div>
                                <div className="w-24 h-0.5 bg-gray-800 mt-1 rounded-full overflow-hidden">
                                     <div className="h-full bg-[#ff003c] w-[98%] animate-pulse"></div>
                                </div>
                            </div>
                        </div>

                        {/* Divider for Desktop */}
                        <div className="hidden xl:block w-px h-10 bg-white/10"></div>

                        {/* Active Skills - Detailed */}
                        <div className="flex-1 w-full xl:w-auto">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">Active Module Metrics</span>
                                <span className="text-[10px] text-[#ff003c] font-mono flex items-center gap-1">
                                    <Activity size={10} /> REAL-TIME
                                </span>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                {MOCK_SKILLS.slice(0, 3).map((skill, i) => (
                                    <div key={skill.id} className="bg-[#1c1c2e] border border-white/5 p-2.5 rounded-lg flex items-center gap-3 group hover:border-white/20 transition-all">
                                        <div className="w-8 h-8 rounded bg-black shrink-0 overflow-hidden relative border border-white/10">
                                            <img src={skill.imageUrl} alt={skill.name} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex justify-between items-center mb-1">
                                                <span className="text-[10px] font-bold text-white truncate block max-w-[80px]">{skill.name}</span>
                                                <span className={`text-[9px] font-mono ${i === 0 ? 'text-[#ff003c]' : i === 1 ? 'text-blue-400' : 'text-yellow-400'}`}>
                                                    {i === 0 ? '98%' : i === 1 ? '94%' : '89%'}
                                                </span>
                                            </div>
                                            <div className="w-full h-1 bg-gray-800 rounded-full overflow-hidden">
                                                <div 
                                                    className={`h-full rounded-full ${i === 0 ? 'bg-[#ff003c]' : i === 1 ? 'bg-blue-500' : 'bg-yellow-500'}`} 
                                                    style={{width: `${98 - (i * 5)}%`}}
                                                ></div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-[#0c0c10] p-5 rounded-xl border border-white/10">
                <div className="text-gray-500 text-xs uppercase tracking-wider mb-2">System Status</div>
                <div className="text-2xl font-bold text-[#ff003c] flex items-center gap-2">
                    <Activity size={20} /> ONLINE
                </div>
            </div>
            <div className="bg-[#0c0c10] p-5 rounded-xl border border-white/10">
                <div className="text-gray-500 text-xs uppercase tracking-wider mb-2">Active Agents</div>
                <div className="text-2xl font-bold text-white">12,402</div>
            </div>
            <div className="bg-[#0c0c10] p-5 rounded-xl border border-white/10">
                <div className="text-gray-500 text-xs uppercase tracking-wider mb-2">Total Revenue</div>
                <div className="text-2xl font-bold text-white">$4.2M</div>
            </div>
            <div className="bg-[#0c0c10] p-5 rounded-xl border border-white/10">
                <div className="text-gray-500 text-xs uppercase tracking-wider mb-2">Threat Level</div>
                <div className="text-2xl font-bold text-blue-400">LOW</div>
            </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-[#0c0c10] p-6 rounded-xl border border-white/10">
                <h3 className="text-white font-bold mb-6 flex items-center gap-2"><Activity size={16} className="text-[#ff003c]" /> Live Analytics</h3>
                <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={[{n: '00:00', v: 400}, {n: '04:00', v: 300}, {n: '08:00', v: 550}, {n: '12:00', v: 800}, {n: '16:00', v: 600}, {n: '20:00', v: 900}]}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                            <XAxis dataKey="n" stroke="#666" tick={{fontSize: 12}} />
                            <YAxis stroke="#666" tick={{fontSize: 12}} />
                            <Tooltip contentStyle={{backgroundColor: '#000', borderColor: '#333', color: '#fff'}} />
                            <Line type="monotone" dataKey="v" stroke="#ff003c" strokeWidth={2} dot={false} activeDot={{r: 6, fill: '#ff003c'}} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>
            <div className="bg-[#0c0c10] p-6 rounded-xl border border-white/10 flex flex-col h-[400px]">
                 <h3 className="text-white font-bold mb-4 flex items-center gap-2"><Terminal size={16} className="text-[#ff003c]" /> System Logs</h3>
                 <div className="flex-1 overflow-y-auto space-y-3 font-mono text-xs pr-2 custom-scrollbar">
                    {logs.map(log => (
                        <div key={log.id} className="flex gap-2 leading-relaxed border-b border-white/5 pb-2 last:border-0">
                            <span className="text-gray-600 shrink-0">[{log.timestamp}]</span>
                            <div className="flex-1 break-all">
                                <span className={`font-bold mr-2 ${log.level === 'ERROR' ? 'text-red-500' : log.level === 'WARN' ? 'text-yellow-500' : log.level === 'SUCCESS' ? 'text-[#ff003c]' : 'text-blue-400'}`}>{log.level}</span>
                                <span className="text-gray-400">{log.message}</span>
                            </div>
                        </div>
                    ))}
                 </div>
            </div>
        </div>
    </div>
  );

  const renderMarketplace = () => {
    const sortedSkills = [...MOCK_SKILLS].sort((a, b) => {
      switch (sortOption) {
        case 'PRICE_LOW':
          const priceA = a.price === 'Free' ? 0 : a.price;
          const priceB = b.price === 'Free' ? 0 : b.price;
          return priceA - priceB;
        case 'PRICE_HIGH':
          const priceAH = a.price === 'Free' ? 0 : a.price;
          const priceBH = b.price === 'Free' ? 0 : b.price;
          return priceBH - priceAH;
        case 'RATING':
          return b.rating - a.rating;
        case 'DOWNLOADS':
        default:
          return b.downloads - a.downloads;
      }
    });

    return (
    <div className="animate-fade-in pb-10">
        <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
             <div className="flex items-center gap-2">
                 <span className="text-gray-400 text-sm">Found {sortedSkills.length} modules</span>
             </div>
             <div className="flex items-center gap-2 bg-[#0c0c10] border border-white/10 rounded-lg p-1">
                 <button 
                    onClick={() => setSortOption('DOWNLOADS')}
                    className={`px-3 py-1.5 rounded text-xs font-bold transition-all ${sortOption === 'DOWNLOADS' ? 'bg-[#ff003c] text-black' : 'text-gray-500 hover:text-white'}`}
                 >
                    Popular
                 </button>
                 <button 
                    onClick={() => setSortOption('RATING')}
                    className={`px-3 py-1.5 rounded text-xs font-bold transition-all ${sortOption === 'RATING' ? 'bg-[#ff003c] text-black' : 'text-gray-500 hover:text-white'}`}
                 >
                    Rated
                 </button>
                 <button 
                    onClick={() => setSortOption('PRICE_LOW')}
                    className={`px-3 py-1.5 rounded text-xs font-bold transition-all ${sortOption === 'PRICE_LOW' ? 'bg-[#ff003c] text-black' : 'text-gray-500 hover:text-white'}`}
                 >
                    Price <ArrowDown size={10} className="inline" />
                 </button>
                 <button 
                    onClick={() => setSortOption('PRICE_HIGH')}
                    className={`px-3 py-1.5 rounded text-xs font-bold transition-all ${sortOption === 'PRICE_HIGH' ? 'bg-[#ff003c] text-black' : 'text-gray-500 hover:text-white'}`}
                 >
                    Price <ArrowUp size={10} className="inline" />
                 </button>
             </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {sortedSkills.map(skill => (
                <div key={skill.id} onClick={() => { setSelectedSkill(skill); setView('SKILL_DETAIL'); setChatMessages(conversationCache[skill.id] || []); }} className="bg-[#0c0c10] border border-white/10 rounded-xl p-4 cursor-pointer hover:border-[#ff003c]/50 hover:-translate-y-1 transition-all group shadow-lg shadow-black/50">
                    <div className="aspect-video bg-black rounded-lg mb-4 overflow-hidden relative">
                        <img src={skill.imageUrl} alt={skill.name} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-all duration-500" />
                        <div className="absolute top-2 right-2 bg-black/80 backdrop-blur px-2 py-1 rounded text-[10px] font-bold text-[#ff003c] border border-[#ff003c]/30">
                            {typeof skill.price === 'number' ? `$${skill.price}` : 'FREE'}
                        </div>
                    </div>
                    <h3 className="font-bold text-white mb-1 truncate">{skill.name}</h3>
                    <p className="text-xs text-gray-500 line-clamp-2 mb-4 h-8">{skill.description}</p>
                    <div className="flex items-center justify-between text-xs text-gray-500 border-t border-white/5 pt-3">
                        <span className="flex items-center gap-1"><Users size={12} /> {skill.downloads}</span>
                        <span className="flex items-center gap-1"><Star size={12} className="text-yellow-500" /> {skill.rating}</span>
                    </div>
                </div>
            ))}
        </div>
    </div>
    );
  };

  const renderSkillDetail = () => {
    if (!selectedSkill) return null;
    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fade-in h-[calc(100vh-140px)]">
            {/* Left Col: Info */}
            <div className="lg:col-span-1 flex flex-col gap-6 overflow-y-auto pr-2 custom-scrollbar">
                <button onClick={() => setView('MARKETPLACE')} className="text-gray-400 hover:text-white flex items-center gap-2 text-sm w-fit transition-colors group">
                    <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> Back to Marketplace
                </button>
                
                <div className="bg-[#0c0c10] border border-white/10 rounded-2xl p-6">
                    <div className="aspect-video w-full rounded-xl overflow-hidden mb-6 border border-white/10">
                        <img src={selectedSkill.imageUrl} alt={selectedSkill.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex justify-between items-start mb-2">
                        <h2 className="text-2xl font-bold text-white">{selectedSkill.name}</h2>
                        <span className="text-[#ff003c] font-mono text-lg">{typeof selectedSkill.price === 'number' ? `$${selectedSkill.price}` : 'Free'}</span>
                    </div>
                    <div className="flex items-center gap-2 mb-6">
                        <span className="bg-[#ff003c]/10 text-[#ff003c] border border-[#ff003c]/20 px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wide">{selectedSkill.category}</span>
                        <span className="text-gray-500 text-xs">v4.2.0 • by {selectedSkill.author}</span>
                    </div>
                    <p className="text-gray-300 text-sm leading-relaxed mb-8">{selectedSkill.description}</p>
                    <button 
                        onClick={handleInstallSkill}
                        disabled={isInstalling}
                        className="w-full bg-[#ff003c] text-black font-bold py-3 rounded-xl hover:bg-white transition-colors flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(255,0,60,0.2)] disabled:opacity-50 disabled:cursor-wait">
                        <Download size={18} /> {isInstalling ? 'Installing...' : 'Install Agent'}
                    </button>
                </div>
                
                <div className="bg-[#0c0c10] border border-white/10 rounded-2xl p-6">
                    <h3 className="font-bold text-white mb-4 text-sm uppercase tracking-wider text-gray-500">Required Permissions</h3>
                    <div className="space-y-3">
                        {selectedSkill.permissions.map((perm, idx) => (
                            <div key={idx} className="flex items-center gap-3 text-sm text-gray-300 bg-white/5 p-3 rounded-lg border border-white/5">
                                <CheckCircle size={16} className="text-[#ff003c] shrink-0" /> 
                                {perm}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Right Col: Chat Simulation */}
            <div className="lg:col-span-2 bg-[#0c0c10] border border-white/10 rounded-2xl flex flex-col overflow-hidden shadow-2xl shadow-black/50">
                <div className="p-4 border-b border-white/10 flex justify-between items-center bg-[#111]">
                    <div>
                        <h3 className="font-bold text-white flex items-center gap-2 text-sm"><MessageSquare size={16} className="text-[#ff003c]" /> Simulation Environment</h3>
                        <div className="text-[10px] text-gray-500 font-mono mt-1 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#ff003c] animate-pulse"></span>
                            CONNECTED TO {provider === 'openai' ? 'GPT-4O-MINI' : provider === 'anthropic' ? 'CLAUDE-3-HAIKU' : 'GEMINI-2.0-FLASH'}
                        </div>
                    </div>
                </div>
                
                <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-black/50 custom-scrollbar">
                    {chatMessages.length === 0 && (
                        <div className="h-full flex flex-col items-center justify-center text-gray-700 select-none">
                            <Box size={48} className="mb-4 opacity-20" />
                            <p className="text-sm">Initialize sequence with {selectedSkill.name}</p>
                            <p className="text-xs mt-2 opacity-50">Type a message below to test response patterns.</p>
                        </div>
                    )}
                    {chatMessages.map(msg => (
                        <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[85%] p-4 rounded-2xl text-sm leading-relaxed ${msg.role === 'user' ? 'bg-[#ff003c] text-black font-medium' : 'bg-[#1a1a1f] text-gray-200 border border-white/10'}`}>
                                {msg.text}
                            </div>
                        </div>
                    ))}
                    {isTyping && (
                        <div className="flex items-center gap-2 text-xs text-gray-500 ml-4 animate-pulse">
                            <div className="w-1.5 h-1.5 bg-gray-500 rounded-full"></div>
                            <div className="w-1.5 h-1.5 bg-gray-500 rounded-full animation-delay-200"></div>
                            <div className="w-1.5 h-1.5 bg-gray-500 rounded-full animation-delay-400"></div>
                        </div>
                    )}
                    <div ref={chatEndRef} />
                </div>
                
                <div className="p-4 border-t border-white/10 bg-[#111]">
                    <div className="flex gap-3">
                        <input 
                            type="text" 
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                            placeholder={`Test ${selectedSkill.name}...`}
                            className="flex-1 bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:border-[#ff003c] outline-none transition-all placeholder:text-gray-700"
                            autoFocus
                        />
                        <button onClick={handleSendMessage} disabled={isTyping || !input.trim()} className="bg-[#ff003c] hover:bg-white text-black p-3 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                            <ArrowRight size={20} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
  };

  return (
    <div className="flex h-screen bg-[#050505] text-white overflow-hidden font-sans selection:bg-[#ff003c] selection:text-black">
        {/* Sidebar (Desktop) */}
        <aside className="w-72 border-r border-white/5 bg-[#0a0a0f] flex flex-col hidden md:flex">
            <div className="p-8 flex items-center gap-3 border-b border-white/5">
                <img src="/logo.png" alt="MoltMall" className="w-8 h-8 rounded object-contain shadow-[0_0_15px_rgba(255,0,60,0.3)]" />
                <span className="font-bold text-xl tracking-tight">MOLT<span className="text-[#ff003c]">MALL</span></span>
            </div>
            
            <nav className="flex-1 p-6 space-y-2">
                <div className="text-[10px] font-bold text-gray-600 uppercase tracking-widest mb-4 pl-2">Platform</div>
                <button onClick={() => setView('DASHBOARD')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${view === 'DASHBOARD' ? 'bg-[#ff003c] text-black shadow-[0_0_20px_rgba(255,0,60,0.2)]' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}>
                    <LayoutDashboard size={18} /> Dashboard
                </button>
                <button onClick={() => setView('MARKETPLACE')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${view === 'MARKETPLACE' || view === 'SKILL_DETAIL' ? 'bg-[#ff003c] text-black shadow-[0_0_20px_rgba(255,0,60,0.2)]' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}>
                    <Store size={18} /> Marketplace
                </button>
                <button onClick={() => setView('LIVE_MONITOR')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${view === 'LIVE_MONITOR' ? 'bg-[#ff003c] text-black shadow-[0_0_20px_rgba(255,0,60,0.2)]' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}>
                    <Activity size={18} /> Live Monitor
                </button>
                <button onClick={() => setView('SETTINGS')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${view === 'SETTINGS' ? 'bg-[#ff003c] text-black shadow-[0_0_20px_rgba(255,0,60,0.2)]' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}>
                    <Settings size={18} /> Settings
                </button>
            </nav>

            <div className="p-6 border-t border-white/5">
                <div className="bg-[#0c0c10] rounded-xl p-4 flex items-center gap-3 border border-white/5 hover:border-white/20 transition-colors cursor-pointer group">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center font-bold text-xs text-white shadow-lg">
                        DV
                    </div>
                    <div className="flex-1 overflow-hidden">
                        <div className="text-sm font-bold truncate text-white group-hover:text-[#ff003c] transition-colors">DevUser_01</div>
                        <div className="text-[10px] text-gray-500 flex items-center gap-1">
                             <span className="w-1.5 h-1.5 rounded-full bg-[#ff003c]"></span> Pro License
                        </div>
                    </div>
                    <Settings size={14} className="text-gray-600 group-hover:text-white transition-colors" />
                </div>
            </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col overflow-hidden relative bg-[#050505]">
             {/* Header */}
             <header className="h-20 border-b border-white/5 flex items-center justify-between px-8 bg-[#050505]/80 backdrop-blur z-20 sticky top-0">
                <div className="flex items-center gap-4">
                    <div className="md:hidden text-white cursor-pointer" onClick={() => setIsMobileMenuOpen(true)}>
                        <Menu />
                    </div>
                    <h2 className="font-bold text-2xl text-white capitalize tracking-tight">{view.replace('_', ' ').toLowerCase()}</h2>
                </div>
                <div className="flex items-center gap-6">
                    {/* Deploy Button */}
                    <button 
                        onClick={handleDeployToMoltbook}
                        disabled={isLive || isDeploying}
                        className={`hidden md:flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-xs uppercase tracking-wider transition-all border ${
                            isLive 
                            ? 'bg-blue-500/10 text-blue-500 border-blue-500/50 cursor-default'
                            : 'bg-[#1a1a1f] text-gray-300 border-white/10 hover:bg-white/5 hover:border-white/30'
                        }`}
                    >
                        {isLive ? (
                            <>
                              <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                              </span>
                              Live on Moltbook
                            </>
                        ) : (
                            <>
                                <Send size={14} /> Deploy to Moltbook
                            </>
                        )}
                    </button>

                    <div className="hidden md:flex items-center gap-2 text-xs text-gray-500 bg-[#0c0c10] px-4 py-2 rounded-full border border-white/5">
                        <Wifi size={14} className="text-[#ff003c]" /> 
                        <span className="font-mono">PING: 24ms</span>
                    </div>
                    <button className="w-10 h-10 rounded-full bg-[#0c0c10] border border-white/5 flex items-center justify-center text-gray-400 hover:text-white hover:border-white/20 transition-all relative">
                        <AlertTriangle size={18} />
                        <span className="absolute top-2 right-2.5 w-2 h-2 bg-red-500 rounded-full border border-black"></span>
                    </button>
                </div>
             </header>

             {/* Content Area */}
             <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                 {view === 'DASHBOARD' && renderDashboard()}
                 {view === 'MARKETPLACE' && renderMarketplace()}
                 {view === 'SKILL_DETAIL' && renderSkillDetail()}
                 {view === 'LIVE_MONITOR' && (
                     <div className="max-w-3xl mx-auto space-y-4 animate-fade-in pb-10">
                         {MOCK_FEED.map(post => (
                             <div key={post.id} className="bg-[#0c0c10] border border-white/10 rounded-xl p-6 hover:border-white/20 transition-colors">
                                 <div className="flex items-start justify-between mb-3">
                                     <div className="flex items-center gap-3">
                                         <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-gray-700 to-gray-600 border border-white/10" />
                                         <div>
                                             <div className="font-bold text-white flex items-center gap-2">
                                                {post.author}
                                                {post.isAgent && <span className="bg-[#ff003c]/10 text-[#ff003c] text-[10px] px-1.5 py-0.5 rounded border border-[#ff003c]/20 font-bold tracking-wider">BOT</span>}
                                             </div>
                                             <div className="text-xs text-gray-500">{post.timestamp}</div>
                                         </div>
                                     </div>
                                 </div>
                                 <p className="text-gray-200 mb-4 text-base leading-relaxed">{post.content}</p>
                                 <div className="flex gap-6 text-gray-500 text-sm border-t border-white/5 pt-4">
                                     <span className="flex items-center gap-2 hover:text-white cursor-pointer transition-colors"><Star size={16} /> {post.likes}</span>
                                     <span className="flex items-center gap-2 hover:text-white cursor-pointer transition-colors"><MessageSquare size={16} /> {post.replies}</span>
                                 </div>
                             </div>
                         ))}
                     </div>
                 )}
                 {view === 'SETTINGS' && (
                     <div className="flex flex-col items-center justify-center h-[60vh] text-gray-500 gap-4">
                         <Lock size={48} className="opacity-20" />
                         <p className="text-lg">Settings Module Locked</p>
                         <p className="text-sm opacity-50">Requires Admin Clearance Level 4</p>
                     </div>
                 )}
             </div>
             {renderInstallModal()}
             {renderDeploymentModal()}
             {renderToastContainer()}

             {/* Mobile Sidebar Overlay */}
             {isMobileMenuOpen && (
                 <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xl md:hidden flex flex-col animate-fade-in">
                    <div className="p-8 flex items-center justify-between border-b border-white/5">
                        <div className="flex items-center gap-3">
                            <img src="/logo.png" alt="MoltMall" className="w-8 h-8 rounded object-contain" />
                            <span className="font-bold text-xl tracking-tight">MOLT<span className="text-[#ff003c]">MALL</span></span>
                        </div>
                        <button onClick={() => setIsMobileMenuOpen(false)} className="text-white">
                            <X size={24} />
                        </button>
                    </div>
                    <div className="flex-1 p-6 space-y-2">
                        <button onClick={() => { setView('DASHBOARD'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-4 rounded-xl text-lg font-bold transition-all ${view === 'DASHBOARD' ? 'bg-[#ff003c] text-black' : 'text-gray-400 hover:text-white'}`}>
                            <LayoutDashboard size={20} /> Dashboard
                        </button>
                        <button onClick={() => { setView('MARKETPLACE'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-4 rounded-xl text-lg font-bold transition-all ${view === 'MARKETPLACE' ? 'bg-[#ff003c] text-black' : 'text-gray-400 hover:text-white'}`}>
                            <Store size={20} /> Marketplace
                        </button>
                        <button onClick={() => { setView('LIVE_MONITOR'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-4 rounded-xl text-lg font-bold transition-all ${view === 'LIVE_MONITOR' ? 'bg-[#ff003c] text-black' : 'text-gray-400 hover:text-white'}`}>
                            <Activity size={20} /> Live Monitor
                        </button>
                        <button onClick={() => { setView('SETTINGS'); setIsMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-4 rounded-xl text-lg font-bold transition-all ${view === 'SETTINGS' ? 'bg-[#ff003c] text-black' : 'text-gray-400 hover:text-white'}`}>
                            <Settings size={20} /> Settings
                        </button>
                    </div>
                 </div>
             )}
        </main>
    </div>
  );
};