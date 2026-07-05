/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Student, LessonPerformanceRecord, LessonPerformanceStatus } from '../types';
import { BookOpen, Calendar, Send, Award, Star, ThumbsUp, AlertTriangle, VolumeX, Search, Save, Check, Heart, Trophy, BookOpenCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useDialog } from './CustomDialog';

interface LessonTabProps {
  students: Student[];
  lessons: LessonPerformanceRecord[];
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  onSaveLessonPerf: (date: string, roll: string, status: LessonPerformanceStatus) => void;
  onSaveAllLessonPerf?: (date: string, list: { roll: string; status: LessonPerformanceStatus }[]) => Promise<void>;
  schoolName: string;
  isGuardian?: boolean;
}

const WEEKDAYS_BN = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];

export default function LessonTab({
  students,
  lessons,
  selectedDate,
  setSelectedDate,
  onSaveLessonPerf,
  onSaveAllLessonPerf,
  schoolName,
  isGuardian = false,
}: LessonTabProps) {
  const { showAlert } = useDialog();
  const [searchQuery, setSearchQuery] = useState('');
  const [showSavedFeedback, setShowSavedFeedback] = useState(false);

  const getDayNameBengali = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return '';
      return WEEKDAYS_BN[d.getDay()];
    } catch (e) {
      return '';
    }
  };

  const dayNameBengali = getDayNameBengali(selectedDate);

  // Helper to get lesson status for a specific roll on the selectedDate
  const getStudentLessonStatus = (roll: string): LessonPerformanceStatus => {
    const record = lessons.find((l) => l.date === selectedDate && l.roll === roll);
    // Default to 'not_given' if no record exists yet
    return record ? record.status : 'not_given';
  };

  // Status mapping/details for titles and styles
  const STATUS_CONFIG = {
    good: {
      label: 'ভালো পেরেছে',
      icon: <Star className="w-4 h-4 text-emerald-500 fill-emerald-500" />,
      colorClass: 'bg-emerald-50/70 text-emerald-800 border-emerald-200/80 hover:bg-emerald-100',
      activeColorClass: 'bg-emerald-605 text-white border-emerald-600 shadow-sm shadow-emerald-250',
      desc: 'সবক খুব সুন্দর শুনিয়েছে',
    },
    average: {
      label: 'মাঝারি পেরেছে',
      icon: <ThumbsUp className="w-4 h-4 text-indigo-500 fill-indigo-200" />,
      colorClass: 'bg-indigo-50/70 text-indigo-800 border-indigo-250 hover:bg-indigo-100',
      activeColorClass: 'bg-indigo-650 text-white border-indigo-600 shadow-sm shadow-indigo-250',
      desc: 'পড়া কিছুটা শুনিয়েছে',
    },
    failed: {
      label: 'পারে নাই',
      icon: <AlertTriangle className="w-4 h-4 text-amber-500 fill-amber-200" />,
      colorClass: 'bg-amber-50/70 text-amber-800 border-amber-250 hover:bg-amber-100',
      activeColorClass: 'bg-amber-500 text-white border-amber-500 shadow-sm shadow-amber-200',
      desc: 'চেষ্টা করেছে কিন্তু পারেনি',
    },
    not_given: {
      label: 'পড়া দেয় নাই',
      icon: <VolumeX className="w-4 h-4 text-rose-500" />,
      colorClass: 'bg-rose-50/70 text-rose-805 border-rose-200 hover:bg-rose-100',
      activeColorClass: 'bg-rose-600 text-white border-rose-600 shadow-sm shadow-rose-200',
      desc: 'আজ পড়া শোনায়নি',
    },
  };

  // Get current statistics
  const getStats = () => {
    let good = 0;
    let average = 0;
    let failed = 0;
    let not_given = 0;

    students.forEach((stu) => {
      const status = getStudentLessonStatus(stu.roll);
      if (status === 'good') good++;
      else if (status === 'average') average++;
      else if (status === 'failed') failed++;
      else if (status === 'not_given') not_given++;
    });

    return { good, average, failed, not_given };
  };

  const stats = getStats();
  const evaluatedCount = stats.good + stats.average + stats.failed;
  const progressPercent = students.length > 0 ? Math.round((evaluatedCount / students.length) * 100) : 0;

  // Search filtered student list
  const filteredStudents = students.filter((stu) => {
    return (
      stu.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      stu.roll.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  const handleManualSave = async () => {
    if (students.length === 0) {
      await showAlert('প্রথমে শিক্ষার্থী তালিকা আপলোড বা যোগ করুন!', 'warning');
      return;
    }

    if (onSaveAllLessonPerf) {
      // Collect current local list
      const list = students.map((stu) => ({
        roll: stu.roll,
        status: getStudentLessonStatus(stu.roll),
      }));
      await onSaveAllLessonPerf(selectedDate, list);
    } else {
      await showAlert('আজকের পড়া মূল্যায়ন সফলভাবে সংরক্ষণ করা হয়েছে! 💾', 'success');
    }
    
    // Provide a beautiful success flash
    setShowSavedFeedback(true);
    setTimeout(() => setShowSavedFeedback(false), 3000);
  };

  const handleShareWhatsApp = async () => {
    if (students.length === 0) {
      await showAlert('প্রথমে সেটিংসে গিয়ে শিক্ষার্থী যোগ করুন!', 'warning');
      return;
    }

    const reportLines = students.map((stu) => {
      const status = getStudentLessonStatus(stu.roll);
      const config = STATUS_CONFIG[status];
      return `📌 রোল ${stu.roll}. ${stu.name} - ${config.label} ${status === 'good' ? '⭐' : status === 'average' ? '👍' : status === 'failed' ? '⚠️' : '🔇'}`;
    });

    const message = `📚 দৈনিক পড়া রিপোর্ট - ${schoolName} (আমপারা গ্রুপ)\n📅 তারিখ: ${selectedDate} (${dayNameBengali})\n━━━━━━━━━━━━━━━━━━\n📊 সংক্ষেপিত পড়া রিপোর্ট:\n⭐ ভালো পেরেছে: ${stats.good} জন\n👍 মাঝারি পেরেছে: ${stats.average} জন\n⚠️ পেরে ওঠেনি: ${stats.failed} জন\n🔇 পড়া দেয়নি: ${stats.not_given} জন\n━━━━━━━━━━━━━━━━━━\n\nবিস্তারিত পড়া/সবক তালিকা:\n${reportLines.join('\n')}\n━━━━━━━━━━━━━━━━━━\n\nধন্যবাদান্তে,\n${schoolName}`;

    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'referrerPolicy=no-referrer');
  };

  return (
    <div className="space-y-5">
      {/* Date Selector Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 rounded-3xl p-5 shadow-md text-white flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="bg-indigo-500/20 border border-indigo-400/30 p-2.5 rounded-2xl shrink-0">
            <BookOpenCheck className="w-6 h-6 text-indigo-400" />
          </div>
          <div>
            <h3 className="text-base font-extrabold leading-tight tracking-tight text-slate-105">পড়া/সবক রিপোর্ট ট্র্যাকিং পৃষ্ঠা</h3>
            <span className="text-[11px] text-slate-400 block mt-0.5">সবক যাচাইকরণ, সফলতার পরিমাপ ও অবিভাবক অবহিতকরণ পোর্টাল</span>
          </div>
        </div>
        <div className="flex items-center gap-2.5 bg-slate-800/60 border border-slate-700 p-2 rounded-2xl w-full md:w-auto">
          <Calendar className="w-4 h-4 text-indigo-400 shrink-0 ml-1.5" />
          <span className="text-[11px] text-slate-350 font-bold hidden lg:inline">রিপোর্ট তারিখ:</span>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="bg-slate-900 border border-slate-705 rounded-xl px-3.5 py-1.5 text-slate-100 font-black text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 text-center cursor-pointer w-full md:w-40"
          />
        </div>
      </div>

      {/* Progress Track & Quick Stats Overview */}
      <div className="bg-slate-50 border border-slate-200/60 rounded-3xl p-4.5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-black text-slate-700">📋 পড়া মূল্যায়নের অগ্রগতি কার্ড</span>
            <p className="text-[10px] text-slate-400 mt-0.5">মোট {students.length} জনের মধ্যে {evaluatedCount} জনের পড়া মূল্যায়ন রেকর্ড নির্ধারণ করা হয়েছে।</p>
          </div>
          <span className="text-sm font-black text-indigo-600 font-mono bg-indigo-50 px-3 py-1 rounded-full">{progressPercent}%</span>
        </div>
        
        {/* Progress Bar */}
        <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
          <div 
            className="bg-indigo-600 h-full rounded-full transition-all duration-300" 
            style={{ width: `${progressPercent}%` }} 
          />
        </div>

        {/* Dynamic Metric Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
          <div className="bg-white border border-emerald-100 rounded-2xl p-3 flex items-center gap-3 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-lg shadow-inner shrink-0">⭐</div>
            <div>
              <p className="text-[10px] text-emerald-600 font-black tracking-wider block uppercase">ভালো পেরেছে</p>
              <h5 className="text-base font-black text-slate-800 font-mono mt-0.5 leading-none">{stats.good} জন</h5>
            </div>
          </div>

          <div className="bg-white border border-indigo-100 rounded-2xl p-3 flex items-center gap-3 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-lg shadow-inner shrink-0">👍</div>
            <div>
              <p className="text-[10px] text-indigo-600 font-black tracking-wider block uppercase">মাঝারি পেরেছে</p>
              <h5 className="text-base font-black text-slate-800 font-mono mt-0.5 leading-none">{stats.average} জন</h5>
            </div>
          </div>

          <div className="bg-white border border-amber-100 rounded-2xl p-3 flex items-center gap-3 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-lg shadow-inner shrink-0">⚠️</div>
            <div>
              <p className="text-[10px] text-amber-600 font-black tracking-wider block uppercase">পেরে ওঠেনি</p>
              <h5 className="text-base font-black text-slate-800 font-mono mt-0.5 leading-none">{stats.failed} জন</h5>
            </div>
          </div>

          <div className="bg-white border border-rose-100 rounded-2xl p-3 flex items-center gap-3 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-lg shadow-inner shrink-0">🔇</div>
            <div>
              <p className="text-[10px] text-rose-600 font-black tracking-wider block uppercase">পড়া দেয়নি</p>
              <h5 className="text-base font-black text-slate-800 font-mono mt-0.5 leading-none">{stats.not_given} জন</h5>
            </div>
          </div>
        </div>
      </div>

      {/* Main Student Assessment Sheet */}
      <div className="bg-white rounded-3xl p-5 shadow-xs border border-slate-200/70">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3.5 mb-4 select-none">
          <div>
            <h4 className="text-base font-extrabold text-slate-800 flex items-center gap-1.5">
              <span className="w-1.5 h-4 bg-indigo-600 rounded-full inline-block"></span>
              <span>আজকের পড়া মূল্যায়ন তালিকা</span>
            </h4>
            <p className="text-xs text-slate-400 mt-0.5">রোল বা ছাত্রের নাম অনুসারে পড়া যাচাই ও তাৎক্ষণিক এন্ট্রি করুন।</p>
          </div>
          <div className="relative shrink-0 max-w-xs w-full sm:w-60">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-205 focus:border-indigo-400 rounded-xl pl-9 pr-3.5 py-1.5 text-xs font-bold text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-305 transition"
              placeholder="নাম বা রোল দিয়ে খুঁজুন..."
            />
          </div>
        </div>

        {students.length === 0 ? (
          <div className="text-center py-12 text-slate-400 select-none">
            <BookOpen className="w-12 h-12 mx-auto stroke-[1.25] text-slate-300 mb-2.5" />
            <p className="text-sm font-bold">শিক্ষার্থী তালিকায় কেউ নেই!</p>
            <p className="text-xs text-slate-400 mt-1">দয়া করে সেটিংস ট্যাব থেকে ছাত্র-ছাত্রী যোগ করুন।</p>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="text-center py-12 text-slate-400 select-none">
            <Search className="w-10 h-10 mx-auto stroke-[1.25] text-slate-300 mb-2" />
            <p className="text-sm font-medium">ঐ মেলাতে কোনো ছাত্র খুঁজে পাওয়া যায়নি!</p>
            <p className="text-xs text-slate-400 mt-1">আপনার সার্চ কুয়েরি পুনরায় চেক করুন।</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
            {filteredStudents.map((stu) => {
              const currentStatus = getStudentLessonStatus(stu.roll);

              return (
                <div
                  key={stu.id}
                  className="p-3 bg-slate-50 hover:bg-slate-100/70 border border-slate-200/50 rounded-2xl transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:shadow-xs"
                >
                  {/* Student Info */}
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-full bg-white border border-slate-205 shadow-inner flex items-center justify-center font-mono text-xs font-black text-slate-700 shrink-0">
                      {stu.roll}
                    </span>
                    <div className="min-w-0">
                      <span className="font-extrabold text-slate-800 text-sm leading-tight block truncate pr-1">
                        {stu.name}
                      </span>
                      <span className="text-[10px] text-slate-400 font-semibold block mt-0.5 uppercase tracking-wide">
                        {STATUS_CONFIG[currentStatus].desc}
                      </span>
                    </div>
                  </div>

                  {/* Rating Selector options */}
                  {isGuardian ? (
                    <div className="flex items-center shrink-0">
                      <span className={`px-4 py-1.5 rounded-full text-xs font-black border shadow-xs flex items-center gap-1.5 ${
                        currentStatus === 'good' ? 'text-emerald-700 border-emerald-250 bg-emerald-50/70' :
                        currentStatus === 'average' ? 'text-indigo-705 border-indigo-200 bg-indigo-50/70' :
                        currentStatus === 'failed' ? 'text-amber-800 border-amber-300 bg-amber-50/70' :
                        'text-rose-705 border-rose-200 bg-rose-50/70'
                      }`}>
                        <span>{STATUS_CONFIG[currentStatus].icon}</span>
                        <span>{STATUS_CONFIG[currentStatus].label}</span>
                      </span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 sm:flex items-center gap-1 sm:gap-1.5 shrink-0 select-none">
                      {(Object.keys(STATUS_CONFIG) as LessonPerformanceStatus[]).map((statusKey) => {
                        const isSelected = currentStatus === statusKey;
                        const config = STATUS_CONFIG[statusKey];

                        return (
                          <button
                            type="button"
                            key={statusKey}
                            onClick={() => onSaveLessonPerf(selectedDate, stu.roll, statusKey)}
                            title={config.desc}
                            className={`px-2 py-2 rounded-xl text-[11px] font-black border text-center transition flex flex-col sm:flex-row items-center justify-center gap-1 shrink-0 active:scale-95 cursor-pointer min-w-[50px] ${
                              isSelected ? config.activeColorClass : config.colorClass
                            }`}
                          >
                            <span className="text-sm shrink-0 leading-none">{config.icon}</span>
                            <span className="truncate tracking-wide leading-none">{config.label.split(' ')[0]}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Persistent Information Alert on Skipping/Save status */}
      <div className="bg-indigo-50 border border-indigo-150 rounded-2xl p-3.5 flex items-start gap-3.5 text-xs text-indigo-805">
        <BookOpen className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
        <div>
          <h5 className="font-extrabold text-indigo-900 leading-normal block">গুরুত্বপূর্ণ পরামর্শ:</h5>
          <p className="font-medium leading-relaxed block mt-0.5">
            শিক্ষার্থীদের পড়া যাচাই করতে ডান পাশের বাটন সিলেক্ট করুন। ডাটাবেজে পার্মানেন্টভাবে সবক তথ্য সংরক্ষণ করে ড্যাশবোর্ড আপডেট করতে অবধারিতভাবে নিচে থাকা <strong className="text-indigo-900">"💾 আজকের পড়া মূল্যায়ন সেভ করুন"</strong> বাটনে ক্লিক করে নিশ্চিত করবেন।
          </p>
        </div>
      </div>

      {/* Actions and Submission Controls */}
      <AnimatePresence>
        {showSavedFeedback && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="bg-emerald-500 border border-emerald-400 text-white rounded-2xl p-3.5 flex items-center justify-center gap-2.5 shadow-md select-none text-xs font-black text-center"
          >
            <Check className="w-4 h-4 shrink-0 text-white stroke-[3px]" />
            <span>আজকের পড়া মূল্যায়ন সফলভাবে সেভ করা হয়েছে এবং ড্যাশবোর্ড আপডেট করা হয়েছে! 🎉</span>
          </motion.div>
        )}
      </AnimatePresence>

      {!isGuardian && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1.5 select-none">
          {/* Main Save Action Button (The missing key!) */}
          <button
            type="button"
            onClick={handleManualSave}
            className="w-full text-sm bg-gradient-to-r from-slate-900 to-indigo-950 hover:from-slate-850 hover:to-indigo-900 text-white py-3.5 rounded-2xl font-black shadow-lg flex items-center justify-center gap-2 transition cursor-pointer active:scale-98"
            style={{ boxShadow: '0 8px 24px rgba(30, 41, 59, 0.15)' }}
          >
            <Save className="w-4 h-4 shrink-0 text-indigo-300" />
            <span>💾 আজকের পড়া মূল্যায়ন সেভ করুন</span>
          </button>

          {/* Share on WhatsApp button */}
          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="w-full text-sm bg-[#25D366] hover:bg-[#20ba59] text-white py-3.5 rounded-2xl font-black shadow-lg flex items-center justify-center gap-2 transition cursor-pointer active:scale-98"
            style={{ boxShadow: '0 8px 24px rgba(37, 211, 102, 0.18)' }}
          >
            <Send className="w-4 h-4 shrink-0" />
            <span>গ্রুপে WhatsApp পড়া রিপোর্ট পাঠান</span>
          </button>
        </div>
      )}
    </div>
  );
}
