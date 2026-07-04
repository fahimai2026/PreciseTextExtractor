import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Clock, Search, FileText, ScanText, Languages, Trash2, Loader2, Image, List } from 'lucide-react';
import { query, collection, where, getDocs, orderBy, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuthStore } from '../store';
import { toast } from 'sonner';

export function HistoryPage() {
  const { user } = useAuthStore();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, ocr, translate

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const ocrQ = query(collection(db, 'ocr_requests'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'));
      const transQ = query(collection(db, 'translations'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'));

      const [ocrSnap, transSnap] = await Promise.all([getDocs(ocrQ), getDocs(transQ)]);
      
      const combined = [
        ...ocrSnap.docs.map(doc => ({ id: doc.id, type: 'ocr', ...doc.data() } as any)),
        ...transSnap.docs.map(doc => ({ id: doc.id, type: 'translation', ...doc.data() } as any))
      ];
      
      combined.sort((a, b) => {
         const dateA = new Date(a.createdAt).getTime();
         const dateB = new Date(b.createdAt).getTime();
         return dateB - dateA;
      });
      setItems(combined);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const handleDelete = async (id: string, type: string) => {
    try {
      const colName = type === 'ocr' ? 'ocr_requests' : 'translations';
      await deleteDoc(doc(db, colName, id));
      toast.success('Record deleted from history');
      setItems(items.filter(item => item.id !== id));
    } catch (err) {
      toast.error('Failed to delete history record');
    }
  };

  const filteredItems = items.filter(item => {
    if (filter === 'all') return true;
    return item.type === filter;
  });

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-20">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
           <List className="text-indigo-400" size={28} /> Activity Logs
        </h1>
        <p className="text-[#A1A1AA]">Audit trail of all OCR extractions, AI analyses, and translations.</p>
      </div>

      <Card className="bg-[#0A0A0B]/60 border-[#27272A] backdrop-blur-xl shadow-xl shadow-black/40">
        <CardHeader className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-[#27272A] pb-4 bg-[#18181B]/50 rounded-t-xl">
          <div className="flex bg-[#18181B] border border-[#27272A] rounded-lg p-1 w-full sm:w-auto">
             {['all', 'ocr', 'translation'].map((f) => (
               <button
                 key={f}
                 onClick={() => setFilter(f)}
                 className={`flex-1 sm:flex-none px-4 py-1.5 rounded-md text-sm font-medium capitalize transition-colors ${
                   filter === f ? 'bg-indigo-500/20 text-indigo-300 shadow' : 'text-[#A1A1AA] hover:text-zinc-300 hover:bg-[#27272A]/50'
                 }`}
               >
                 {f === 'ocr' ? 'Extractions' : f === 'translation' ? 'Translations' : 'All'}
               </button>
             ))}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto min-h-[400px]">
             {loading ? (
               <div className="flex justify-center items-center h-48">
                 <Loader2 size={32} className="animate-spin text-indigo-500" />
               </div>
             ) : filteredItems.length === 0 ? (
               <div className="flex flex-col items-center justify-center p-12 text-[#A1A1AA]">
                 <Clock size={48} className="mb-4 opacity-50" />
                 <p className="text-lg font-medium text-zinc-300">No records found</p>
                 <p className="text-sm">Your history is currently empty.</p>
               </div>
             ) : (
               <table className="w-full text-left text-sm text-zinc-400">
                 <thead className="text-xs uppercase bg-[#0A0A0B]/50 border-b border-[#27272A] text-zinc-500">
                   <tr>
                     <th className="px-6 py-4 font-medium">Type</th>
                     <th className="px-6 py-4 font-medium">Details</th>
                     <th className="px-6 py-4 font-medium">Date</th>
                     <th className="px-6 py-4 font-medium text-right">Actions</th>
                   </tr>
                 </thead>
                 <tbody className="divide-y divide-[#27272A]">
                   {filteredItems.map(item => (
                     <tr key={item.id} className="hover:bg-[#18181B]/50 transition-colors">
                       <td className="px-6 py-4 whitespace-nowrap">
                         {item.type === 'ocr' ? (
                           <div className="flex items-center gap-2 text-indigo-400 font-medium">
                             <ScanText size={16} /> OCR
                           </div>
                         ) : (
                           <div className="flex items-center gap-2 text-violet-400 font-medium">
                             <Languages size={16} /> Translation
                           </div>
                         )}
                       </td>
                       <td className="px-6 py-4">
                         {item.type === 'ocr' ? (
                           <div>
                             <p className="text-zinc-200 font-medium mb-1 truncate max-w-xs">{item.fileName}</p>
                             <p className="text-xs text-zinc-500 truncate max-w-md">{item.engineUsed} • {item.confidence}% Confidence</p>
                           </div>
                         ) : (
                           <div>
                             <p className="text-zinc-200 font-medium mb-1">
                               {item.sourceLanguage} → {item.targetLanguage} <span className="text-indigo-400 ml-2">({item.mode})</span>
                             </p>
                             <p className="text-xs text-zinc-500 truncate max-w-md">{item.translatedText}</p>
                           </div>
                         )}
                       </td>
                       <td className="px-6 py-4 whitespace-nowrap">
                          {new Date(item.createdAt).toLocaleDateString()} <br />
                          <span className="text-xs text-zinc-600">{new Date(item.createdAt).toLocaleTimeString()}</span>
                       </td>
                       <td className="px-6 py-4 text-right">
                         <Button variant="ghost" size="icon" className="text-zinc-500 hover:text-red-400 hover:bg-red-950/50" onClick={() => handleDelete(item.id, item.type)}>
                           <Trash2 size={16} />
                         </Button>
                       </td>
                     </tr>
                   ))}
                 </tbody>
               </table>
             )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
