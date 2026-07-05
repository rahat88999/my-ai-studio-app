/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Student, AttendanceRecord, LeaveRecord } from '../types';
import { AlertCircle, Send, ShieldAlert, BadgeInfo, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { getLocalDateString } from '../utils';

interface RedAlertTabProps {
  students: Student[];
  attendance: AttendanceRecord[];
  leaves: LeaveRecord[];
  redAlertMsg: string;
  schoolName: string;
}

export default function RedAlertTab({
  students,
  attendance,
  leaves,
  redAlertMsg,
  schoolName,
}: RedAlertTabProps) {
  // Sort attendance records chronologically is important to correctly find consecutive absences
  const getConsecutiveAbsences = (roll: string) => {
    // If student is currently on approved leave, they shouldn't trigger Red Alert
    const todayStr = getLocalDateString();
    const isOnLeave = leaves.some(
      (l) => l.roll === roll && todayStr >= l.startDate && todayStr <= l.endDate
    );
    if (isOnLeave) return 0;

    // Filter and sort attendance for this student
    const studentHistory = attendance
      .filter((rec) => rec.roll === roll)
      .sort((a, b) => b.date.localeCompare(a.date)); // Newest first

    let absentCount = 0;
    for (let i = 0; i < studentHistory.length; i++) {
      if (studentHistory[i].status === '❌') {
        absentCount++;
      } else if (studentHistory[i].status === '🏠') {
        // Skip leaves or stop consecutive counting? Usually leave stops consecutive absent streak
        break;
      } else {
        // Any presence (✅/⏰) breaks the streak
        break;
      }
    }

    return absentCount;
  };

  const alertStudents = students
    .map((stu) => {
      const consecutiveDays = getConsecutiveAbsences(stu.roll);
      return { ...stu, consecutiveDays };
    })
    .filter((stu) => stu.consecutiveDays >= 2);

  const handleShareRedAlert = (name: string, days: number) => {
    const message = `📢 রেড অ্যালার্ট নোটিশ - ${schoolName}\n━━━━━━━━━━━━━━━━━━━\n\nসম্মানিত অভিভাবক,\nআপনার সন্তান "${name}" অত্র বিদ্যালয়ে টানা ${days} দিন অনুপস্থিত রয়েছে। যা অত্যন্ত উদ্বেগের বিষয়।\n\n${redAlertMsg}\n\nধন্যবাদান্তে,\n${schoolName}`;
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'referrerPolicy=no-referrer');
  };

  return (
    <div className="space-y-4">
      {/* Alert Header Warning Banner */}
      <div className="bg-rose-50 border border-rose-100 rounded-3xl p-5 flex items-start gap-4 shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-rose-200">
          <ShieldAlert className="w-6 h-6 animate-pulse" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-rose-800">রেড অ্যালার্ট মনিটর</h3>
          <p className="text-sm text-rose-700 font-medium leading-relaxed">
            টানা ২ দিন বা তাঁর বেশি দিন অনুপস্থিত শিক্ষার্থীদের এখানে সরাসরি তালিকাবদ্ধ করা হয়। তাদের বাবা-মাকে দ্রুত WhatsApp রিলে বার্তা পাঠান।
          </p>
        </div>
      </div>

      {/* Red Alert List */}
      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {alertStudents.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-white border border-slate-100 rounded-2xl py-12 px-6 text-center shadow-sm flex flex-col items-center justify-center gap-3"
            >
              <CheckCircle className="w-10 h-10 text-emerald-500" />
              <div>
                <h4 className="text-[17px] font-bold text-slate-800">সবাই নিয়মিত!</h4>
                <p className="text-sm text-slate-500 mt-1 font-medium">ক্যাম্পাসে বর্তমানে টানা অনুপস্থিত শিক্ষার্থীর কোনো উদ্বেগজনক তালিকা নেই।</p>
              </div>
            </motion.div>
          ) : (
            alertStudents.map((stu, idx) => (
              <motion.div
                key={stu.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1, transition: { delay: idx * 0.04 } }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-2xl p-4 border border-rose-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-l-4 border-l-rose-500"
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-slate-900 text-lg">{stu.name}</span>
                    <span className="text-xs bg-rose-100 text-rose-800 font-bold px-2 py-0.5 rounded-full border border-rose-200">
                      রোল: {stu.roll}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-rose-600/90 font-bold mt-1.5">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>টানা {stu.consecutiveDays} দিন অনুপস্থিত রয়েছেন!</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleShareRedAlert(stu.name, stu.consecutiveDays)}
                  className="bg-[#25D366] hover:bg-[#20ba59] text-white py-2.5 px-4 rounded-xl font-bold flex items-center justify-center gap-2 text-sm transition focus:outline-none"
                >
                  <Send className="w-4 h-4 shrink-0" />
                  <span>WhatsApp নোটিশ পাঠান</span>
                </button>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      {/* Info Warning Card */}
      <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 flex items-start gap-2.5">
        <BadgeInfo className="w-4.5 h-4.5 text-slate-400 shrink-0 mt-0.5" />
        <p className="text-[13px] text-slate-500 leading-relaxed font-medium">
          <strong>মনে রাখুন:</strong> কোন শিক্ষার্থীর ছুটি (Leave) মঞ্জুর থাকলে তা তাকে এই অনুপস্থিতির তালিকায় ঢুকতে বাধা দেয়। তাই ছুটি হওয়ার আগে ছুটি সেকশনে নিখুঁতভাবে ছুটির তারিখ ডাটা এন্ট্রি দিন।
        </p>
      </div>
    </div>
  );
}
