import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Label } from '../components/ui/label';
import { Switch } from '../components/ui/switch';
import { Button } from '../components/ui/button';
import { Separator } from '../components/ui/separator';
import { Settings, Loader2 } from 'lucide-react';
import { useAuthStore } from '../store';
import { db } from '../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { toast } from 'sonner';

export function SettingsPage() {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [prefs, setPrefs] = useState({
    autoGrayscale: true,
    highContrast: true,
    noiseReduction: false,
    autoDeskew: true
  });

  useEffect(() => {
    async function loadPrefs() {
      if (!user) return;
      try {
        const docRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists() && docSnap.data().preferences) {
          setPrefs(docSnap.data().preferences);
        }
      } catch (err) {
        console.error("Failed to load prefs", err);
      } finally {
        setLoading(false);
      }
    }
    loadPrefs();
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const docRef = doc(db, 'users', user.uid);
      await setDoc(docRef, { preferences: prefs }, { merge: true });
      toast.success('Settings saved successfully');
    } catch (err) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const updatePref = (key: keyof typeof prefs, value: boolean) => {
    setPrefs(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-20">
      <div className="flex flex-col gap-1 mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
          <Settings className="text-indigo-400" size={28} /> Preferences & Settings
        </h1>
        <p className="text-zinc-400">Manage your extraction preferences and application settings.</p>
      </div>

      {loading ? (
          <div className="flex justify-center items-center h-48">
              <Loader2 size={32} className="animate-spin text-zinc-600" />
          </div>
      ) : (
      <div className="grid gap-6">
        <Card className="bg-[#0A0A0B]/60 border-[#27272A] backdrop-blur-xl shadow-xl shadow-black/40">
          <CardHeader className="border-b border-[#27272A] bg-[#18181B]/50">
            <CardTitle className="text-white">Image Preprocessing</CardTitle>
            <CardDescription className="text-zinc-400">Enhance OCR accuracy by applying pre-processing filters before extraction.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base text-zinc-200">Auto-Grayscale</Label>
                <p className="text-sm text-zinc-500">Convert images to grayscale automatically.</p>
              </div>
              <Switch checked={prefs.autoGrayscale} onCheckedChange={(c) => updatePref('autoGrayscale', c)} />
            </div>
            <Separator className="bg-[#27272A]" />
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base text-zinc-200">High Contrast Mode</Label>
                <p className="text-sm text-zinc-500">Boost text contrast against backgrounds.</p>
              </div>
              <Switch checked={prefs.highContrast} onCheckedChange={(c) => updatePref('highContrast', c)} />
            </div>
            <Separator className="bg-[#27272A]" />
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base text-zinc-200">Noise Reduction</Label>
                <p className="text-sm text-zinc-500">Smooth out grainy artifacts in scanned documents.</p>
              </div>
              <Switch checked={prefs.noiseReduction} onCheckedChange={(c) => updatePref('noiseReduction', c)} />
            </div>
            <Separator className="bg-[#27272A]" />
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label className="text-base text-zinc-200">Auto-Deskew</Label>
                <p className="text-sm text-zinc-500">Automatically straighten slanted images.</p>
              </div>
              <Switch checked={prefs.autoDeskew} onCheckedChange={(c) => updatePref('autoDeskew', c)} />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[#0A0A0B]/60 border-[#27272A] backdrop-blur-xl shadow-xl shadow-black/40">
          <CardHeader className="border-b border-[#27272A] bg-[#18181B]/50">
            <CardTitle className="text-white">API Keys & Engine</CardTitle>
            <CardDescription className="text-zinc-400">Configure your connection to cloud services.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-6">
             <div className="p-4 bg-[#18181B] border border-[#27272A] rounded-lg">
                <p className="text-sm font-medium text-emerald-400 mb-1">Status: Active</p>
                <p className="text-xs text-zinc-500">Gemini 2.5 Flash Engine is controlling the primary extraction sequence via Server.</p>
             </div>
             
             <div className="flex justify-end pt-4">
               <Button onClick={handleSave} disabled={saving} className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-[0_0_20px_rgba(79,70,229,0.2)]">
                  {saving ? <Loader2 className="animate-spin w-4 h-4 mr-2" /> : null}
                  Save Configuration
               </Button>
             </div>
          </CardContent>
        </Card>
      </div>
      )}
    </div>
  )
}
