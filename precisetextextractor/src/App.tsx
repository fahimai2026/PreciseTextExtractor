/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, testConnection, db } from './lib/firebase';
import { useAuthStore } from './store';
import { doc, getDoc } from 'firebase/firestore';
import { Toaster } from './components/ui/sonner';

import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { OCRPage } from './pages/OCRPage';
import { TranslationPage } from './pages/TranslationPage';
import { DocumentChatPage } from './pages/DocumentChatPage';
import { HistoryPage } from './pages/HistoryPage';
import { SettingsPage } from './pages/SettingsPage';
import { AdminPage } from './pages/AdminPage';

export default function App() {
  const { setAuthLoaded, setUser, setBackendConnected } = useAuthStore();

  useEffect(() => {
    testConnection();
    
    // Check backend connection
    fetch('/api/health')
      .then(async res => {
         if (res.ok) {
             try {
                 return await res.json();
             } catch (e) {
                 return { success: false };
             }
         }
         throw new Error('Backend not ok');
      })
      .then(data => {
         if (data && data.success) {
            setBackendConnected(true);
         } else {
            setBackendConnected(false);
         }
      })
      .catch(() => setBackendConnected(false));
    
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // Fetch user from DB to check role
        try {
            const userDoc = await getDoc(doc(db, 'users', user.uid));
            const isAdmin = userDoc.exists() && userDoc.data().role === 'admin';
            setUser(user, isAdmin);
        } catch (e) {
            setUser(user, false);
        }
      } else {
        setUser(null, false);
      }
      setAuthLoaded(true);
    });
    
    return () => unsubscribe();
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="ocr" element={<OCRPage />} />
          <Route path="translate" element={<TranslationPage />} />
          <Route path="chat" element={<DocumentChatPage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="admin" element={<AdminPage />} />
        </Route>
      </Routes>
      <Toaster />
    </BrowserRouter>
  );
}

