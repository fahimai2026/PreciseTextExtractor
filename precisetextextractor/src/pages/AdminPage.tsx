import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Users, Activity, Loader2, Database } from 'lucide-react';
import { query, collection, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuthStore } from '../store';
import { Navigate } from 'react-router-dom';

export function AdminPage() {
  const { user, isAdmin } = useAuthStore();
  const [stats, setStats] = useState({
     users: 0,
     totalOcr: 0,
     totalTrans: 0,
     loading: true
  });

  useEffect(() => {
    if (!isAdmin) return;
    
    async function loadData() {
      try {
        const uSnap = await getDocs(collection(db, 'users'));
        const oSnap = await getDocs(collection(db, 'ocr_requests'));
        const tSnap = await getDocs(collection(db, 'translations'));

        setStats({
          users: uSnap.size,
          totalOcr: oSnap.size,
          totalTrans: tSnap.size,
          loading: false
        });
      } catch (err) {
        console.error("Admin load error", err);
      }
    }
    loadData();
  }, [isAdmin]);

  if (!isAdmin) {
      return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
           <Database className="text-blue-500" /> Admin Console
        </h1>
        <p className="text-zinc-400">System-wide monitoring and configurations.</p>
      </div>

      {stats.loading ? (
         <div className="flex justify-center items-center h-48">
             <Loader2 size={32} className="animate-spin text-zinc-600" />
         </div>
      ) : (
         <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="bg-zinc-900/40 border-zinc-800 backdrop-blur-sm">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-zinc-400">Total Users</CardTitle>
                <Users className="h-5 w-5 text-blue-500" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-white">{stats.users}</div>
              </CardContent>
            </Card>

            <Card className="bg-zinc-900/40 border-zinc-800 backdrop-blur-sm">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-zinc-400">System OCR Tasks</CardTitle>
                <Activity className="h-5 w-5 text-emerald-500" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-white">{stats.totalOcr}</div>
              </CardContent>
            </Card>

            <Card className="bg-zinc-900/40 border-zinc-800 backdrop-blur-sm">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-zinc-400">System Translations</CardTitle>
                <Activity className="h-5 w-5 text-amber-500" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-white">{stats.totalTrans}</div>
              </CardContent>
            </Card>
         </div>
      )}
    </div>
  );
}
