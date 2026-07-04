import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import { ErrorBoundary } from 'react-error-boundary';
import App from './App.tsx';
import './index.css';

function ErrorFallback({error}: {error: Error}) {
  return (
    <div className="min-h-screen bg-[#0A0A0B] flex flex-col items-center justify-center text-white p-4">
      <h2 className="text-xl font-bold text-red-500 mb-4">Something went wrong</h2>
      <pre className="text-sm bg-black/50 p-4 rounded-lg overflow-auto max-w-full text-zinc-300">
        {error.message}
      </pre>
      <button 
        onClick={() => window.location.reload()} 
        className="mt-6 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-medium"
      >
        Reload Application
      </button>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
