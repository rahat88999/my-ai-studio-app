/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Student, AttendanceRecord, DiaryRecord, MarkRecord, LeaveRecord, LessonPerformanceRecord, AppSettings } from './types';
import { getLocalDateString } from './utils';

export function getRelativeDate(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return getLocalDateString(d);
}

// Emptied for active production workspace start
export const DEFAULT_STUDENTS: Student[] = [];

export const DEFAULT_SETTINGS: AppSettings = {
  schoolName: 'দারুল খবীর ইসলামীক স্কুল',
  rewardMsg: 'মাসে ১ দিনও যে অনুপস্থিত থাকবে না তাকে পুরস্বৃত করা হবে।',
  redAlertMsg: 'আপনার সন্তান অত্র বিদ্যালয়ে টানা ২ দিন বা তার বেশি অনুপস্থিত। দয়া করে অফিসে এসে বা মোবাইল ফোনে যোগাযোগ করুন।',
  themeColor: '#10b981',
  fontSize: 16,
  isPasswordProtected: true,
  appPassword: '1234',
  schoolLogo: '',
  smsProvider: 'manual',
  smsApiKey: '',
  smsSenderId: '',
  tuitionFees: {
    play: 500,
    nursery: 600,
    class1: 700,
    class2: 800,
    class3: 900,
    class4: 1000,
    class5: 1100,
    qaida: 450,
    ampara: 500,
    quran: 600,
  },
  principalNotices: [],
  payments: {}
};

// Return empty arrays for clean start
export const getInitialAttendance = (): AttendanceRecord[] => [];
export const getInitialDiary = (): DiaryRecord[] => [];
export const getInitialMarks = (): MarkRecord[] => [];
export const getInitialLeaves = (): LeaveRecord[] => [];
export const getInitialLessons = (): LessonPerformanceRecord[] => [];
