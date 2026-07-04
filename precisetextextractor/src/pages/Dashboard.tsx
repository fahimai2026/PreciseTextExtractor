import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Activity, Clock, FileText, Languages, ScanText } from 'lucide-react';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { useAuthStore } from '../store';

export function Dashboard() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState({
    totalRequests: 0,
    totalTranslations: 0,
    averageConfidence: 0,
    recentActivity: [] as any[]
  });

  useEffect(() => {
    async function loadStats() {
      if (!user) return;
      
      try {
        const ocrQuery = query(collection(db, "ocr_requests"), where("userId", "==", user.uid));
        const xlQuery = query(collection(db, "translations"), where("userId", "==", user.uid));
        const recentQuery = query(collection(db, "ocr_requests"), where("userId", "==", user.uid), orderBy("createdAt", "desc"), limit(5));

        const [ocrSnap, xlSnap, recentSnap] = await Promise.all([
          getDocs(ocrQuery),
          getDocs(xlQuery),
          getDocs(recentQuery)
        ]);

        let avgConf = 0;
        let totalRequests = ocrSnap.size;
        
        if (totalRequests > 0) {
            let sumConf = 0;
            ocrSnap.forEach((doc) => sumConf += doc.data().confidence || 0);
            avgConf = sumConf / totalRequests;
        }

        const recent = recentSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        setStats({
          totalRequests,
          totalTranslations: xlSnap.size,
          averageConfidence: avgConf,
          recentActivity: recent
        });

      } catch (err) {
        console.error("Failed to load dashboard stats", err);
      }
    }
    loadStats();
  }, [user]);

  const cards = [
    { title: "Total OCR Requests", value: stats.totalRequests, icon: ScanText, color: "text-indigo-400" },
    { title: "Translations Exported", value: stats.totalTranslations, icon: Languages, color: "text-emerald-400" },
    { title: "Average Confidence", value: stats.averageConfidence > 0 ? `${stats.averageConfidence.toFixed(1)}%` : '-', icon: Activity, color: "text-blue-400" },
    { title: "Storage Usage", value: stats.totalRequests > 0 ? `${stats.totalRequests * 1.5} MB` : '0 MB', icon: FileText, color: "text-amber-400" },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-20">
      <div className="flex flex-col gap-1 mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
          <Activity className="text-indigo-400" size={28} /> Dashboard
        </h1>
        <p className="text-[#A1A1AA]">Overview of your extraction activities and general statistics.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card, i) => (
          <motion.div
             key={card.title}
             initial={{ opacity: 0, y: 20 }}
             animate={{ opacity: 1, y: 0 }}
             transition={{ delay: i * 0.1 }}
          >
             <Card className="bg-[#0A0A0B]/60 border-[#27272A] backdrop-blur-xl shadow-xl shadow-black/40 h-full">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-zinc-400">{card.title}</CardTitle>
                  <card.icon className={`h-4 w-4 ${card.color}`} />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-white">{card.value}</div>
                </CardContent>
             </Card>
          </motion.div>
        ))}
      </div>

      <motion.div
         initial={{ opacity: 0, y: 20 }}
         animate={{ opacity: 1, y: 0 }}
         transition={{ delay: 0.4 }}
      >
        <div className="mt-8">
           <h2 className="text-lg font-medium text-white mb-4">Recent Executions</h2>
           <Card className="bg-[#0A0A0B]/60 border-[#27272A] backdrop-blur-xl shadow-xl shadow-black/40">
             <div className="divide-y divide-[#27272A]">
               {stats.recentActivity.length === 0 ? (
                 <div className="p-12 text-center text-zinc-500">
                     <Activity className="w-12 h-12 mx-auto mb-3 opacity-50" />
                     <p>No recent activity found. Head over to OCR to extract your first document.</p>
                 </div>
               ) : (
                 stats.recentActivity.map((activity) => (
                    <div key={activity.id} className="flex items-center gap-4 p-4 hover:bg-[#18181B]/50 transition-colors">
                       <div className="p-2 rounded-lg bg-[#18181B] border border-[#27272A]">
                         <ScanText size={20} className="text-indigo-400" />
                       </div>
                       <div className="flex-1 min-w-0 flex flex-col justify-center">
                         <p className="text-sm font-medium text-zinc-200 truncate">{activity.fileName}</p>
                         <p className="text-xs text-[#A1A1AA] mt-0.5">{activity.engineUsed} Engine • {new Date(activity.createdAt).toLocaleString()}</p>
                       </div>
                       <div className="text-right">
                         <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-400 ring-1 ring-emerald-500/20 ring-inset">
                           {activity.confidence.toFixed(1)}% Quality
                         </span>
                       </div>
                    </div>
                 ))
               )}
             </div>
           </Card>
        </div>
      </motion.div>

    </div>
  )
}
