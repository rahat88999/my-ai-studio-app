/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Student {
  id: string;
  name: string;
  roll: string;
  classId?: string;
  phone?: string;
  photo?: string;
}

export type AttendanceStatus = '✅' | '❌' | '⏰' | '🏠';

export interface AttendanceRecord {
  date: string; // YYYY-MM-DD
  id: string;   // Student ID
  name: string;
  roll: string;
  status: AttendanceStatus;
  classId?: string;
}

export interface DiaryRecord {
  date: string; // YYYY-MM-DD
  content: string;
  classId?: string;
}

export interface MarkRecord {
  id: string; // Unique entry ID
  date: string;
  roll: string;
  exam: string;
  subject: string;
  marks: number;
  total: number;
  classId?: string;
}

export interface LeaveRecord {
  id: string; // Unique entry ID
  date: string;
  roll: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  reason: string;
  classId?: string;
}

export type LessonPerformanceStatus = 'good' | 'average' | 'failed' | 'not_given';

export interface LessonPerformanceRecord {
  date: string; // YYYY-MM-DD
  roll: string; // Student roll
  status: LessonPerformanceStatus;
  classId?: string;
}

export interface AppSettings {
  schoolName: string;
  rewardMsg: string;
  redAlertMsg: string;
  themeColor: string;
  fontSize: number;
  isPasswordProtected?: boolean;
  appPassword?: string;
  schoolLogo?: string;
  smsProvider?: 'greenweb' | 'bdsms' | 'manual';
  smsApiKey?: string;
  smsSenderId?: string;
  payments?: Record<string, { status: 'paid' | 'unpaid'; paidAmount?: number; lastPaidDate?: string }>;
  paymentsMonthly?: Record<string, Record<string, { status: 'paid' | 'unpaid'; paidAmount?: number; lastPaidDate?: string }>>;
  principalNotices?: Array<{ id: string; date: string; title: string; content: string; author: string }>;
  tuitionFees?: Record<string, number>;
  studentCustomFees?: Record<string, number>;
  principalPassword?: string;
  admissionFees?: Record<string, number>; // classId -> standard admission fee
  admissionPayments?: Record<string, { status: 'paid' | 'unpaid' | 'partial'; paidAmount: number; date?: string; notes?: string }>; // studentId -> payment details
}
