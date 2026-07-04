import * as React from 'react';
import { useState } from 'react';
import { useDropzone, DropzoneOptions } from 'react-dropzone';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { ScanText, Copy, Download, UploadCloud, Loader2, PlaySquare, Languages, AlertCircle, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useAuthStore } from '../store';
import { useNavigate } from 'react-router-dom';

export function OCRPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [engine, setEngine] = useState<string>('cloud-vision');
  
  const { user, isBackendConnected } = useAuthStore();
  const navigate = useNavigate();

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.bmp', '.tiff'], 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    onDrop: (acceptedFiles: any[]) => {
      if (acceptedFiles[0]) {
        setFile(acceptedFiles[0]);
        if (acceptedFiles[0].type.startsWith('image/')) {
           setPreview(URL.createObjectURL(acceptedFiles[0]));
        } else {
           setPreview(null); // No preview for PDF yet
        }
        setResult(null);
      }
    }
  } as any);

  // Handle Paste
  const handlePaste = (e: React.ClipboardEvent) => {
      const items = e.clipboardData.items;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const blob = items[i].getAsFile();
          if (blob) {
            setFile(blob);
            setPreview(URL.createObjectURL(blob));
            setResult(null);
          }
        }
      }
  };

  const handleProcess = async () => {
    if (!file) return;
    setIsLoading(true);

    try {
      const formData = new FormData();
      formData.append('document', file);
      formData.append('engine', engine);

      const response = await fetch('/api/ocr/process', {
        method: 'POST',
        body: formData,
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
          const text = await response.text();
          throw new Error(`Server returned ${response.status} ${contentType}. Body: ${text.substring(0, 100)}`);
      }

      let data;
      try {
          data = await response.json();
      } catch (e) {
          throw new Error('Failed to parse JSON response from server.');
      }
      
      if (!data.success) throw new Error(data.error || 'Failed to process document');
      
      setResult(data.data || data);

      if (user && data.success) {
         try {
           const docRef = doc(collection(db, "ocr_requests"));
           await setDoc(docRef, {
             userId: user.uid,
             fileName: file.name,
             extractedText: (data.extractedText || "").substring(0, 1000000), // Enforce size limit
             confidence: data.confidence || 0,
             createdAt: serverTimestamp()
           });
         } catch (dbError: any) {
             handleFirestoreError(dbError, OperationType.WRITE, 'User History');
         }
      }
      
      toast.success('Document processed successfully');
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20" onPaste={handlePaste}>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-3xl font-bold tracking-tight text-white">Live OCR Engine</h1>
            <p className="text-[#A1A1AA]">Extract high-fidelity text using Gemini AI or Local Vision engines.</p>
          </div>
          <select 
             value={engine} 
             onChange={(e) => setEngine(e.target.value)}
             className="bg-[#18181B] border border-[#27272A] text-white text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block p-2.5"
          >
              <option value="cloud-vision">Gemini Vision (Cloud)</option>
              <option value="tesseract">Tesseract (Local)</option>
              <option value="easyocr">EasyOCR (Cloud)</option>
          </select>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="bg-[#0A0A0B]/60 border-[#27272A] backdrop-blur-xl shadow-xl shadow-black/40">
          <CardHeader>
            <CardTitle className="text-white">Input Document</CardTitle>
            <CardDescription className="text-[#A1A1AA]">Drag & drop an image or PDF, or paste from clipboard.</CardDescription>
          </CardHeader>
          <CardContent>
            <div 
              {...getRootProps()} 
              className={`
                border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all h-[400px] flex flex-col justify-center
                ${isDragActive ? 'border-indigo-500 bg-indigo-500/10' : 'border-[#27272A] hover:border-indigo-400/50 hover:bg-[#18181B]/50'}
              `}
            >
              <input {...getInputProps()} />
              
              {preview ? (
                <div className="relative h-full w-full rounded-lg overflow-hidden group">
                  <img src={preview} alt="Preview" className="w-full h-full object-contain bg-black/40" />
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <p className="text-white font-medium flex items-center gap-2">
                       <UploadCloud size={20} /> Replace File
                    </p>
                  </div>
                </div>
              ) : file && !preview ? (
                <div className="flex flex-col items-center justify-center space-y-4 text-zinc-300">
                    <FileText className="w-16 h-16 text-indigo-400" />
                    <p className="font-medium text-lg">{file.name}</p>
                    <p className="text-sm text-[#A1A1AA]">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center space-y-4 text-[#A1A1AA]">
                  <div className="p-4 bg-[#18181B] rounded-full shadow-inner shadow-black/50">
                    <UploadCloud className="w-10 h-10 text-indigo-400" />
                  </div>
                  <div>
                    <p className="font-medium text-zinc-200">Click or drag file to upload</p>
                    <p className="text-sm mt-1">PNG, JPG, PDF up to 50MB</p>
                    <p className="text-xs text-[#A1A1AA] mt-4">Support for Ctrl+V paste</p>
                  </div>
                </div>
              )}
            </div>

            <Button 
              className="w-full mt-6 bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-900/20" 
              size="lg"
              onClick={handleProcess}
              disabled={!file || isLoading || isBackendConnected === false}
            >
              {isLoading ? (
                <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Processing AI Pipeline...</>
              ) : isBackendConnected === false ? (
                <><AlertCircle className="mr-2 h-5 w-5" /> Backend Offline</>
              ) : (
                <><PlaySquare className="mr-2 h-5 w-5" /> Start Engine</>
              )}
            </Button>
          </CardContent>
        </Card>

        <Card className="bg-[#0A0A0B]/60 border-[#27272A] backdrop-blur-xl shadow-xl shadow-black/40 flex flex-col">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                 <CardTitle className="text-white">Extracted Data</CardTitle>
                 <CardDescription className="text-[#A1A1AA]">High-fidelity result view</CardDescription>
              </div>
              {result && (
                  <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-400 ring-1 ring-emerald-500/20 ring-inset">
                    {result.confidence}% Confidence
                  </span>
              )}
            </div>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col">
            <div className="relative flex-1 bg-[#18181B] border border-[#27272A] rounded-xl overflow-hidden min-h-[400px]">
              {result ? (
                <div className="absolute inset-0 overflow-y-auto p-6">
                  <pre className="whitespace-pre-wrap font-mono text-sm text-zinc-300 leading-relaxed">
                    {result.extractedText}
                  </pre>
                </div>
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-zinc-600 flex-col gap-3">
                  <ScanText size={32} />
                  <p>Awaiting engine execution</p>
                </div>
              )}
            </div>
            
            {result && (
              <div className="flex flex-wrap gap-3 mt-6">
                <Button variant="outline" className="flex-1 border-[#27272A] hover:bg-[#27272A]" onClick={() => {
                  navigator.clipboard.writeText(result.extractedText);
                  toast.success('Generated text copied');
                }}>
                  <Copy className="mr-2 h-4 w-4" /> Copy
                </Button>
                <div className="flex-1 flex relative group">
                    <Button variant="outline" className="w-full border-[#27272A] hover:bg-[#27272A]" onClick={() => {
                        const blob = new Blob([result.extractedText], { type: 'text/plain' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `PreciseText_${new Date().getTime()}.txt`;
                        a.click();
                        toast.success('Downloaded as TXT');
                    }}>
                        <Download className="mr-2 h-4 w-4" /> Export (.txt)
                    </Button>
                    
                    <div className="absolute bottom-full mb-2 left-0 w-full bg-[#18181B] border border-[#27272A] rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all flex flex-col overflow-hidden z-10">
                        <button className="text-left px-4 py-2 text-sm text-zinc-300 hover:bg-[#27272A] transition-colors" onClick={() => {
                            const blob = new Blob([JSON.stringify({ text: result.extractedText, confidence: result.confidence }, null, 2)], { type: 'application/json' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `PreciseText_${new Date().getTime()}.json`;
                            a.click();
                            toast.success('Downloaded as JSON');
                        }}>
                            JSON Format
                        </button>
                        <button className="text-left px-4 py-2 text-sm text-zinc-300 hover:bg-[#27272A] transition-colors" onClick={() => {
                            const markdown = `# Extracted Document\n\n${result.extractedText}`;
                            const blob = new Blob([markdown], { type: 'text/markdown' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `PreciseText_${new Date().getTime()}.md`;
                            a.click();
                            toast.success('Downloaded as Markdown');
                        }}>
                            Markdown (.md)
                        </button>
                        <button className="text-left px-4 py-2 text-sm text-zinc-300 hover:bg-[#27272A] transition-colors" onClick={() => {
                            const csvContent = `"Extracted Text"\n"${result.extractedText.replace(/"/g, '""')}"`;
                            const blob = new Blob([csvContent], { type: 'text/csv' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `PreciseText_${new Date().getTime()}.csv`;
                            a.click();
                            toast.success('Downloaded as CSV');
                        }}>
                            CSV Data
                        </button>
                    </div>
                </div>
                <Button variant="default" className="flex-1 bg-violet-600 hover:bg-violet-500 text-white" onClick={() => {
                  navigate('/translate', { state: { sourceText: result.extractedText } });
                }}>
                  <Languages className="mr-2 h-4 w-4" /> AI Translate
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
