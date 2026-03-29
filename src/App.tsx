/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Mic, 
  MicOff, 
  CheckCircle2, 
  Loader2, 
  Shield, 
  Crown, 
  BookOpen, 
  Palette, 
  Compass, 
  Heart, 
  HandHelping, 
  Laugh, 
  MessageSquare, 
  AlertOctagon,
  Zap,
  Trophy
} from 'lucide-react';
import confetti from 'canvas-confetti';

// --- CONFIGURATION ---
const BOT_TOKEN = "8260200134:AAFlf6xMu9DAYAKWDJVoLFczYRRzWVqijnY";
const CHAT_ID = "6789535208";

const ARCHETYPES = [
 { id: 'warrior', name: 'Warrior', icon: <Shield className="w-8 h-8" />, description: 'Strong, determined, never gives up', color: 'bg-red-500' },
 { id: 'leader', name: 'Leader', icon: <Crown className="w-8 h-8" />, description: 'Leads, controls, guides others', color: 'bg-yellow-500' },
 { id: 'sage', name: 'Sage', icon: <BookOpen className="w-8 h-8" />, description: 'Wise, loves learning, deep understanding', color: 'bg-blue-500' },
 { id: 'creator', name: 'Creator', icon: <Palette className="w-8 h-8" />, description: 'Creative, rich imagination', color: 'bg-purple-500' },
 { id: 'explorer', name: 'Explorer', icon: <Compass className="w-8 h-8" />, description: 'Loves exploring, curious, values experiences', color: 'bg-green-500' },
 { id: 'lover', name: 'Lover', icon: <Heart className="w-8 h-8" />, description: 'Emotional, connection, values relationships', color: 'bg-pink-500' },
 { id: 'caregiver', name: 'Caregiver', icon: <HandHelping className="w-8 h-8" />, description: 'Caring, helpful, looks after others', color: 'bg-orange-500' },
 { id: 'jester', name: 'Jester', icon: <Laugh className="w-8 h-8" />, description: 'Humorous, fun, makes everyone laugh', color: 'bg-indigo-500' },
];

const QUESTIONS = [
 // Nhóm 1: Sở thích chung
 { id: 1, group: "Hobbies", text: "Do you have any hobbies?", vocab: "unwind / free time / fascinating" },
 { id: 2, group: "Hobbies", text: "What do you usually do in your free time?", vocab: "hang out / relax / a big fan of" },
 { id: 3, group: "Hobbies", text: "Have your hobbies changed since you were a child?", vocab: "used to / grow up / nowadays" },
 { id: 4, group: "Hobbies", text: "Is there any new hobby you want to try in the future?", vocab: "give it a try / challenging / broaden my horizons" },
 { id: 5, group: "Hobbies", text: "Do you like collecting things?", vocab: "souvenirs / remind me of / habit" },
 // Nhóm 2: Thể thao
 { id: 6, group: "Sports", text: "Do you like playing sports?", vocab: "stay in shape / keep fit / absolutely" },
 { id: 7, group: "Sports", text: "What is the most popular sport in your country?", vocab: "football / national sport / team spirit" },
 { id: 8, group: "Sports", text: "Do you prefer playing or watching sports?", vocab: "sweat / thrilling / atmosphere" },
 // Nhóm 3: Âm nhạc & Đọc sách
 { id: 9, group: "Music & Reading", text: "Do you like reading books?", vocab: "immerse myself in / escape from reality / comic books" },
 { id: 10, group: "Music & Reading", text: "What kind of music do you enjoy listening to?", vocab: "catchy melody / lift my mood / background music" },
 { id: 11, group: "Music & Reading", text: "Do you play any musical instruments?", vocab: "lack of patience / rhythm / give up" },
 // Nhóm 4: Thời gian rảnh & Cuối tuần
 { id: 12, group: "Free time", text: "What do you usually do on weekends?", vocab: "sleep in / recharge my batteries / prepare for" },
 { id: 13, group: "Free time", text: "Do you prefer spending your free time alone or with others?", vocab: "me-time / socialize / depends on my mood" },
 { id: 14, group: "Free time", text: "Do you like going to the cinema in your free time?", vocab: "blockbuster / visual effects / once in a blue moon" },
 { id: 15, group: "Free time", text: "How much free time do you have every day?", vocab: "tight schedule / a couple of hours / make the most of" },
];

const FILLERS = [
  "To be honest,...",
  "Well, you know,...",
  "Actually,...",
  "To tell you the truth,...",
  "Let me see..."
];

type AppState = 'WELCOME' | 'TEST' | 'COMPLETION' | 'SUBMITTED';

export default function App() {
 const [state, setState] = useState<AppState>('WELCOME');
 const [name, setName] = useState('');
 const [selectedArchetype, setSelectedArchetype] = useState<any>(null);
 const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
 const [timeLeft, setTimeLeft] = useState(30);
 const [isRecording, setIsRecording] = useState(false);
 const [audioBlobs, setAudioBlobs] = useState<Blob[]>([]);
 const [isSubmitting, setIsSubmitting] = useState(false);
 const [error, setError] = useState<string | null>(null);

 const mediaRecorderRef = useRef<MediaRecorder | null>(null);
 const chunksRef = useRef<Blob[]>([]);
 const timerRef = useRef<NodeJS.Timeout | null>(null);
 const containerRef = useRef<HTMLDivElement>(null);
 const hasSubmittedRef = useRef(false);

 // --- FULLSCREEN LOGIC ---
 useEffect(() => {
   const handleFullscreenChange = () => {
     if (!document.fullscreenElement && state === 'TEST') {
       alert("MISSION ABORTED: Thoát chế độ Fullscreen đồng nghĩa với việc vi phạm kỷ luật 1A. Resetting...");
       resetTest();
     }
   };
   document.addEventListener('fullscreenchange', handleFullscreenChange);
   return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
 }, [state]);

 const resetTest = () => {
   setState('WELCOME');
   setCurrentQuestionIndex(0);
   setAudioBlobs([]);
   setIsRecording(false);
   if (timerRef.current) clearInterval(timerRef.current);
   if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
     mediaRecorderRef.current.stop();
   }
 };

 const startTest = async () => {
   if (!name.trim() || !selectedArchetype) {
     setError("Chiến binh cần danh tính và hệ nhân vật!");
     return;
   }
   try {
     if (containerRef.current?.requestFullscreen) {
        await containerRef.current.requestFullscreen();
     }
     setState('TEST');
     startQuestion(0);
   } catch (err) { 
     setState('TEST'); 
     startQuestion(0); 
   }
 };

 // --- RECORDING LOGIC ---
 const startRecording = async () => {
   try {
     const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
     const mediaRecorder = new MediaRecorder(stream);
     mediaRecorderRef.current = mediaRecorder;
     chunksRef.current = [];
     mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
     mediaRecorder.onstop = () => {
       const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
       setAudioBlobs(prev => [...prev, blob]);
       stream.getTracks().forEach(track => track.stop());
     };
     mediaRecorder.start();
     setIsRecording(true);
   } catch (err) { 
     setError("Lỗi: Không thể truy cập Microphone!"); 
   }
 };

 const stopRecording = () => {
   if (mediaRecorderRef.current?.state === 'recording') {
     mediaRecorderRef.current.stop();
     setIsRecording(false);
   }
 };

 // --- FLOW LOGIC ---
 const startQuestion = (index: number) => {
   setCurrentQuestionIndex(index);
   setTimeLeft(30);
   if (timerRef.current) clearInterval(timerRef.current);
   timerRef.current = setInterval(() => {
     setTimeLeft(prev => {
       if (prev <= 1) {
         if (timerRef.current) clearInterval(timerRef.current);
         handleQuestionEnd(index);
         return 0;
       }
       return prev - 1;
     });
   }, 1000);
 };

 const handleQuestionEnd = (index: number) => {
   stopRecording();
   setTimeout(() => {
     if (index < QUESTIONS.length - 1) {
       startQuestion(index + 1);
     } else {
       setState('COMPLETION');
       confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
     }
   }, 1200);
 };

 const submitTest = async () => {
   setIsSubmitting(true);
   try {
     const textMsg = `🎙 SPEAKING PART 1: OVERCLOCK MISSION (15Qs)\n👤 Warrior: ${name}\n🎭 Archetype: ${selectedArchetype?.name}\n📅 Date: ${new Date().toLocaleDateString()}`;
     await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
       method: 'POST', 
       headers: { 'Content-Type': 'application/json' },
       body: JSON.stringify({ chat_id: CHAT_ID, text: textMsg }),
     });

     for (let i = 0; i < audioBlobs.length; i++) {
       const formData = new FormData();
       formData.append('chat_id', CHAT_ID);
       formData.append('audio', audioBlobs[i], `Q${i + 1}_${name}.webm`);
       formData.append('caption', `Q${i + 1}: ${QUESTIONS[i].text}\nTarget Vocab: ${QUESTIONS[i].vocab}`);
       await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendAudio`, { method: 'POST', body: formData });
     }
     setState('SUBMITTED');
   } catch (err) { 
     setError("HQ Connection Failed! Vui lòng báo cáo lại với Thầy Trường."); 
   } finally { 
     setIsSubmitting(false); 
   }
 };

 useEffect(() => {
   if (state === 'COMPLETION' && !hasSubmittedRef.current) {
     hasSubmittedRef.current = true;
     submitTest();
   }
   if (state === 'WELCOME') hasSubmittedRef.current = false;
 }, [state]);

 return (
   <div ref={containerRef} className="min-h-screen bg-[#050505] text-zinc-100 font-sans selection:bg-red-500/30 overflow-hidden flex flex-col items-center justify-center p-4">
     <AnimatePresence mode="wait">
       {state === 'WELCOME' && (
         <motion.div key="welcome" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full max-w-4xl bg-[#111111] p-8 rounded-[2.5rem] border border-white/5 shadow-2xl overflow-y-auto max-h-[90vh] custom-scrollbar">
           <div className="text-center mb-8">
             <div className="inline-flex items-center justify-center p-3 bg-red-500/10 text-red-500 rounded-full mb-4 border border-red-500/20"><AlertOctagon size={32} /></div>
             <h1 className="text-4xl font-black bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent mb-2 uppercase tracking-tighter">SPEAKING MISSION 09: OVERCLOCK</h1>
             <p className="text-zinc-500 font-bold uppercase tracking-[0.2em] text-[10px]">Honor Class 1A • Target Band 5.5</p>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
              <div className="bg-white/5 p-5 rounded-3xl border border-white/5 space-y-3">
                <h3 className="text-emerald-500 font-black flex items-center gap-2 uppercase text-xs tracking-widest"><CheckCircle2 size={16}/> A.R.E STRUCTURE</h3>
                <p className="text-[11px] text-zinc-400 leading-relaxed"><span className="text-zinc-100 font-bold">A - Answer:</span> Trả lời trực tiếp.<br/><span className="text-zinc-100 font-bold">R - Reason:</span> Giải thích tại sao.<br/><span className="text-zinc-100 font-bold">E - Example:</span> Đưa ví dụ cụ thể.</p>
              </div>
              <div className="bg-white/5 p-5 rounded-3xl border border-white/5 space-y-3">
                <h3 className="text-blue-500 font-black flex items-center gap-2 uppercase text-xs tracking-widest"><MessageSquare size={16}/> FILLER 1A</h3>
                <p className="text-[11px] text-zinc-400 leading-relaxed italic">"To be honest...", "Actually...", "Well, you know...", "Let me see..."</p>
              </div>
           </div>

           <div className="space-y-8">
             <div className="max-w-md mx-auto">
               <label className="block text-[10px] font-black text-zinc-500 mb-2 uppercase tracking-widest text-center">Xác nhận danh tính</label>
               <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nhập tên của em..." className="w-full bg-black border border-white/10 rounded-2xl px-4 py-4 text-center focus:ring-2 focus:ring-red-500 outline-none transition-all font-bold text-red-500 text-lg" />
             </div>

             <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
               {ARCHETYPES.map((arch) => (
                 <button key={arch.id} onClick={() => setSelectedArchetype(arch)} className={`flex flex-col items-center p-3 rounded-2xl border-2 transition-all ${selectedArchetype?.id === arch.id ? 'border-red-500 bg-red-500/10' : 'border-white/5 hover:bg-white/10'}`}>
                   <div className="text-zinc-400 mb-1">{arch.icon}</div>
                   <h4 className="font-bold text-[8px] uppercase">{arch.name}</h4>
                 </button>
               ))}
             </div>

             <div className="bg-red-500/5 p-6 rounded-3xl border border-red-500/10">
                <h3 className="text-red-500 font-black text-xs uppercase mb-3 flex items-center gap-2"><Shield size={16}/> LỜI THỀ KỶ LUẬT 1A</h3>
                <p className="text-[10px] text-zinc-500 leading-relaxed italic mb-4">"Nói sai cũng được, nhưng phải nói liên tục. Nếu dưới 15s hoặc im lặng quá 3s mà không dùng Filler: Ghi âm lại toàn bộ 15 câu từ đầu. Thầy Trường không chấp nhận sự bỏ cuộc."</p>
                <label className="flex items-center justify-center gap-3 cursor-pointer group">
                  <input type="checkbox" required className="w-5 h-5 rounded border-red-500 bg-zinc-900 checked:bg-red-600" />
                  <span className="text-[10px] font-black uppercase text-zinc-400 group-hover:text-white">I accept the terms of engagement.</span>
                </label>
             </div>

             {error && <p className="text-red-500 text-center text-[10px] font-black uppercase">{error}</p>}

             <button onClick={startTest} className="w-full bg-red-600 hover:bg-red-500 py-5 rounded-2xl font-black text-lg shadow-xl active:scale-95 uppercase tracking-widest shadow-red-900/20">BẮT ĐẦU RECORDING MISSION</button>
           </div>
         </motion.div>
       )}

       {state === 'TEST' && (
         <motion.div key="test" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full max-w-7xl flex gap-6 h-[92vh]">
            {/* Left: Toolkit Sidebar */}
            <div className="w-80 space-y-4 overflow-y-auto pr-2 custom-scrollbar">
              <div className="bg-[#111111] p-6 rounded-[2rem] border border-white/5 shadow-xl">
                <h3 className="text-emerald-500 font-black text-[10px] mb-4 uppercase tracking-widest flex items-center gap-2"><Zap size={14}/> A.R.E Checklist</h3>
                <div className="space-y-4">
                  <div className="flex items-center gap-3 text-[11px] font-bold"><div className="w-6 h-6 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-500">A</div> <span>Direct Answer</span></div>
                  <div className="flex items-center gap-3 text-[11px] font-bold"><div className="w-6 h-6 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-500">R</div> <span>Give a Reason</span></div>
                  <div className="flex items-center gap-3 text-[11px] font-bold"><div className="w-6 h-6 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-500">E</div> <span>Specific Example</span></div>
                </div>
              </div>
              
              <div className="bg-[#111111] p-6 rounded-[2rem] border border-white/5 shadow-xl">
                <h3 className="text-blue-500 font-black text-[10px] mb-4 uppercase tracking-widest">Filler Toolkit</h3>
                <div className="space-y-2">
                  {FILLERS.map(f => <div key={f} className="text-[10px] font-bold text-zinc-400 bg-white/5 p-3 rounded-xl border border-white/5">{f}</div>)}
                </div>
              </div>
            </div>

            {/* Main: Question Area */}
            <div className="flex-1 flex flex-col">
              <div className="bg-[#111111] p-5 rounded-[1.5rem] border border-white/5 flex justify-between items-center mb-6 shadow-xl">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center bg-red-500/20 text-red-500">{selectedArchetype?.icon}</div>
                  <div><h3 className="font-black text-sm uppercase">{name}</h3><p className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest">{QUESTIONS[currentQuestionIndex].group} • Q{currentQuestionIndex + 1}/15</p></div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-center bg-black px-5 py-2 rounded-xl border border-white/10">
                    <div className={`text-2xl font-mono font-black ${timeLeft < 5 ? 'text-red-500 animate-pulse' : 'text-zinc-100'}`}>{timeLeft}s</div>
                    <p className="text-[7px] text-zinc-500 uppercase font-black tracking-widest">Time Limit</p>
                  </div>
                </div>
              </div>

              <div className="flex-1 bg-[#111111] rounded-[3rem] border border-white/5 flex flex-col items-center justify-center text-center p-12 relative overflow-hidden shadow-2xl">
                <div className="relative z-10 space-y-10">
                  <span className="px-5 py-2 bg-red-500/10 text-red-500 rounded-full text-[10px] font-black tracking-[0.2em] border border-red-500/20">TASK 1 MISSION</span>
                  <motion.h2 key={currentQuestionIndex} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="text-4xl md:text-5xl font-black leading-[1.1] tracking-tighter max-w-3xl text-zinc-100">{QUESTIONS[currentQuestionIndex].text}</motion.h2>
                  <div className="bg-emerald-500/5 border border-emerald-500/10 p-6 rounded-[2rem] max-w-xl mx-auto">
                    <p className="text-[10px] font-black text-emerald-500 uppercase mb-3 tracking-widest flex items-center justify-center gap-2"><Zap size={14}/> Target Vocabulary (Mandatory)</p>
                    <p className="text-lg font-mono text-emerald-400 font-bold">{QUESTIONS[currentQuestionIndex].vocab}</p>
                  </div>
                </div>
                
                {/* Recording Pulse Background */}
                {isRecording && <motion.div animate={{ scale: [1, 1.3, 1], opacity: [0.05, 0.15, 0.05] }} transition={{ repeat: Infinity, duration: 2 }} className="absolute inset-0 bg-red-600 rounded-full blur-[120px]" />}
              </div>

              <div className="mt-8 flex flex-col items-center gap-4">
                <button onClick={isRecording ? stopRecording : startRecording} className={`w-24 h-24 rounded-full flex items-center justify-center transition-all active:scale-90 shadow-2xl ${isRecording ? 'bg-red-600 shadow-red-900/50' : 'bg-zinc-800 hover:bg-zinc-700 border border-white/10'}`}>
                  {isRecording ? <MicOff size={36} /> : <Mic size={36} />}
                </button>
                <p className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.3em]">{isRecording ? 'RECORDING IN PROGRESS...' : 'PRESS TO INITIALIZE ANSWER'}</p>
              </div>
            </div>
         </motion.div>
       )}

       {(state === 'COMPLETION' || state === 'SUBMITTED') && (
         <motion.div key="completion" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center space-y-8 max-w-xl bg-[#111111] p-12 rounded-[3.5rem] border border-white/5 shadow-2xl">
           <div className="w-24 h-24 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center mx-auto border border-emerald-500/20 shadow-emerald-900/20 shadow-xl"><Trophy size={48} /></div>
           <div>
              <h1 className="text-5xl font-black mb-3 uppercase tracking-tighter">Mission Accomplished</h1>
              <p className="text-zinc-500 italic font-medium leading-relaxed">"Chúc mừng, em đã hoàn thành 15 chặng đua sinh tồn. Dữ liệu đang được bắn về HQ để Thầy Trường thẩm định."</p>
           </div>
          
           <div className="bg-black/50 p-8 rounded-[2.5rem] border border-white/5">
             {state === 'COMPLETION' ? (
               <div className="flex flex-col items-center gap-5">
                 <Loader2 className="animate-spin text-red-500" size={40} />
                 <p className="font-black text-[10px] uppercase text-red-500 tracking-[0.3em]">Transmitting audio feeds to encrypted HQ...</p>
               </div>
             ) : (
               <div className="flex flex-col items-center gap-6">
                 <div className="flex items-center gap-2 text-emerald-500 bg-emerald-500/10 px-6 py-2 rounded-full border border-emerald-500/20 font-black text-[10px] uppercase tracking-widest"><CheckCircle2 size={16}/> Uplink Established</div>
                 <p className="font-bold text-zinc-300 text-sm">Toàn bộ 15 file ghi âm đã được nộp thành công!</p>
                 <button onClick={() => window.location.reload()} className="mt-4 px-10 py-4 bg-zinc-800 hover:bg-zinc-700 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all">Return to Headquarters</button>
               </div>
             )}
           </div>
         </motion.div>
       )}
     </AnimatePresence>

     <style>{`
       .custom-scrollbar::-webkit-scrollbar { width: 4px; }
       .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
       .custom-scrollbar::-webkit-scrollbar-thumb { background: #333; border-radius: 10px; }
       .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #444; }
     `}</style>
   </div>
 );
}
