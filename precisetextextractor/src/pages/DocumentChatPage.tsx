import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { MessageSquareCode, Send, Bot, User, Loader2, Sparkles, FileText, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useAuthStore } from '../store';

export function DocumentChatPage() {
  const [messages, setMessages] = useState<{role: 'user'|'assistant', content: string}[]>([
      { role: 'assistant', content: 'Hello! I am your AI document assistant. Paste an OCR extracted document on the left, and ask me anything about it on the right.' }
  ]);
  const [documentContext, setDocumentContext] = useState('');
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const endOfMessagesRef = useRef<HTMLDivElement>(null);
  
  const { isBackendConnected } = useAuthStore();

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!input.trim()) return;
    if (!documentContext.trim()) {
        toast.error("Please provide document context first.");
        return;
    }

    const newMessages = [...messages, { role: 'user' as const, content: input }];
    setMessages(newMessages);
    setInput('');
    setIsTyping(true);

    try {
       const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
              history: newMessages.filter(m => m.role !== 'assistant' || m.content !== 'Hello! I am your AI document assistant. Paste an OCR extracted document on the left, and ask me anything about it on the right.'),
              documentContext,
              message: input
          })
       });

       if (!res.ok) {
           let errorMessage = `Request failed with status ${res.status}`;
           try {
               const text = await res.text();
               if (text.startsWith('{')) {
                   const errorData = JSON.parse(text);
                   errorMessage = errorData.error || errorMessage;
               } else if (text.includes('<html')) {
                   errorMessage = `Server returned an HTML error page (Status ${res.status}). This might indicate a payload limit or timeout.`;
               } else {
                   errorMessage = text.substring(0, 100);
               }
           } catch (e) {
               errorMessage = 'Failed to parse error response.';
           }
           throw new Error(errorMessage);
       }

       const contentType = res.headers.get('content-type');
       if (!contentType || !contentType.includes('application/json')) {
           throw new Error('Expected JSON response from server');
       }

       let data;
       try {
           data = await res.json();
       } catch (e) {
           throw new Error('Expected valid JSON response from server');
       }
       if (!data.success) throw new Error(data.error || 'Failed to get AI response');

       setMessages(prev => [...prev, { role: 'assistant', content: data.reply || data.data?.reply }]);
    } catch (e: any) {
       console.error("Chat error:", e);
       toast.error(e.message || "Failed to get AI response");
       setMessages(prev => [...prev, { role: 'assistant', content: "Sorry, I encountered an error. Please check the backend connection." }]);
    } finally {
       setIsTyping(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-20 h-full flex flex-col">
       <div className="flex flex-col gap-1 shrink-0">
        <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
          <MessageSquareCode className="text-indigo-400" size={28} /> AI Document RAG
        </h1>
        <p className="text-[#A1A1AA]">Interact with your extracted documents directly. Ask questions, summarize, or extract semantic entities.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1 min-h-[600px]">
          {/* Document Context Panel */}
          <Card className="bg-[#0A0A0B]/60 border-[#27272A] backdrop-blur-xl shadow-xl shadow-black/40 flex flex-col">
             <CardHeader className="border-b border-[#27272A] bg-[#18181B]/50 py-4 flex flex-row items-center gap-3">
                <FileText className="text-indigo-400" size={20} />
                <div className="flex-1">
                   <CardTitle className="text-white text-base">Knowledge Base</CardTitle>
                   <CardDescription className="text-xs text-[#A1A1AA]">Paste OCR data here</CardDescription>
                </div>
             </CardHeader>
             <CardContent className="flex-1 p-0 flex flex-col">
                 <textarea
                   value={documentContext}
                   onChange={e => setDocumentContext(e.target.value)}
                   placeholder="Paste the extracted OCR document text here. The AI will use this as its ground-truth source..."
                   className="w-full h-full bg-transparent border-0 resize-none p-6 text-zinc-300 focus:ring-0 text-sm leading-relaxed font-mono"
                 />
             </CardContent>
          </Card>

          {/* Chat Interface */}
          <Card className="bg-[#0A0A0B]/60 border-[#27272A] backdrop-blur-xl shadow-xl shadow-black/40 flex flex-col h-full">
             <CardHeader className="border-b border-[#27272A] bg-[#18181B]/50 py-4 flex flex-row items-center gap-3">
                <Sparkles className="text-amber-400" size={20} />
                <div className="flex-1">
                   <CardTitle className="text-white text-base">RAG Chatbot</CardTitle>
                   <CardDescription className="text-xs text-[#A1A1AA]">Powered by Gemini 2.5 Flash</CardDescription>
                </div>
             </CardHeader>

             <CardContent className="flex-1 p-0 flex flex-col overflow-hidden">
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                   <AnimatePresence initial={false}>
                       {messages.map((m, idx) => (
                           <motion.div 
                              key={idx}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                           >
                               {m.role === 'assistant' && (
                                   <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center shrink-0 border border-indigo-500/30">
                                       <Bot size={16} className="text-indigo-400" />
                                   </div>
                               )}
                               <div className={`p-3 rounded-2xl max-w-[80%] text-sm leading-relaxed ${
                                   m.role === 'user' 
                                   ? 'bg-indigo-600 text-white rounded-tr-none' 
                                   : 'bg-[#18181B] border border-[#27272A] text-zinc-300 rounded-tl-none'
                               }`}>
                                   {m.content}
                               </div>
                           </motion.div>
                       ))}
                   </AnimatePresence>
                   {isTyping && (
                       <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
                           <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center shrink-0 border border-indigo-500/30">
                               <Bot size={16} className="text-indigo-400" />
                           </div>
                           <div className="p-3 rounded-2xl bg-[#18181B] border border-[#27272A] text-zinc-400 rounded-tl-none flex items-center gap-2">
                               <Loader2 size={14} className="animate-spin" /> Thinking...
                           </div>
                       </motion.div>
                   )}
                   <div ref={endOfMessagesRef} />
                </div>

                <div className="p-4 border-t border-[#27272A] bg-[#18181B]/50">
                    <form 
                       onSubmit={e => { e.preventDefault(); handleSend(); }}
                       className="relative flex items-center"
                    >
                        <input
                           type="text"
                           value={input}
                           onChange={e => setInput(e.target.value)}
                           disabled={isTyping || isBackendConnected === false}
                           placeholder={isBackendConnected === false ? "Backend Offline" : "Ask a question about the document..."}
                           className="w-full bg-[#27272A]/50 border border-[#3F3F46] text-white text-sm rounded-full pl-4 pr-12 py-3 focus:outline-none focus:border-indigo-500 focus:bg-[#27272A] transition-colors"
                        />
                        <button
                           type="submit"
                           disabled={isTyping || !input.trim() || isBackendConnected === false}
                           className="absolute right-2 p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                           {isBackendConnected === false ? <AlertCircle size={16} /> : <Send size={16} />}
                        </button>
                    </form>
                </div>
             </CardContent>
          </Card>
      </div>
    </div>
  );
}
