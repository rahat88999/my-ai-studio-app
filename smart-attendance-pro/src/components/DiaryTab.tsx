/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { DiaryRecord } from '../types';
import { BookOpen, Calendar, Save, Send, ShieldAlert } from 'lucide-react';
import { useDialog } from './CustomDialog';

interface DiaryTabProps {
  diary: DiaryRecord[];
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  onSaveDiary: (date: string, content: string, silent?: boolean) => void;
  schoolName: string;
  isGuardian?: boolean;
}

const WEEKDAYS_BN = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];

export default function DiaryTab({
  diary,
  selectedDate,
  setSelectedDate,
  onSaveDiary,
  schoolName,
  isGuardian = false,
}: DiaryTabProps) {
  const { showAlert } = useDialog();
  const [content, setContent] = useState('');

  // Sync content whenever selectedDate or diary records change
  useEffect(() => {
    const existing = diary.find((d) => d.date === selectedDate);
    setContent(existing ? existing.content : '');
  }, [selectedDate, diary]);

  const handleContentChange = (val: string) => {
    setContent(val);
    onSaveDiary(selectedDate, val, true);
  };

  const handleSave = () => {
    onSaveDiary(selectedDate, content, false);
  };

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

  const handleShareWhatsApp = async () => {
    if (!content.trim()) {
      await showAlert('প্রথমে ডায়েরিতে আজকের পড়া লিখুন!', 'warning');
      return;
    }

    const message = `📝 দৈনিক ডায়েরি - ${schoolName}\n📅 তারিখ: ${selectedDate} (${dayNameBengali})\n━━━━━━━━━━━━━━━━━━\n\n📖 আজকের পড়া ও বাড়ির কাজ:\n${content}\n\n━━━━━━━━━━━━━━━━━━\nধন্যবাদান্তে,\n${schoolName}`;

    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'referrerPolicy=no-referrer');
  };

  return (
    <div className="space-y-4">
      {/* Date Selector */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-emerald-500" />
          <span className="text-slate-800 font-bold shrink-0">ডায়েরি দেখার তারিখ:</span>
        </div>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800 font-bold text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
        />
      </div>

      {/* Editor Card */}
      <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 space-y-4">
        <div className="flex items-center gap-2.5 text-[17px] font-bold text-slate-800 border-b pb-3 border-slate-100">
          <BookOpen className="w-5 h-5 text-[var(--primary)]" />
          <span>আজকের ডায়েরি ও ক্লাসের পড়ার নোট</span>
        </div>

        <div>
          {isGuardian && !content.trim() ? (
            <div className="w-full min-h-[180px] bg-amber-50/20 border border-amber-200/40 rounded-2xl p-6 text-slate-500 font-bold flex flex-col items-center justify-center text-center gap-2">
              <span className="text-3xl">📝</span>
              <p className="text-sm">আজকের ক্লাসের নির্ধারিত ডায়েরি / বাড়ির কাজ এখনো সাবমিট করা হয়নি।</p>
            </div>
          ) : (
            <textarea
              value={content}
              onChange={(e) => handleContentChange(e.target.value)}
              readOnly={isGuardian}
              placeholder={isGuardian ? "আজকের ডায়েরি এখনো পোস্ট করা হয়নি।" : "আজকে ক্লাসে কি কি শিখানো হয়েছে এবং পরদিনের বাড়ির কাজ কি কি তা এখানে গুছিয়ে লিখুন..."}
              className={`w-full min-h-[180px] border rounded-2xl p-4 text-slate-700 placeholder-slate-400 focus:outline-none text-base font-medium resize-y ${
                isGuardian 
                  ? 'bg-slate-50 border-slate-100 cursor-default shadow-inner' 
                  : 'bg-slate-50 border-slate-200 focus:ring-2 focus:ring-[var(--primary)]'
              }`}
            />
          )}
        </div>

        {!isGuardian && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={handleSave}
              className="bg-[var(--primary)] hover:opacity-90 active:scale-[0.99] text-white py-3 px-4 rounded-xl font-bold flex items-center justify-center gap-2 transition shadow-md cursor-pointer text-[15px]"
            >
              <Save className="w-4.5 h-4.5" />
              <span>💾 ডায়েরি সেভ করুন</span>
            </button>

            <button
              type="button"
              onClick={handleShareWhatsApp}
              disabled={!content.trim()}
              className="bg-[#075E54] hover:bg-[#064e46] active:scale-[0.99] disabled:opacity-50 text-white py-3 px-4 rounded-xl font-bold flex items-center justify-center gap-2 transition shadow-md cursor-pointer text-[15px]"
            >
              <Send className="w-4.5 h-4.5" />
              <span>WhatsApp গ্রুপে শেয়ার করুন</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
