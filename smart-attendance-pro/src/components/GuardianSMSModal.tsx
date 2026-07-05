/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Student } from '../types';
import { X, Send, Copy, Sparkles, MessageCircle, AlertCircle, VolumeX, CheckCircle2, Star, HelpingHand } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface GuardianSMSModalProps {
  student: Student | null;
  selectedDate: string;
  onClose: () => void;
}

type MessageType = 'absent' | 'late' | 'lesson_weak' | 'lesson_good' | 'general';

export default function GuardianSMSModal({
  student,
  selectedDate,
  onClose,
}: GuardianSMSModalProps) {
  if (!student) return null;

  const [messageType, setMessageType] = useState<MessageType>('absent');
  const [customText, setCustomText] = useState('');
  const [copied, setCopied] = useState(false);

  // Auto-generate template text when type transitions
  useEffect(() => {
    let text = '';
    const dateFormatted = new Date(selectedDate).toLocaleDateString('bn-BD', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    switch (messageType) {
      case 'absent':
        text = `আসসালামু আলাইকুম, 
আজ ${dateFormatted} তারিখে আপনার সন্তান ${student.name} (রোল: ${student.roll}) মাদ্রাসায় অনুপস্থিত ছিল। সন্তানকে মাদ্রাসায় নিয়মিত উপস্থিতি বজায় রাখতে সাহায্য করুন। কোনো বিশেষ সমস্যা থাকলে দয়া করে আমাদের জানাবেন।

ধন্যবাদান্তে,
দারুল খবীর ইসলামীক স্কুল`;
        break;
      case 'late':
        text = `আসসালামু আলাইকুম, 
আজ ${dateFormatted} তারিখে আপনার সন্তান ${student.name} (রোল: ${student.roll}) মাদ্রাসায় বিলম্ব করে (দেরিতে) এসেছে। প্রতিদিন সময়মতো উপস্থিত হওয়া সুন্দর শৃঙ্খলার অংশ। দয়া করে লক্ষ্য রাখুন।

ধন্যবাদান্তে,
দারুল খবীর ইসলামীক স্কুল`;
        break;
      case 'lesson_weak':
        text = `আসসালামু আলাইকুম, 
আজ ${dateFormatted} তারিখে আপনার সন্তান ${student.name} (রোল: ${student.roll})-এর পড়া (সবক) মূল্যায়ন আশানুরূপ হয়নি। তাকে বাসায় নিয়মিত পড়ার বিষয়ে গুরুত্ব দেওয়ার জন্য অনুরোধ করছি। 

ধন্যবাদান্তে,
দারুল খবীর ইসলামীক স্কুল`;
        break;
      case 'lesson_good':
        text = `আসসালামু আলাইকুম, 
অত্যন্ত আনন্দের সাথে জানাচ্ছি যে আজ ${dateFormatted} তারিখে আপনার সন্তান ${student.name} (রোল: ${student.roll}) মাদ্রাসার পড়া অত্যন্ত সুন্দরভাবে শুনিয়েছে (মাশাআল্লাহ!)। তার এই ধারা অব্যাহত রাখতে অভিনন্দন এবং দোয়া রইল।

ধন্যবাদান্তে,
দারুল খবীর ইসলামীক স্কুল`;
        break;
      case 'general':
        text = `আসসালামু আলাইকুম, 
সম্মানিত অভিভাবক, আপনার সন্তান ${student.name} (রোল: ${student.roll})-এর সামগ্রিক প্রগতির খতিয়ান নিয়ে আলোচনার সুবিধার্থে অতি সত্বর বা আগামী অভিভাবক সভায় আপনার উপস্থিতি কামনা করছি।

ধন্যবাদান্তে,
দারুল খবীর ইসলামীক স্কুল`;
        break;
    }
    setCustomText(text);
  }, [messageType, student, selectedDate]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(customText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      // Fallback copy
      const textArea = document.createElement("textarea");
      textArea.value = customText;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSendWhatsApp = () => {
    const encodedMessage = encodeURIComponent(customText);
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodedMessage}`;
    window.open(whatsappUrl, '_blank');
  };

  return (
    <div className="fixed inset-0 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4 z-[99999]">
      {/* Backdrop */}
      <div className="absolute inset-0 cursor-pointer" onClick={onClose} />

      {/* SMS Sheet */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
        className="relative bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-100 z-10 flex flex-col"
      >
        {/* Decorative Header */}
        <div className="relative p-5 bg-gradient-to-r from-indigo-700 to-slate-900 text-white shrink-0">
          <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/10 rounded-xl">
                <MessageCircle className="w-5 h-5 text-indigo-200" />
              </div>
              <div>
                <h3 className="text-base font-black tracking-tight">অভিভাবক বার্তা টেমপ্লেট</h3>
                <p className="text-[10px] text-indigo-200 mt-0.5 font-semibold">
                  {student.name} (রোল: {student.roll})
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="bg-white/10 hover:bg-white/15 text-white/80 hover:text-white p-1.5 rounded-xl transition cursor-pointer active:scale-95"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Categories selector tabs */}
        <div className="p-4 bg-slate-50 border-b border-slate-100 shrink-0">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-amber-500" />
            <span>বার্তার বিষয় নির্বাচন করুন</span>
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { id: 'absent', label: 'অনুপস্থিতি', color: 'border-rose-200 hover:bg-rose-50 text-rose-800' },
              { id: 'late', label: 'দেরিতে আগমন', color: 'border-amber-200 hover:bg-amber-50 text-amber-850' },
              { id: 'lesson_weak', label: 'দুর্বল পড়া', color: 'border-indigo-200 hover:bg-indigo-50 text-indigo-850' },
              { id: 'lesson_good', label: 'ভালো পড়া', color: 'border-emerald-250 hover:bg-emerald-55/10 text-emerald-850' },
              { id: 'general', label: 'জরুরি নোটিশ', color: 'border-slate-200 hover:bg-slate-100 text-slate-800' },
            ].map((t) => {
              const isActive = messageType === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setMessageType(t.id as MessageType)}
                  className={`text-center py-2 px-1.5 text-[11px] font-black rounded-xl border transition cursor-pointer active:scale-95 flex items-center justify-center gap-1 truncate ${
                    isActive
                      ? 'bg-slate-900 border-slate-900 text-white shadow-xs'
                      : `bg-white ${t.color}`
                  }`}
                >
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Draft Card */}
        <div className="p-5 flex-1 space-y-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
              বাংলা বার্তার লাইভ প্রিভিউ ও সম্পাদনা
            </label>
            <textarea
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              rows={6}
              className="w-full text-xs font-semibold leading-relaxed text-slate-705 p-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-slate-800 focus:bg-white transition-all resize-none font-sans"
              placeholder="এখানে আপনার বার্তাটি লিখুন..."
            />
          </div>

          <div className="bg-amber-50/60 border border-amber-200/50 rounded-2xl p-3 flex items-start gap-2.5 text-[11px] text-amber-850">
            <AlertCircle className="w-4 h-4 text-amber-505 shrink-0 mt-0.5" />
            <p className="font-semibold leading-normal">
              নিচের WhatsApp বাটনে ক্লিক করলে মেম্বার বা অভিভাবকের ইনবক্সে সরাসরি এই খসড়া বাংলা কন্টেন্টটি চলে যাবে।
            </p>
          </div>
        </div>

        {/* Actions Button Footbar */}
        <div className="p-4 bg-slate-50 border-t border-slate-150 flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className={`flex-1 flex items-center justify-center gap-2 py-3 px-2 rounded-2xl text-xs font-black transition border cursor-pointer ${
              copied
                ? 'bg-emerald-500 text-white border-emerald-500'
                : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-205'
            }`}
          >
            {copied ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>কপি হয়েছে!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>মেসেজ কপি করুন</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleSendWhatsApp}
            className="flex-1 flex items-center justify-center gap-2 py-3 px-2 rounded-2xl text-xs font-black text-white bg-[#25D366] hover:bg-[#20ba59] transition shadow-md cursor-pointer active:scale-95"
            style={{ boxShadow: '0 4px 12px rgba(37, 211, 102, 0.2)' }}
          >
            <Send className="w-4 h-4" />
            <span>WhatsApp-এ পাঠান</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
