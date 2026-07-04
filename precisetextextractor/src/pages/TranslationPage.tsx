import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Copy, Languages, Loader2, ArrowRightLeft, Sparkles, Network, Briefcase } from 'lucide-react';
import { toast } from 'sonner';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useAuthStore } from '../store';
import { cn } from '../lib/utils';

const SUPPORTED_LANGUAGES = [
  "English", "Bangla", "Hindi", "Arabic", "Chinese", 
  "Japanese", "Korean", "Spanish", "French", "German",
  "Italian", "Portuguese", "Russian", "Dutch"
];

const TRANSLATION_MODES = [
  { id: 'Direct', icon: ArrowRightLeft, label: 'Direct Translation', desc: 'Literal and precise word-for-word.' },
  { id: 'Natural', icon: Network, label: 'Natural Flow', desc: 'Conversational and culturally aware.' },
  { id: 'Professional', icon: Briefcase, label: 'Professional', desc: 'Formal phrasing for enterprise context.' },
];

export function TranslationPage() {
  const location = useLocation();
  const { user } = useAuthStore();
  
  const [sourceText, setSourceText] = useState((location.state as any)?.sourceText || '');
  const [translatedText, setTranslatedText] = useState('');
  const [sourceLang, setSourceLang] = useState('Auto');
  const [targetLang, setTargetLang] = useState('English');
  const [mode, setMode] = useState('Natural');
  const [isTranslating, setIsTranslating] = useState(false);

  const handleTranslate = async () => {
    if (!sourceText.trim() || !user) return;
    setIsTranslating(true);

    try {
      const response = await fetch('/api/ai/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
           sourceLanguage: sourceLang,
           targetLanguage: targetLang,
           mode,
           text: sourceText
        })
      });

      if (!response.ok) {
          let errorMessage = `Request failed with status ${response.status}`;
          try {
              const text = await response.text();
              if (text.startsWith('{')) {
                  const errorData = JSON.parse(text);
                  errorMessage = errorData.error || errorMessage;
              } else if (text.includes('<html')) {
                  errorMessage = `Server returned an HTML error page (Status ${response.status}). This might indicate a payload limit or timeout.`;
              } else {
                  errorMessage = text.substring(0, 100);
              }
          } catch (e) {
              errorMessage = 'Failed to parse error response.';
          }
          throw new Error(errorMessage);
      }

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
          throw new Error('Expected JSON response from server');
      }

      let data;
      try {
          data = await response.json();
      } catch (e) {
          throw new Error('Expected valid JSON response from server');
      }
      
      if (!data.success) throw new Error(data.error || 'Translation failed');

      setTranslatedText(data.translatedText || data.data?.translatedText);
      toast.success("AI Translation complete");

      // Save to Firebase history
      try {
        const transId = doc(collection(db, 'translations')).id;
        await setDoc(doc(db, 'translations', transId), {
          ocrRequestId: 'ai_translation',
          userId: user.uid,
          sourceLanguage: sourceLang,
          targetLanguage: targetLang,
          mode,
          translatedText: data.translatedText,
          createdAt: serverTimestamp()
        });
      } catch (fbErr) {
        handleFirestoreError(fbErr, OperationType.CREATE, 'translations');
      }

    } catch (err: any) {
      toast.error(err.message || 'Error occurred during translation');
    } finally {
      setIsTranslating(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-20">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
          <Sparkles className="text-indigo-400" size={28} /> AI Translation Studio
        </h1>
        <p className="text-[#A1A1AA]">Advanced multi-modal translation optimized for document structures.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-2">
         {TRANSLATION_MODES.map((m) => (
            <div 
               key={m.id}
               onClick={() => setMode(m.id)}
               className={cn(
                 "p-4 rounded-xl border cursor-pointer transition-all flex flex-col gap-2",
                 mode === m.id ? "bg-indigo-500/10 border-indigo-500 shadow-[inset_0_0_20px_rgba(99,102,241,0.1)]" : "bg-[#0A0A0B]/60 border-[#27272A] hover:border-[#3F3F46]"
               )}
            >
               <div className="flex items-center gap-2">
                 <m.icon size={18} className={mode === m.id ? "text-indigo-400" : "text-zinc-500"} />
                 <span className={cn("font-medium", mode === m.id ? "text-indigo-300" : "text-zinc-300")}>{m.label}</span>
               </div>
               <p className="text-xs text-[#A1A1AA]">{m.desc}</p>
            </div>
         ))}
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Source Text */}
        <Card className="bg-[#0A0A0B]/60 border-[#27272A] backdrop-blur-xl shadow-xl shadow-black/40 flex-1 flex flex-col min-h-[500px]">
          <CardHeader className="border-b border-[#27272A] bg-[#18181B]/50 py-4">
            <div className="flex items-center justify-between">
              <select 
                 className="bg-[#18181B] text-white border border-[#27272A] rounded-lg px-3 py-1.5 outline-none focus:border-indigo-500 font-medium text-sm"
                 value={sourceLang}
                 onChange={(e) => setSourceLang(e.target.value)}
              >
                 <option value="Auto">Auto Detect</option>
                 {SUPPORTED_LANGUAGES.map(lang => (
                    <option key={lang} value={lang}>{lang}</option>
                 ))}
              </select>
              <Button variant="ghost" size="icon" className="hover:bg-[#27272A] text-zinc-400" onClick={() => copyToClipboard(sourceText)}>
                 <Copy size={16} />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="flex-1 p-0 flex flex-col">
            <textarea
               value={sourceText}
               onChange={(e) => setSourceText(e.target.value)}
               placeholder="Paste text or OCR output here to translate..."
               className="w-full h-full min-h-[400px] bg-transparent border-0 resize-none p-6 text-zinc-300 focus:ring-0 text-base leading-relaxed"
            />
          </CardContent>
        </Card>

        {/* Middle Controls (Desktop) */}
        <div className="flex items-center justify-center -my-2 lg:my-0 lg:-mx-2 z-10 w-full lg:w-auto shrink-0">
           <Button 
             onClick={handleTranslate} 
             disabled={isTranslating || !sourceText.trim()}
             className="w-16 h-16 rounded-full bg-indigo-600 hover:bg-indigo-500 shadow-[0_0_30px_rgba(79,70,229,0.3)] text-white shrink-0 outline outline-4 outline-[#0A0A0B]"
           >
              {isTranslating ? <Loader2 size={24} className="animate-spin" /> : <Languages size={24} />}
           </Button>
        </div>

        {/* Target Text */}
        <Card className="bg-[#0A0A0B]/60 border-[#27272A] backdrop-blur-xl shadow-xl shadow-black/40 flex-1 flex flex-col min-h-[500px]">
          <CardHeader className="border-b border-[#27272A] bg-[#18181B]/50 py-4">
            <div className="flex items-center justify-between">
              <select 
                 className="bg-[#18181B] text-white border border-[#27272A] rounded-lg px-3 py-1.5 outline-none focus:border-indigo-500 font-medium text-sm"
                 value={targetLang}
                 onChange={(e) => setTargetLang(e.target.value)}
              >
                 {SUPPORTED_LANGUAGES.map(lang => (
                    <option key={lang} value={lang}>{lang}</option>
                 ))}
              </select>
              {translatedText && (
                 <Button variant="ghost" size="icon" className="hover:bg-[#27272A] text-indigo-400" onClick={() => copyToClipboard(translatedText)}>
                   <Copy size={16} />
                 </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="flex-1 p-0 flex flex-col relative">
            {isTranslating ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0A0A0B]/50 backdrop-blur-sm z-10">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-500 mb-4" />
                <p className="text-indigo-300 font-medium tracking-wide">Enhancing Output...</p>
              </div>
            ) : null}
            <textarea
               value={translatedText}
               readOnly
               placeholder="AI enhanced translation will appear here..."
               className="w-full h-full min-h-[400px] bg-indigo-950/10 border-0 resize-none p-6 text-indigo-100 focus:ring-0 text-base leading-relaxed"
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
