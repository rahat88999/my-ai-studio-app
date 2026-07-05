import React, { createContext, useContext, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, Info, CheckCircle2, XCircle, Bell, ShieldQuestion } from 'lucide-react';

interface DialogConfig {
  id: string;
  type: 'alert' | 'confirm';
  message: string;
  title?: string;
  alertType?: 'info' | 'success' | 'warning' | 'error';
  resolve: (value: any) => void;
}

interface DialogContextType {
  showAlert: (message: string, type?: 'info' | 'success' | 'warning' | 'error', title?: string) => Promise<void>;
  showConfirm: (message: string, title?: string) => Promise<boolean>;
}

const DialogContext = createContext<DialogContextType | null>(null);

export function useDialog() {
  const context = useContext(DialogContext);
  if (!context) {
    throw new Error('useDialog must be used within a DialogProvider');
  }
  return context;
}

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [dialogs, setDialogs] = useState<DialogConfig[]>([]);

  const showAlert = (
    message: string,
    type: 'info' | 'success' | 'warning' | 'error' = 'info',
    title?: string
  ): Promise<void> => {
    return new Promise((resolve) => {
      const id = Math.random().toString(36).substring(2, 9);
      setDialogs((prev) => [
        ...prev,
        {
          id,
          type: 'alert',
          message,
          title,
          alertType: type,
          resolve: () => {
            setDialogs((current) => current.filter((d) => d.id !== id));
            resolve();
          },
        },
      ]);
    });
  };

  const showConfirm = (message: string, title?: string): Promise<boolean> => {
    return new Promise((resolve) => {
      const id = Math.random().toString(36).substring(2, 9);
      setDialogs((prev) => [
        ...prev,
        {
          id,
          type: 'confirm',
          message,
          title,
          resolve: (result: boolean) => {
            setDialogs((current) => current.filter((d) => d.id !== id));
            resolve(result);
          },
        },
      ]);
    });
  };

  return (
    <DialogContext.Provider value={{ showAlert, showConfirm }}>
      {children}
      <AnimatePresence>
        {dialogs.map((dialog) => (
          <DialogOverlay key={dialog.id} dialog={dialog} />
        ))}
      </AnimatePresence>
    </DialogContext.Provider>
  );
}

function DialogOverlay({ dialog }: { dialog: DialogConfig; key?: string }) {
  const getIcon = () => {
    if (dialog.type === 'confirm') {
      return <ShieldQuestion className="w-10 h-10 text-amber-500 shrink-0" />;
    }
    switch (dialog.alertType) {
      case 'success':
        return <CheckCircle2 className="w-10 h-10 text-emerald-500 shrink-0" />;
      case 'error':
        return <XCircle className="w-10 h-10 text-rose-500 shrink-0" />;
      case 'warning':
        return <AlertTriangle className="w-10 h-10 text-amber-500 shrink-0" />;
      default:
        return <Info className="w-10 h-10 text-blue-500 shrink-0" />;
    }
  };

  const getTitle = () => {
    if (dialog.title) return dialog.title;
    if (dialog.type === 'confirm') return 'অনুমতি নিশ্চিত করুন';
    switch (dialog.alertType) {
      case 'success':
        return 'সফল হয়েছে!';
      case 'error':
        return 'ত্রুটি বা সতর্কতা';
      case 'warning':
        return 'গুরুত্বপূর্ণ সতর্কতা';
      default:
        return 'বিজ্ঞপ্তি';
    }
  };

  const getHeaderColor = () => {
    if (dialog.type === 'confirm') return 'border-amber-500/20 bg-amber-50/50';
    switch (dialog.alertType) {
      case 'success':
        return 'border-emerald-500/20 bg-emerald-50/50';
      case 'error':
        return 'border-rose-500/20 bg-rose-50/50';
      case 'warning':
        return 'border-amber-500/20 bg-amber-50/50';
      default:
        return 'border-blue-500/20 bg-blue-50/50';
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop overlay */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-md"
        onClick={() => dialog.type === 'alert' && dialog.resolve(false)}
      />

      {/* Dialog box wrapper */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0, transition: { type: 'spring', damping: 25, stiffness: 350 } }}
        exit={{ opacity: 0, scale: 0.95, y: 15, transition: { duration: 0.15 } }}
        className="relative bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-20 flex flex-col"
        id={`custom-dialog-${dialog.id}`}
      >
        {/* Banner/Header with status colors */}
        <div className={`px-6 py-4 border-b flex items-center gap-3 ${getHeaderColor()}`}>
          {getIcon()}
          <div>
            <h3 className="font-extrabold text-slate-900 text-base leading-snug">
              {getTitle()}
            </h3>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">
              দারুল খবীর স্মার্ট প্রটেক্টেড ডায়ালগ
            </p>
          </div>
        </div>

        {/* Message Content */}
        <div className="px-6 py-6 text-slate-700 text-sm leading-relaxed whitespace-pre-wrap font-medium">
          {dialog.message}
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3 shrink-0">
          {dialog.type === 'confirm' ? (
            <>
              <button
                type="button"
                id={`dialog-btn-cancel-${dialog.id}`}
                onClick={() => dialog.resolve(false)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-150 active:bg-slate-200 text-slate-600 font-bold text-xs transition duration-150 cursor-pointer"
              >
                বাতিল করুন
              </button>
              <button
                type="button"
                id={`dialog-btn-confirm-${dialog.id}`}
                onClick={() => dialog.resolve(true)}
                className="px-6 py-2.5 rounded-xl bg-rose-650 hover:bg-rose-700 text-white font-bold text-xs shadow-md hover:shadow-lg transition-all duration-150 active:scale-95 cursor-pointer bg-emerald-600 hover:bg-emerald-700"
              >
                নিশ্চিত করুন
              </button>
            </>
          ) : (
            <button
              type="button"
              id={`dialog-btn-ok-${dialog.id}`}
              onClick={() => dialog.resolve(true)}
              className="px-8 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md hover:shadow-lg transition-all duration-150 active:scale-95 cursor-pointer"
            >
              ঠিক আছে
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
