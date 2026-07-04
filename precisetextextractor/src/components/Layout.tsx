import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store';
import { signInWithGoogle, logOut } from '../lib/firebase';
import { 
  ScanText, FileText, Globe, Clock, Settings, ShieldCheck, 
  LayoutDashboard, LogIn, LogOut, Loader2, Workflow, FolderSync, MessageSquareCode,
  LineChart, Users
} from 'lucide-react';
import { Button } from './ui/button';
import { cn } from '../lib/utils';
import { motion } from 'framer-motion';

export function Layout() {
  const { user, isAuthLoaded, isAdmin } = useAuthStore();
  const location = useLocation();

  if (!isAuthLoaded) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-zinc-950 text-white">
        <Loader2 className="animate-spin text-zinc-500 h-8 w-8" />
      </div>
    );
  }

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Live OCR', path: '/ocr', icon: ScanText },
    { label: 'Translation AI', path: '/translate', icon: Globe },
    { label: 'Doc Chat (RAG)', path: '/chat', icon: MessageSquareCode },
    { label: 'Settings', path: '/settings', icon: Settings },
  ];

  if (isAdmin) {
    navItems.push({ label: 'Admin', path: '/admin', icon: ShieldCheck });
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#0A0A0B] text-zinc-50 font-sans dark text-sm">
      {/* Sidebar Navigation */}
      <nav className="w-64 border-r border-[#1F1F22] bg-[#0A0A0B]/80 backdrop-blur-xl flex flex-col pt-6 z-10 shrink-0">
        <div className="px-6 mb-8 flex items-center gap-3">
          <div className="bg-indigo-500 p-1.5 rounded-lg text-white shadow-lg shadow-indigo-500/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
             <ScanText size={20} className="stroke-[2.5]" />
          </div>
          <h1 className="text-lg font-semibold tracking-tight text-white flex-1">PreciseText AI</h1>
        </div>

        <div className="flex-1 px-4 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname.startsWith(item.path);
            const Icon = item.icon;
            
            return (
              <Link key={item.path} to={item.path} className="relative block">
                {isActive && (
                  <motion.div 
                    layoutId="active-nav-bg"
                    className="absolute inset-0 bg-[#27272A] rounded-xl"
                    initial={false}
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <div className={cn(
                  "relative flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors font-medium",
                  isActive ? "text-white" : "text-[#A1A1AA] hover:text-zinc-200 hover:bg-white/5"
                )}>
                  <Icon size={18} className={cn("shrink-0", isActive ? "text-indigo-400" : "")} />
                  {item.label}
                </div>
              </Link>
            )
          })}
        </div>

        <div className="p-4 mt-auto border-t border-[#1F1F22]">
          {!user ? (
            <Button variant="outline" className="w-full justify-start gap-2 border-[#27272A] bg-[#18181B] hover:bg-[#27272A]" onClick={signInWithGoogle}>
              <LogIn size={16} />
              Sign In
            </Button>
          ) : (
             <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3 px-2">
                   <img src={user.photoURL || `https://ui-avatars.com/api/?name=${user.email}`} className="w-8 h-8 rounded-full border border-[#27272A]" alt="Avatar"/>
                   <div className="flex flex-col flex-1 min-w-0">
                       <span className="text-zinc-200 font-medium truncate">{user.displayName || 'User'}</span>
                       <span className="text-zinc-500 text-xs truncate">{user.email}</span>
                   </div>
                </div>
               <Button variant="ghost" className="w-full justify-start gap-2 text-zinc-400 hover:text-red-400 hover:bg-red-950/30" onClick={logOut}>
                  <LogOut size={16} />
                  Log Out
               </Button>
             </div>
          )}
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 relative overflow-y-auto w-full">
         <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-900/10 via-[#0A0A0B] to-[#0A0A0B] pointer-events-none" />
         {user ? (
            <div className="relative z-10 w-full max-w-7xl mx-auto p-4 md:p-8">
               <Outlet />
            </div>
         ) : (
            <div className="relative z-10 w-full h-full flex flex-col items-center justify-center p-8 text-center text-zinc-400">
                <ScanText size={48} className="text-zinc-600 mb-6" />
                <h2 className="text-2xl font-semibold text-white mb-2">Welcome to PreciseTextExtractor AI</h2>
                <p className="max-w-md">The Enterprise Platform for AI OCR, Document Understanding, and Translation.</p>
                <Button className="mt-8 gap-2 bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-900/20" onClick={signInWithGoogle}>
                  <LogIn size={16} />
                  Sign in to Workspace
                </Button>
            </div>
         )}
      </main>
    </div>
  );
}
