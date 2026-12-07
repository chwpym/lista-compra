import { useEffect, useState } from 'react';
import { RefreshCw, WifiOff, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';

export function PwaStatusBar() {
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  );
  const [isUpdating, setIsUpdating] = useState(false);

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleUpdate = async () => {
    setIsUpdating(true);
    try {
      await updateServiceWorker(true);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div
      role="region"
      aria-label="Status do aplicativo"
      className="pointer-events-none fixed inset-x-3 bottom-3 z-40 flex flex-col items-end gap-2 sm:inset-x-auto sm:right-4 sm:bottom-4 sm:max-w-sm print:hidden"
    >
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {isOffline ? 'Sem conexão com a internet.' : ''}
        {needRefresh ? 'Nova versão do aplicativo disponível. Ações disponíveis.' : ''}
      </div>

      {isOffline && (
        <div
          role="status"
          className="pointer-events-auto flex w-full items-center gap-2.5 rounded-xl border border-amber-300/90 bg-amber-50/95 px-3.5 py-2.5 text-xs font-medium text-amber-950 shadow-lg backdrop-blur-xs dark:border-amber-700/80 dark:bg-amber-950/95 dark:text-amber-100"
        >
          <WifiOff className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <p className="min-w-0 flex-1 leading-snug">
            <span className="font-semibold">Sem conexão.</span> Verifique a rede para sincronizar dados.
          </p>
        </div>
      )}

      {needRefresh && (
        <div
          role="status"
          className="pointer-events-auto flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white/95 px-3.5 py-3 text-slate-900 shadow-lg backdrop-blur-xs dark:border-slate-700/80 dark:bg-slate-900/95 dark:text-slate-100"
        >
          <RefreshCw
            className={`h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400 ${
              isUpdating ? 'animate-spin motion-reduce:animate-none' : ''
            }`}
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Nova versão disponível
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Atualize para carregar as melhorias recentes.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleUpdate()}
              disabled={isUpdating}
              className="inline-flex h-8 items-center rounded-lg bg-brand-600 px-2.5 text-xs font-semibold text-brand-fg transition hover:bg-brand-700 disabled:opacity-60 dark:hover:bg-brand-500"
            >
              {isUpdating ? 'Atualizando...' : 'Atualizar agora'}
            </button>
            <button
              type="button"
              onClick={() => setNeedRefresh(false)}
              aria-label="Fechar aviso de atualização"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
