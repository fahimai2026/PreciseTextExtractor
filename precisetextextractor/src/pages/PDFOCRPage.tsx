import { useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { FileText, Copy, Download, UploadCloud, Loader2, PlaySquare, Languages } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

export function PDFOCRPage() {
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const navigate = useNavigate();

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    onDrop: (acceptedFiles: any[]) => {
      if (acceptedFiles[0]) {
        setFile(acceptedFiles[0]);
        setResult(null);
      }
    }
  } as any);

  const handleProcess = async () => {
    if (!file) return;
    setIsLoading(true);

    try {
      const formData = new FormData();
      formData.append('pdf', file);

      const response = await fetch('/api/ocr/pdf', {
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

      if (!data.success) throw new Error(data.error || 'Failed to process PDF');

      setResult(data.data || data);
      toast.success("PDF processed successfully!");
    } catch (err: any) {
      toast.error(err.message || 'Failed to process document');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight text-white">PDF Text Extraction</h1>
        <p className="text-zinc-400">Extract text directly from structured or scanned PDF documents.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Upload */}
        <div className="space-y-6">
          <Card className="bg-zinc-900/40 border-zinc-800 backdrop-blur-sm h-full flex flex-col">
            <CardHeader>
              <CardTitle className="text-lg text-white">Upload PDF</CardTitle>
              <CardDescription className="text-zinc-400">
                Drag & drop a single PDF document here to begin extraction.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col">
              <div 
                {...getRootProps()} 
                className={`border-2 border-dashed rounded-xl flex-1 flex flex-col items-center justify-center p-10 cursor-pointer transition-colors ${
                  isDragActive ? 'border-amber-500 bg-amber-500/10' : 'border-zinc-700 hover:border-zinc-500 hover:bg-zinc-800/50'
                }`}
              >
                <input {...getInputProps()} />
                <FileText size={48} className="text-zinc-500 mb-4" />
                <p className="text-base font-medium text-zinc-300">Choose a PDF or drag & drop</p>
                {file && <p className="mt-4 text-emerald-400 font-medium truncate max-w-xs">{file.name}</p>}
              </div>

              <div className="mt-6">
                <Button 
                  onClick={handleProcess} 
                  disabled={!file || isLoading} 
                  className="w-full bg-amber-600 hover:bg-amber-500 text-white shadow-lg shadow-amber-900/20"
                  size="lg"
                >
                  {isLoading ? <Loader2 className="animate-spin mr-2" /> : <PlaySquare className="mr-2" />}
                  {isLoading ? 'Processing PDF...' : 'Extract Document'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Results */}
        <div className="space-y-6">
          <Card className="bg-zinc-900/40 border-zinc-800 backdrop-blur-sm h-full max-h-[800px] flex flex-col">
            <CardHeader className="border-b border-zinc-800 pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg text-white">Extracted Text</CardTitle>
                <span className="text-xs text-zinc-500 font-mono">Page 1 / 1</span>
              </div>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto p-4 flex flex-col relative">
               {!result && !isLoading && (
                 <div className="absolute inset-0 flex flex-col items-center justify-center text-zinc-600">
                    <FileText size={48} className="mb-4 opacity-50" />
                    <p>No results yet.</p>
                 </div>
               )}
               {isLoading && (
                 <div className="absolute inset-0 flex flex-col items-center justify-center text-amber-500">
                    <Loader2 size={40} className="animate-spin mb-4" />
                    <p className="text-sm font-medium animate-pulse">Running PDF Parsing Engine...</p>
                 </div>
               )}
               {result && (
                  <AnimatePresence>
                     <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex flex-col h-full"
                     >
                       <textarea 
                          readOnly 
                          value={result.extractedText}
                          className="w-full flex-1 bg-transparent border-0 text-zinc-300 resize-none focus:ring-0 whitespace-pre-wrap font-mono text-sm"
                       />
                       
                       <div className="flex flex-wrap items-center gap-3 pt-6 mt-auto border-t border-zinc-800">
                          <Button variant="default" size="sm" onClick={() => navigate('/translate', { state: { text: result.extractedText } })} className="ml-auto bg-blue-600 hover:bg-blue-500 text-white">
                             <Languages size={14} className="mr-2" /> Translate
                          </Button>
                       </div>
                     </motion.div>
                  </AnimatePresence>
               )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
