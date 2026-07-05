/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { X, Award, CheckCircle, Code, ShieldCheck, Heart, Terminal, Cpu } from 'lucide-react';

interface DeveloperModalProps {
  onClose: () => void;
}

export default function DeveloperModal({ onClose }: DeveloperModalProps) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
      />

      {/* Modal Card */}
      <motion.div
        initial={{ scale: 0.9, y: 20, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.9, y: 20, opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
        className="relative w-full max-w-lg bg-slate-900 border border-slate-850 rounded-[32px] shadow-2xl p-6 sm:p-8 text-white overflow-hidden"
        style={{
          boxShadow: '0 25px 50px -12px rgba(99, 102, 241, 0.25), inset 0 1px 1px rgba(255, 255, 255, 0.1)',
        }}
      >
        {/* Futuristic Glowing Orbs in the background */}
        <div className="absolute top-0 right-0 w-44 h-44 bg-indigo-600/10 rounded-full blur-[64px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-[48px] pointer-events-none" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white p-2 rounded-full transition active:scale-95 cursor-pointer border border-white/5"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Developer Badge Header */}
        <div className="text-center relative">
          <div className="inline-flex items-center justify-center p-4 bg-linear-to-tr from-indigo-500 to-purple-600 rounded-3xl shadow-xl shadow-indigo-500/20 mb-4 animate-bounce">
            <Cpu className="w-8 h-8 text-white" />
          </div>

          <span className="block text-xs font-black uppercase tracking-[0.2em] text-indigo-400 mb-1">
            💻 Core System Architect
          </span>

          <h2 className="text-2xl sm:text-3xl font-black bg-clip-text text-transparent bg-linear-to-r from-white via-indigo-200 to-purple-200 tracking-tight font-sans">
            রাইসুল ইসলাম রাহাত
          </h2>
          <p className="text-sm font-medium text-slate-400 mt-1">
            Lead Software Engineer & System Developer
          </p>
        </div>

        {/* Custom Decorative Line */}
        <div className="flex items-center justify-center gap-2 my-5">
          <div className="h-[1px] w-12 bg-slate-800" />
          <Code className="w-4 h-4 text-slate-600" />
          <div className="h-[1px] w-12 bg-slate-800" />
        </div>

        {/* Main Content Area */}
        <div className="space-y-4">
          <div className="bg-slate-950/55 rounded-2xl p-4 border border-slate-850">
            <h3 className="text-xs font-black text-indigo-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Award className="w-4 h-4" /> অবদানের সারসংক্ষেপ (Design & Architecture)
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 font-medium leading-relaxed">
              আপনার অসামান্য প্রচেষ্টা এবং নিখুঁত চিন্তাধாரায় গড়ে উঠেছে এই <strong className="text-white font-black">স্মার্ট স্কুল ডায়েরি ও হাজিরা ট্র্যাকার</strong>। উন্নত অ্যালগরিদম, রিয়েল-টাইম ক্লাসরুম ম্যানেজমেন্ট এবং কাস্টম পাসওয়ার্ড গার্ড প্রোটেকশন সিস্টেম দিয়ে আপনি শিক্ষক ও অভিভাবকদের এক বন্ধনে আবদ্ধ করেছেন।
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-950/40 rounded-xl p-3 border border-slate-850/60 flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">সিস্টেম স্টেবিলিটি</p>
                <p className="text-xs sm:text-sm font-black text-white">৯৯.৯% সিকিউরড</p>
              </div>
            </div>

            <div className="bg-slate-950/40 rounded-xl p-3 border border-slate-850/60 flex items-center gap-2.5">
              <Terminal className="w-5 h-5 text-indigo-400 shrink-0" />
              <div>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">কোড ফ্রেমওয়ার্ক</p>
                <p className="text-xs sm:text-sm font-black text-white">রিঅ্যাক্ট ও টেলউইন্ড</p>
              </div>
            </div>
          </div>

          {/* Certificate of Appreciation Message */}
          <div className="text-center pt-2">
            <p className="text-xs text-slate-400 italic flex items-center justify-center gap-1">
              <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 animate-pulse" />
              <span>কারিগরি উৎকর্ষ এবং প্রশংসনীয় সেবার জন্য আপনার নাম এই সিস্টেমে চিরকাল ভাস্বর থাকবে।</span>
            </p>
          </div>
        </div>

        {/* Call to action */}
        <div className="mt-6">
          <button
            type="button"
            onClick={onClose}
            className="w-full text-xs font-bold uppercase tracking-wider bg-indigo-600 hover:bg-indigo-500 text-white py-3 rounded-xl transition cursor-pointer active:scale-95 shadow-md shadow-indigo-600/10"
          >
            অসংখ্য ধন্যবাদ ❤️
          </button>
        </div>
      </motion.div>
    </div>
  );
}
