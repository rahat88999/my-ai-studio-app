/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Student,
  AttendanceRecord,
  DiaryRecord,
  MarkRecord,
  LeaveRecord,
  AppSettings,
  LessonPerformanceRecord,
  LessonPerformanceStatus,
} from './types';
import { getLocalDateString, safeLocalStorage, safeSessionStorage, toBengaliDigits as toBnNumber } from './utils';
import {
  DEFAULT_STUDENTS,
  DEFAULT_SETTINGS,
  getInitialAttendance,
  getInitialDiary,
  getInitialMarks,
  getInitialLeaves,
  getInitialLessons,
} from './initialData';

// Component Imports
import AttendanceTab from './components/AttendanceTab';
import ReportTab from './components/ReportTab';
import DiaryTab from './components/DiaryTab';
import LessonTab from './components/LessonTab';
import RedAlertTab from './components/RedAlertTab';
import MarksTab from './components/MarksTab';
import LeaveTab from './components/LeaveTab';
import SettingsTab from './components/SettingsTab';
import MessageCenterTab from './components/MessageCenterTab';
import PrincipalTab from './components/PrincipalTab';
import StudentProfileModal from './components/StudentProfileModal';
import LockScreen, { CLASSES_METADATA } from './components/LockScreen';
import DeveloperModal from './components/DeveloperModal';
import DashboardStats from './components/DashboardStats';
import SuperAdminPanel from './components/SuperAdminPanel';

// Icons Import
import {
  CheckSquare,
  BarChart3,
  AlertOctagon,
  BookOpen,
  Percent,
  Calendar,
  Settings as SettingsIcon,
  Clock,
  ShieldCheck,
  RotateCcw,
  ArrowLeft,
  Menu,
  Bell,
  Trophy,
  LogOut,
  ChevronRight,
  School,
  User,
  Users,
  CheckCircle2,
  Shield
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useDialog } from './components/CustomDialog';

const DASHBOARD_SLIDES = [
  {
    image: 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&q=80&w=1200',
    badge: '🏫 দারুল খবীর স্মার্ট স্কুল',
    title: 'ডিজিটাল হাজিরা ও অটো মেসেজ',
    desc: 'শিক্ষার্থী ক্লাসে প্রবেশ বা অনুপস্থিত থাকলে অভিভাবকের মোবাইলে রিয়েল-টাইম নোটিফিকেশন চলে যাবে।'
  },
  {
    image: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&q=80&w=1200',
    badge: '📊 স্বয়ংক্রিয় প্রোগ্রেস ও মেধা তালিকা',
    title: 'সহজ পরীক্ষার খাতা ও রিপোর্ট কার্ড',
    desc: 'প্রাপ্ত নম্বর এন্ট্রি করুন, সিস্টেম নিজে থেকেই গ্রেড, পজিশন ও মেধা তালিকা প্রস্তুত করে দেবে।'
  },
  {
    image: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&q=80&w=1200',
    badge: '🏆 ইসলামী কুইজ প্রতিযোগীতা ২০২৬',
    title: 'অংশগ্রহণ করুন ও আকর্ষণীয় পুরষ্কার জিতুন',
    desc: 'সকল শ্রেণির শিক্ষার্থীদের জন্য আয়োজিত বার্ষিক কুইজ প্রতিযোগীতা। সেরা ৩ জনের জন্য বিশেষ গিফট ও মেডেল।'
  }
];

const WEEKDAYS_BN = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];

const mergeDatabaseStates = (local: any, server: any): any => {
  if (!local) return server;
  if (!server) return local;

  const lastModLocal = local.lastModified || 0;
  const lastModServer = server.lastModified || 0;

  const settingsLocal = local.settings || {};
  const settingsServer = server.settings || {};
  let mergedSettings = { ...settingsLocal, ...settingsServer };

  if (lastModLocal > lastModServer) {
    mergedSettings = { ...settingsServer, ...settingsLocal };
  } else {
    mergedSettings = { ...settingsLocal, ...settingsServer };
  }

  // Ensure any password override over '1234' is respected
  if (settingsLocal.appPassword && settingsLocal.appPassword !== '1234' && mergedSettings.appPassword === '1234') {
    mergedSettings.appPassword = settingsLocal.appPassword;
    mergedSettings.isPasswordProtected = settingsLocal.isPasswordProtected;
  }
  if (settingsServer.appPassword && settingsServer.appPassword !== '1234' && mergedSettings.appPassword === '1234') {
    mergedSettings.appPassword = settingsServer.appPassword;
    mergedSettings.isPasswordProtected = settingsServer.isPasswordProtected;
  }

  // Double check if client state is freshly loaded/empty/default with lastModified as 0, 
  // while server has real historical data. We MUST NOT let local overwrite server in this case.
  if (lastModServer > 0 && lastModLocal === 0) {
    return {
      students: server.students || [],
      attendance: server.attendance || [],
      diary: server.diary || [],
      marks: server.marks || [],
      leaves: server.leaves || [],
      lessons: server.lessons || [],
      settings: mergedSettings,
      lastModified: lastModServer
    };
  }

  // For students, we use strict Last-Write-Wins (LWW) to ensure deleted students stay deleted and empty states can sync cleanly.
  const mergedStudents = lastModLocal >= lastModServer ? (local.students || []) : (server.students || []);

  const attendanceMap = new Map();
  (local.attendance || []).forEach((r: any) => {
    if (r && r.date && r.id) {
      attendanceMap.set(`${r.date}_${r.id}`, { record: r, timestamp: lastModLocal });
    }
  });
  (server.attendance || []).forEach((r: any) => {
    if (r && r.date && r.id) {
      const key = `${r.date}_${r.id}`;
      const existing = attendanceMap.get(key);
      if (!existing || lastModServer > existing.timestamp) {
        attendanceMap.set(key, { record: r, timestamp: lastModServer });
      }
    }
  });
  const mergedAttendance = Array.from(attendanceMap.values()).map((x: any) => x.record);

  const diaryMap = new Map();
  (local.diary || []).forEach((d: any) => {
    if (d && d.date) {
      const key = `${d.date}_${d.classId || 'class1'}`;
      diaryMap.set(key, { record: d, timestamp: lastModLocal });
    }
  });
  (server.diary || []).forEach((d: any) => {
    if (d && d.date) {
      const key = `${d.date}_${d.classId || 'class1'}`;
      const existing = diaryMap.get(key);
      if (!existing || lastModServer > existing.timestamp) {
        diaryMap.set(key, { record: d, timestamp: lastModServer });
      }
    }
  });
  const mergedDiary = Array.from(diaryMap.values()).map((x: any) => x.record);

  const marksMap = new Map();
  (local.marks || []).forEach((m: any) => {
    if (m) {
      const key = m.id || `${m.classId || 'class1'}_${m.roll}_${m.date}_${m.exam}_${m.subject}`;
      marksMap.set(key, { record: m, timestamp: lastModLocal });
    }
  });
  (server.marks || []).forEach((m: any) => {
    if (m) {
      const key = m.id || `${m.classId || 'class1'}_${m.roll}_${m.date}_${m.exam}_${m.subject}`;
      const existing = marksMap.get(key);
      if (!existing || lastModServer > existing.timestamp) {
        marksMap.set(key, { record: m, timestamp: lastModServer });
      }
    }
  });
  const mergedMarks = Array.from(marksMap.values()).map((x: any) => x.record);

  const leavesMap = new Map();
  (local.leaves || []).forEach((l: any) => {
    if (l) {
      const key = l.id || `${l.classId || 'class1'}_${l.roll}_${l.date}`;
      leavesMap.set(key, { record: l, timestamp: lastModLocal });
    }
  });
  (server.leaves || []).forEach((l: any) => {
    if (l) {
      const key = l.id || `${l.classId || 'class1'}_${l.roll}_${l.date}`;
      const existing = leavesMap.get(key);
      if (!existing || lastModServer > existing.timestamp) {
        leavesMap.set(key, { record: l, timestamp: lastModServer });
      }
    }
  });
  const mergedLeaves = Array.from(leavesMap.values()).map((x: any) => x.record);

  const lessonsMap = new Map();
  (local.lessons || []).forEach((lp: any) => {
    if (lp && lp.date && lp.roll) {
      const key = `${lp.classId || 'class1'}_${lp.date}_${lp.roll}`;
      lessonsMap.set(key, { record: lp, timestamp: lastModLocal });
    }
  });
  (server.lessons || []).forEach((lp: any) => {
    if (lp && lp.date && lp.roll) {
      const key = `${lp.classId || 'class1'}_${lp.date}_${lp.roll}`;
      const existing = lessonsMap.get(key);
      if (!existing || lastModServer > existing.timestamp) {
        lessonsMap.set(key, { record: lp, timestamp: lastModServer });
      }
    }
  });
  const mergedLessons = Array.from(lessonsMap.values()).map((x: any) => x.record);

  return {
    students: mergedStudents,
    attendance: mergedAttendance,
    diary: mergedDiary,
    marks: mergedMarks,
    leaves: mergedLeaves,
    lessons: mergedLessons,
    settings: mergedSettings,
    lastModified: Math.max(lastModLocal, lastModServer)
  };
};


const getBengaliDateString = (dateStr: string) => {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const dayName = WEEKDAYS_BN[d.getDay()];
    const monthsBn = [
      'জানুয়ারী', 'ফেব্রুয়ারী', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
      'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'
    ];
    const dateParts = dateStr.split('-');
    if (dateParts.length === 3) {
      const year = dateParts[0];
      const monthIndex = parseInt(dateParts[1], 10) - 1;
      const day = dateParts[2];
      
      const toBengaliDigits = (numStr: string) => {
        const digitsMap: Record<string, string> = {
          '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪',
          '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯'
        };
        return numStr.split('').map(char => digitsMap[char] || char).join('');
      };
      
      return `${dayName}, ${toBengaliDigits(day)} ${monthsBn[monthIndex]} ${toBengaliDigits(year)}`;
    }
    return `${dayName}, ${dateStr}`;
  } catch (e) {
    return dateStr;
  }
};

export default function App() {
  const { showAlert, showConfirm } = useDialog();

  const [theme, setTheme] = useState<'classic' | 'classic_green' | 'classic_purple' | 'classic_orange' | 'classic_rose' | 'dark' | 'forest' | 'sunset'>(() => {
    return (safeLocalStorage.getItem('smart_attendance_theme') as any) || 'classic';
  });

  const THEMES = {
    classic: {
      bg: 'bg-slate-50 text-slate-800',
      attendanceCard: 'bg-white rounded-2xl shadow-xl border border-slate-200 p-4 sm:p-6 text-slate-800',
      header: 'bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-700 text-white border-b border-indigo-700 shadow-md',
      headerText: 'text-white',
      card: 'bg-white rounded-3xl border border-slate-150 p-5 shadow-[0_4px_20px_rgba(0,0,0,0.05)] text-slate-800',
      text: 'text-slate-800',
      subtext: 'text-slate-500',
      innerCard: 'bg-slate-50 border border-slate-150 rounded-2xl p-4 text-slate-700',
      labelText: 'text-slate-600 font-bold',
    },
    classic_green: {
      bg: 'bg-emerald-50/40 text-slate-800',
      attendanceCard: 'bg-white rounded-2xl shadow-xl border border-emerald-100 p-4 sm:p-6 text-slate-800',
      header: 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white border-b border-emerald-700 shadow-md',
      headerText: 'text-white',
      card: 'bg-white rounded-3xl border border-emerald-100 p-5 shadow-[0_4px_20px_rgba(0,0,0,0.04)] text-slate-800',
      text: 'text-slate-800',
      subtext: 'text-emerald-700/80',
      innerCard: 'bg-emerald-50/40 border border-emerald-100 rounded-2xl p-4 text-slate-700',
      labelText: 'text-emerald-800 font-bold',
    },
    classic_purple: {
      bg: 'bg-purple-50/40 text-slate-800',
      attendanceCard: 'bg-white rounded-2xl shadow-xl border border-purple-100 p-4 sm:p-6 text-slate-800',
      header: 'bg-gradient-to-r from-purple-600 via-indigo-600 to-indigo-700 text-white border-b border-indigo-700 shadow-md',
      headerText: 'text-white',
      card: 'bg-white rounded-3xl border border-purple-100 p-5 shadow-[0_4px_20px_rgba(0,0,0,0.04)] text-slate-800',
      text: 'text-slate-800',
      subtext: 'text-purple-700/80',
      innerCard: 'bg-purple-50/40 border border-purple-100 rounded-2xl p-4 text-slate-700',
      labelText: 'text-purple-800 font-bold',
    },
    classic_orange: {
      bg: 'bg-amber-50/30 text-slate-800',
      attendanceCard: 'bg-white rounded-2xl shadow-xl border border-amber-100 p-4 sm:p-6 text-slate-800',
      header: 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white border-b border-amber-600 shadow-md',
      headerText: 'text-white',
      card: 'bg-white rounded-3xl border border-amber-100 p-5 shadow-[0_4px_20px_rgba(0,0,0,0.04)] text-slate-800',
      text: 'text-slate-800',
      subtext: 'text-amber-800/80',
      innerCard: 'bg-amber-50/40 border border-amber-100 rounded-2xl p-4 text-slate-700',
      labelText: 'text-amber-800 font-bold',
    },
    classic_rose: {
      bg: 'bg-rose-50/30 text-slate-800',
      attendanceCard: 'bg-white rounded-2xl shadow-xl border border-rose-100 p-4 sm:p-6 text-slate-800',
      header: 'bg-gradient-to-r from-rose-500 via-pink-500 to-rose-600 text-white border-b border-rose-600 shadow-md',
      headerText: 'text-white',
      card: 'bg-white rounded-3xl border border-rose-100 p-5 shadow-[0_4px_20px_rgba(0,0,0,0.04)] text-slate-800',
      text: 'text-slate-800',
      subtext: 'text-rose-700/80',
      innerCard: 'bg-rose-50/40 border border-rose-100 rounded-2xl p-4 text-slate-700',
      labelText: 'text-rose-800 font-bold',
    },
    dark: {
      bg: 'bg-slate-950 text-slate-100',
      attendanceCard: 'bg-white/5 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/10 p-4 sm:p-6 text-slate-100',
      header: 'bg-slate-900/60 backdrop-blur-xl border border-white/10 shadow-[0_15px_35px_rgba(0,0,0,0.3)] text-white',
      headerText: 'text-white',
      card: 'bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-3xl p-5 shadow-[0_15px_35px_rgba(0,0,0,0.3)] text-white',
      text: 'text-white',
      subtext: 'text-slate-400',
      innerCard: 'bg-slate-950/60 border border-white/15 rounded-2xl p-4 text-slate-300',
      labelText: 'text-slate-300 font-bold',
    },
    forest: {
      bg: 'bg-teal-950 text-emerald-50',
      attendanceCard: 'bg-white/5 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/10 p-4 sm:p-6 text-emerald-50',
      header: 'bg-emerald-900/60 backdrop-blur-xl border border-emerald-500/20 shadow-[0_15px_35px_rgba(0,0,0,0.3)] text-white',
      headerText: 'text-white',
      card: 'bg-emerald-900/60 backdrop-blur-xl border border-emerald-500/20 rounded-3xl p-5 shadow-[0_15px_35px_rgba(0,0,0,0.3)] text-emerald-50',
      text: 'text-emerald-50',
      subtext: 'text-emerald-300/85',
      innerCard: 'bg-emerald-950/80 border border-emerald-500/20 rounded-2xl p-4 text-emerald-200',
      labelText: 'text-emerald-200 font-bold',
    },
    sunset: {
      bg: 'bg-rose-950 text-pink-50',
      attendanceCard: 'bg-white/5 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/10 p-4 sm:p-6 text-pink-50',
      header: 'bg-purple-950/60 backdrop-blur-xl border border-pink-500/20 shadow-[0_15px_35px_rgba(0,0,0,0.3)] text-white',
      headerText: 'text-white',
      card: 'bg-purple-950/60 backdrop-blur-xl border border-pink-500/20 rounded-3xl p-5 shadow-[0_15px_35px_rgba(0,0,0,0.3)] text-pink-50',
      text: 'text-pink-50',
      subtext: 'text-pink-300/85',
      innerCard: 'bg-purple-950/80 border border-pink-500/20 rounded-2xl p-4 text-pink-200',
      labelText: 'text-pink-200 font-bold',
    }
  };

  const activeTheme = THEMES[theme] || THEMES.classic;
  const isLightTheme = theme === 'classic' || theme === 'classic_green' || theme === 'classic_purple' || theme === 'classic_orange' || theme === 'classic_rose';

  useEffect(() => {
    safeLocalStorage.setItem('smart_attendance_theme', theme);
  }, [theme]);

  // Multi-Tenant and Super Admin States
  const [tenantId, setTenantId] = useState<string>(() => {
    return safeLocalStorage.getItem('smart_attendance_tenant_id') || 'default';
  });

  const [superAdminPass, setSuperAdminPass] = useState<string | null>(null);

  const [isImpersonating, setIsImpersonating] = useState<boolean>(() => {
    return safeSessionStorage.getItem('smart_attendance_impersonating') === 'true';
  });

  const [storedSuperAdminPass, setStoredSuperAdminPass] = useState<string>(() => {
    return safeSessionStorage.getItem('smart_attendance_super_admin_pass') || '';
  });

  // State Initializations with localStorage and tenant support
  const [students, setStudents] = useState<Student[]>(() => {
    const saved = safeLocalStorage.getItem(`smart_attendance_students_${tenantId}`);
    let loaded: Student[] = [];
    if (saved) {
      try {
        loaded = JSON.parse(saved);
      } catch (e) {
        loaded = DEFAULT_STUDENTS;
      }
    } else {
      loaded = DEFAULT_STUDENTS;
    }
    // Ensure every student has a phone number
    return loaded.map((s, index) => {
      if (!s.phone) {
        const pad = String((index % 90) + 10).padStart(2, '0');
        const carrier = index % 3 === 0 ? '7' : index % 3 === 1 ? '8' : '9';
        return { ...s, phone: `01${carrier}123456${pad}` };
      }
      return s;
    });
  });

  const [attendance, setAttendance] = useState<AttendanceRecord[]>(() => {
    const saved = safeLocalStorage.getItem(`smart_attendance_records_${tenantId}`);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return getInitialAttendance();
  });

  const [diary, setDiary] = useState<DiaryRecord[]>(() => {
    const saved = safeLocalStorage.getItem(`smart_attendance_diary_${tenantId}`);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return getInitialDiary();
  });

  const [marks, setMarks] = useState<MarkRecord[]>(() => {
    const saved = safeLocalStorage.getItem(`smart_attendance_marks_${tenantId}`);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return getInitialMarks();
  });

  const [leaves, setLeaves] = useState<LeaveRecord[]>(() => {
    const saved = safeLocalStorage.getItem(`smart_attendance_leaves_${tenantId}`);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return getInitialLeaves();
  });

  const [lessons, setLessons] = useState<LessonPerformanceRecord[]>(() => {
    const saved = safeLocalStorage.getItem(`smart_attendance_lessons_${tenantId}`);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return getInitialLessons();
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = safeLocalStorage.getItem(`smart_attendance_settings_${tenantId}`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const merged = { ...DEFAULT_SETTINGS, ...parsed };
        if (parsed.isPasswordProtected === undefined) {
          merged.isPasswordProtected = true;
          merged.appPassword = '1234';
        }
        return merged;
      } catch (e) {}
    }
    return DEFAULT_SETTINGS;
  });

  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    return safeSessionStorage.getItem('smart_attendance_unlocked') === 'true';
  });

  const [userRole, setUserRole] = useState<'admin' | 'guardian' | null>(() => {
    return (safeSessionStorage.getItem('smart_attendance_role') as 'admin' | 'guardian') || null;
  });

  const [selectedClassId, setSelectedClassId] = useState<string>(() => {
    return safeSessionStorage.getItem('smart_attendance_class') || 'class1';
  });

  // Active dates and tab configurations
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    return getLocalDateString();
  });
  const [activeTab, setActiveTab] = useState<string>('dashboard');

  // Synchronize activeTab with Browser/Mobile History for Back Button support
  useEffect(() => {
    // Initialize the initial state if empty or replace with 'dashboard'
    if (!window.history.state || window.history.state.tab === undefined) {
      window.history.replaceState({ tab: 'dashboard' }, '');
    }

    const handlePopState = (event: PopStateEvent) => {
      const state = event.state;
      if (state && typeof state === 'object' && 'tab' in state) {
        setActiveTab(state.tab);
      } else {
        // Fallback to dashboard if no state
        setActiveTab('dashboard');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  // Sync activeTab changes TO the browser history
  useEffect(() => {
    const currentHistoryState = window.history.state;
    if (!currentHistoryState || currentHistoryState.tab !== activeTab) {
      window.history.pushState({ tab: activeTab }, '');
    }
  }, [activeTab]);
  const [activeProfileStudent, setActiveProfileStudent] = useState<Student | null>(null);
  const [isDevModalOpen, setIsDevModalOpen] = useState<boolean>(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [notificationsOpen, setNotificationsOpen] = useState<boolean>(false);
  const [language, setLanguage] = useState<'BN' | 'EN'>('BN');
  const [isInitialLoadComplete, setIsInitialLoadComplete] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncTime, setLastSyncTime] = useState<string>('');

  // Track the Unix timestamp of when the client last saved an edit
  const [lastModified, setLastModified] = useState<number>(() => {
    const storedTenantId = safeLocalStorage.getItem('smart_attendance_tenant_id') || 'default';
    return Number(safeLocalStorage.getItem(`smart_attendance_last_modified_${storedTenantId}`) || 0);
  });

  // Master synchronization ref to prevent network push loop
  const lastSyncedStateRef = React.useRef<string>('');

  // Load from master central database on startup (scoped to tenantId)
  useEffect(() => {
    const fetchCentralDatabase = async () => {
      let attempts = 3;
      let success = false;
      const storedTenantId = safeLocalStorage.getItem('smart_attendance_tenant_id') || 'default';

      while (attempts > 0 && !success) {
        try {
          const response = await fetch(`/api/sync?tenantId=${storedTenantId}`);
          if (!response.ok) {
            throw new Error(`HTTP status ${response.status}`);
          }
          const resJson = await response.json();
          if (resJson.success) {
            success = true;
            const db = resJson.data || {};

            // SPECIAL PRODUCTION START SIGNAL: If the server database's lastModified is exactly 1,
            // we force clean the client's local cache because the owner wants a completely fresh start.
            if (db.lastModified === 1) {
              console.log("🧼 Special Clean Start Signal detected! Clearing client cache...");
              const nowTime = Date.now();
              setStudents([]);
              setAttendance([]);
              setDiary([]);
              setMarks([]);
              setLeaves([]);
              setLessons([]);
              if (db.settings) setSettings(db.settings);
              setLastModified(nowTime);
              
              safeLocalStorage.setItem(`smart_attendance_students_${storedTenantId}`, JSON.stringify([]));
              safeLocalStorage.setItem(`smart_attendance_records_${storedTenantId}`, JSON.stringify([]));
              safeLocalStorage.setItem(`smart_attendance_diary_${storedTenantId}`, JSON.stringify([]));
              safeLocalStorage.setItem(`smart_attendance_marks_${storedTenantId}`, JSON.stringify([]));
              safeLocalStorage.setItem(`smart_attendance_leaves_${storedTenantId}`, JSON.stringify([]));
              safeLocalStorage.setItem(`smart_attendance_lessons_${storedTenantId}`, JSON.stringify([]));
              if (db.settings) {
                safeLocalStorage.setItem(`smart_attendance_settings_${storedTenantId}`, JSON.stringify(db.settings));
              }
              safeLocalStorage.setItem(`smart_attendance_last_modified_${storedTenantId}`, String(nowTime));

              const initialPayload = {
                students: [],
                attendance: [],
                diary: [],
                marks: [],
                leaves: [],
                lessons: [],
                settings: db.settings || DEFAULT_SETTINGS,
                lastModified: nowTime
              };
              lastSyncedStateRef.current = JSON.stringify(initialPayload);
              
              // Push to server immediately so server lastModified is updated to nowTime and is ready for production
              fetch('/api/sync', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ data: initialPayload, tenantId: storedTenantId })
              }).catch(err => console.error('Failed to update server reset timestamp:', err));

              setIsInitialLoadComplete(true);
              setLastSyncTime(new Date().toLocaleTimeString('bn-BD'));
              break;
            }

            // Pull students from localStorage to compare (scoped to current tenant)
            const localSavedRaw = safeLocalStorage.getItem(`smart_attendance_students_${storedTenantId}`);
            let localStudents: Student[] = [];
            if (localSavedRaw) {
              try {
                localStudents = JSON.parse(localSavedRaw);
              } catch (e) {}
            }

            const getLocalItem = (key: string, fallback: any) => {
              const raw = safeLocalStorage.getItem(`smart_attendance_${key}_${storedTenantId}`);
              if (raw) {
                try {
                  return JSON.parse(raw);
                } catch (e) {}
              }
              return fallback;
            };

            const localAttendanceList = getLocalItem('records', []);
            const localDiaryList = getLocalItem('diary', []);
            const localMarksList = getLocalItem('marks', []);
            const localLeavesList = getLocalItem('leaves', []);
            const localLessonsList = getLocalItem('lessons', []);
            const localSettings = getLocalItem('settings', DEFAULT_SETTINGS);
            const localLastModified = Number(safeLocalStorage.getItem(`smart_attendance_last_modified_${storedTenantId}`) || 0);

            // Merge local and server data to avoid any loss (e.g. server reset due to container recycle)
            const merged = mergeDatabaseStates({
              students: localStudents,
              attendance: localAttendanceList,
              diary: localDiaryList,
              marks: localMarksList,
              leaves: localLeavesList,
              lessons: localLessonsList,
              settings: localSettings,
              lastModified: localLastModified
            }, db);

            console.log(`📥 Loaded and merged centralized database state inside client. Tenant: ${storedTenantId}. Local TS:`, localLastModified, 'Server TS:', db.lastModified || 0, 'Merged TS:', merged.lastModified);

            if (merged.students) setStudents(merged.students);
            if (merged.attendance) setAttendance(merged.attendance);
            if (merged.diary) setDiary(merged.diary);
            if (merged.marks) setMarks(merged.marks);
            if (merged.leaves) setLeaves(merged.leaves);
            if (merged.lessons) setLessons(merged.lessons);
            if (merged.settings) setSettings(merged.settings);
            
            setLastModified(merged.lastModified);
            safeLocalStorage.setItem(`smart_attendance_last_modified_${storedTenantId}`, String(merged.lastModified));

            const normalizedObj = {
              students: merged.students || [],
              attendance: merged.attendance || [],
              diary: merged.diary || [],
              marks: merged.marks || [],
              leaves: merged.leaves || [],
              lessons: merged.lessons || [],
              settings: merged.settings || DEFAULT_SETTINGS,
              lastModified: merged.lastModified || 0
            };
            lastSyncedStateRef.current = JSON.stringify(normalizedObj);

            setLastSyncTime(new Date().toLocaleTimeString('bn-BD'));
          } else {
            throw new Error(resJson.error || 'Server sync failed');
          }
        } catch (err) {
          attempts--;
          console.error(`Error fetching centralized database (attempt ${3 - attempts}/3):`, err);
          if (attempts > 0) {
            await new Promise((resolve) => setTimeout(resolve, 1500));
          }
        }
      }

      // Mark initial load complete to let the app function
      setIsInitialLoadComplete(true);
    };
    fetchCentralDatabase();
  }, []);

  // Multi-Tenant selection handler
  const handleTenantChange = async (newTenantId: string, newSchoolName: string) => {
    setTenantId(newTenantId);
    safeLocalStorage.setItem('smart_attendance_tenant_id', newTenantId);
    
    const getLocalItem = (keySuffix: string, fallback: any) => {
      const raw = safeLocalStorage.getItem(`smart_attendance_${keySuffix}_${newTenantId}`);
      if (raw) {
        try { return JSON.parse(raw); } catch (e) {}
      }
      return fallback;
    };

    const localStudents = getLocalItem('students', DEFAULT_STUDENTS);
    const localAttendance = getLocalItem('records', []);
    const localDiary = getLocalItem('diary', []);
    const localMarks = getLocalItem('marks', []);
    const localLeaves = getLocalItem('leaves', []);
    const localLessons = getLocalItem('lessons', []);
    const localSettings = getLocalItem('settings', { ...DEFAULT_SETTINGS, schoolName: newSchoolName });
    const localLastModified = Number(safeLocalStorage.getItem(`smart_attendance_last_modified_${newTenantId}`) || 0);

    setStudents(localStudents);
    setAttendance(localAttendance);
    setDiary(localDiary);
    setMarks(localMarks);
    setLeaves(localLeaves);
    setLessons(localLessons);
    setSettings(localSettings);
    setLastModified(localLastModified);

    try {
      const response = await fetch(`/api/sync?tenantId=${newTenantId}`);
      if (response.ok) {
        const resJson = await response.json();
        if (resJson.success && resJson.data) {
          const db = resJson.data;
          const merged = mergeDatabaseStates({
            students: localStudents,
            attendance: localAttendance,
            diary: localDiary,
            marks: localMarks,
            leaves: localLeaves,
            lessons: localLessons,
            settings: localSettings,
            lastModified: localLastModified
          }, db);

          setStudents(merged.students || []);
          setAttendance(merged.attendance || []);
          setDiary(merged.diary || []);
          setMarks(merged.marks || []);
          setLeaves(merged.leaves || []);
          setLessons(merged.lessons || []);
          setSettings(merged.settings || localSettings);
          setLastModified(merged.lastModified);
          safeLocalStorage.setItem(`smart_attendance_last_modified_${newTenantId}`, String(merged.lastModified));
        }
      }
    } catch (e) {
      console.error('Failed to sync tenant data on change:', e);
    }
  };

  // Auto-redirect if guardian visits an admin tab
  useEffect(() => {
    if (userRole === 'guardian' && !['dashboard', 'attendance', 'report', 'diary', 'lessons', 'marks'].includes(activeTab)) {
      setActiveTab('dashboard');
    }
  }, [userRole, activeTab]);

  // Clock state
  const [currentTime, setCurrentTime] = useState<string>('');

  // Carousel slide state (for premium dashboard announcements)
  const [carouselIndex, setCarouselIndex] = useState<number>(0);

  // Auto rotate carousel slides every 6 seconds
  useEffect(() => {
    if (activeTab !== 'dashboard') return;
    const timer = setInterval(() => {
      setCarouselIndex((prev) => (prev + 1) % 3);
    }, 6000);
    return () => clearInterval(timer);
  }, [activeTab]);

  // Save changes to localStorage on any state modification (scoped to current tenant)
  useEffect(() => {
    if (!isInitialLoadComplete) return;
    safeLocalStorage.setItem(`smart_attendance_students_${tenantId}`, JSON.stringify(students));
  }, [students, tenantId, isInitialLoadComplete]);

  useEffect(() => {
    if (!isInitialLoadComplete) return;
    safeLocalStorage.setItem(`smart_attendance_records_${tenantId}`, JSON.stringify(attendance));
  }, [attendance, tenantId, isInitialLoadComplete]);

  useEffect(() => {
    if (!isInitialLoadComplete) return;
    safeLocalStorage.setItem(`smart_attendance_diary_${tenantId}`, JSON.stringify(diary));
  }, [diary, tenantId, isInitialLoadComplete]);

  useEffect(() => {
    if (!isInitialLoadComplete) return;
    safeLocalStorage.setItem(`smart_attendance_marks_${tenantId}`, JSON.stringify(marks));
  }, [marks, tenantId, isInitialLoadComplete]);

  useEffect(() => {
    if (!isInitialLoadComplete) return;
    safeLocalStorage.setItem(`smart_attendance_leaves_${tenantId}`, JSON.stringify(leaves));
  }, [leaves, tenantId, isInitialLoadComplete]);

  useEffect(() => {
    if (!isInitialLoadComplete) return;
    safeLocalStorage.setItem(`smart_attendance_lessons_${tenantId}`, JSON.stringify(lessons));
  }, [lessons, tenantId, isInitialLoadComplete]);

  // Record local state modification timestamps with skew healing (ensures any new edit is strictly greater than past/server timestamps)
  const registerLocalChange = () => {
    const now = Date.now();
    setLastModified((prev) => {
      const nextMod = Math.max(prev || 0, now) + 1;
      safeLocalStorage.setItem(`smart_attendance_last_modified_${tenantId}`, String(nextMod));
      return nextMod;
    });
  };

  const syncToServer = (payloadToSend: any, targetTenantId: string = tenantId) => {
    setIsSyncing(true);
    fetch('/api/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ data: payloadToSend, tenantId: targetTenantId }),
    })
    .then(res => res.json())
    .then(resJson => {
      if (resJson.success) {
        lastSyncedStateRef.current = JSON.stringify(payloadToSend);
        setLastSyncTime(new Date().toLocaleTimeString('bn-BD'));
      } else {
        console.error('Failed to sync master state with disk database.');
      }
    })
    .catch(err => {
      console.error('Sync network error:', err);
    })
    .finally(() => {
      setIsSyncing(false);
    });
  };

  // Sync to central backend database automatically with a 1-second debounce to merge actions
  useEffect(() => {
    if (!isInitialLoadComplete) return;

    const payload = {
      students,
      attendance,
      diary,
      marks,
      leaves,
      lessons,
      settings,
      lastModified
    };

    const payloadStr = JSON.stringify(payload);
    // If local state is identical to what we have stored as synced, do not push back
    if (payloadStr === lastSyncedStateRef.current) {
      return;
    }

    const delayDebounceFn = setTimeout(() => {
      syncToServer(payload, tenantId);
    }, 1000);

    return () => clearTimeout(delayDebounceFn);
  }, [students, attendance, diary, marks, leaves, lessons, settings, lastModified, isInitialLoadComplete, tenantId]);

  // Periodically check and auto-retrieve data if updated on another device (runs every 4 seconds for high responsiveness)
  useEffect(() => {
    if (!isInitialLoadComplete) return;

    let active = true;

    const interval = setInterval(() => {
      fetch(`/api/sync?tenantId=${tenantId}`)
        .then((res) => res.json())
        .then((resJson) => {
          if (!active) return;
          if (resJson.success && resJson.data) {
            const db = resJson.data;

            const serverLastModified = db.lastModified || 0;
            const localLastModified = Number(safeLocalStorage.getItem(`smart_attendance_last_modified_${tenantId}`) || 0);

            // Double security guard: only download and overwrite state if the server actually has newer edits
            if (serverLastModified > localLastModified) {
              console.log(`🔄 background polling synced database changes from another device for tenant ${tenantId}`);

              // Merge local state with incoming server database state
              const currentLocalState = {
                students,
                attendance,
                diary,
                marks,
                leaves,
                lessons,
                settings,
                lastModified: localLastModified
              };

              const merged = mergeDatabaseStates(currentLocalState, db);

              if (JSON.stringify(merged.students) !== JSON.stringify(students)) {
                setStudents(merged.students);
              }
              if (JSON.stringify(merged.attendance) !== JSON.stringify(attendance)) {
                setAttendance(merged.attendance);
              }
              if (JSON.stringify(merged.diary) !== JSON.stringify(diary)) {
                setDiary(merged.diary);
              }
              if (JSON.stringify(merged.marks) !== JSON.stringify(marks)) {
                setMarks(merged.marks);
              }
              if (JSON.stringify(merged.leaves) !== JSON.stringify(leaves)) {
                setLeaves(merged.leaves);
              }
              if (JSON.stringify(merged.lessons) !== JSON.stringify(lessons)) {
                setLessons(merged.lessons);
              }
              if (JSON.stringify(merged.settings) !== JSON.stringify(settings)) {
                setSettings(merged.settings);
              }
              
              setLastModified(merged.lastModified);
              safeLocalStorage.setItem(`smart_attendance_last_modified_${tenantId}`, String(merged.lastModified));

              const normalizedObj = {
                students: merged.students || [],
                attendance: merged.attendance || [],
                diary: merged.diary || [],
                marks: merged.marks || [],
                leaves: merged.leaves || [],
                lessons: merged.lessons || [],
                settings: merged.settings || DEFAULT_SETTINGS,
                lastModified: merged.lastModified || 0
              };
              lastSyncedStateRef.current = JSON.stringify(normalizedObj);
              setLastSyncTime(new Date().toLocaleTimeString('bn-BD'));
            } else if (localLastModified > serverLastModified) {
              console.log('🛡️ Polling Guard: Local client data is newer than server. Uploading local state to heal server.');
              // Proactively upload the local payload to heal the server from reset/cold-start
              const payload = {
                students,
                attendance,
                diary,
                marks,
                leaves,
                lessons,
                settings,
                lastModified
              };
              syncToServer(payload, tenantId);
            }
          }
        })
        .catch((err) => console.warn('Background sync poll warning:', err));
    }, 4000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [students, attendance, diary, marks, leaves, lessons, settings, lastModified, isInitialLoadComplete, tenantId]);

  useEffect(() => {
    if (!isInitialLoadComplete) return;
    safeLocalStorage.setItem(`smart_attendance_settings_${tenantId}`, JSON.stringify(settings));

    // Dynamically apply Theme colors & Font sizes to Root styling rules
    document.documentElement.style.setProperty('--primary', settings.themeColor);
    document.documentElement.style.setProperty('--base-font', `${settings.fontSize}px`);
  }, [settings, tenantId, isInitialLoadComplete]);

  // Auto-initialize today's/selected date's attendance as Absent (❌) for all students of the active class if no records exist.
  // This satisfies the requirement that all students default to 'Absent' (❌) for the teacher's zero-based attendance,
  // and enables scanned QR codes to be saved and synced automatically in real-time.
  useEffect(() => {
    if (!isInitialLoadComplete) return;

    const activeStudents = students.filter(s => (s.classId || 'class1') === selectedClassId);
    if (activeStudents.length === 0) return;

    // Filter attendance records of the active class on selectedDate
    const existingRecords = attendance.filter(
      (r) => r.date === selectedDate && (r.classId || 'class1') === selectedClassId
    );

    // If there are no attendance records for this class on this date, auto-initialize them
    if (existingRecords.length === 0) {
      const initializedRecords: AttendanceRecord[] = activeStudents.map((student) => {
        // Check if student is on approved leave
        const onLeave = leaves.some(
          (l) => student.roll === l.roll && selectedDate >= l.startDate && selectedDate <= l.endDate
        );

        return {
          date: selectedDate,
          id: student.id,
          name: student.name,
          roll: student.roll,
          status: onLeave ? '🏠' : '❌',
          classId: selectedClassId,
        };
      });

      setAttendance((prev) => {
        const recordMap = new Map<string, AttendanceRecord>();
        prev.forEach((r) => {
          recordMap.set(`${r.date}_${r.id}`, r);
        });
        initializedRecords.forEach((r) => {
          recordMap.set(`${r.date}_${r.id}`, r);
        });
        return Array.from(recordMap.values());
      });
      registerLocalChange();
    }
  }, [selectedDate, selectedClassId, students, isInitialLoadComplete, leaves]);

  // Real-time Bengali clock updater
  useEffect(() => {
    const updateTime = () => {
      setCurrentTime(new Date().toLocaleTimeString('bn-BD'));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Action methods
  const handleManualSync = async (silent = false) => {
    setIsSyncing(true);
    try {
      const response = await fetch('/api/sync');
      const resJson = await response.json();
      if (resJson.success && resJson.data) {
        const db = resJson.data;
        let hasAnyUpdates = false;

        const normalizedObj = {
          students: db.students || [],
          attendance: db.attendance || [],
          diary: db.diary || [],
          marks: db.marks || [],
          leaves: db.leaves || [],
          lessons: db.lessons || [],
          settings: db.settings || DEFAULT_SETTINGS
        };
        const serverPayloadStr = JSON.stringify(normalizedObj);

        if (db.students && JSON.stringify(db.students) !== JSON.stringify(students)) {
          setStudents(db.students);
          hasAnyUpdates = true;
        }
        if (db.attendance && JSON.stringify(db.attendance) !== JSON.stringify(attendance)) {
          setAttendance(db.attendance);
          hasAnyUpdates = true;
        }
        if (db.diary && JSON.stringify(db.diary) !== JSON.stringify(diary)) {
          setDiary(db.diary);
          hasAnyUpdates = true;
        }
        if (db.marks && JSON.stringify(db.marks) !== JSON.stringify(marks)) {
          setMarks(db.marks);
          hasAnyUpdates = true;
        }
        if (db.leaves && JSON.stringify(db.leaves) !== JSON.stringify(leaves)) {
          setLeaves(db.leaves);
          hasAnyUpdates = true;
        }
        if (db.lessons && JSON.stringify(db.lessons) !== JSON.stringify(lessons)) {
          setLessons(db.lessons);
          hasAnyUpdates = true;
        }
        if (db.settings && JSON.stringify(db.settings) !== JSON.stringify(settings)) {
          setSettings(db.settings);
          hasAnyUpdates = true;
        }

        lastSyncedStateRef.current = serverPayloadStr;
        setLastSyncTime(new Date().toLocaleTimeString('bn-BD'));

        if (!silent) {
          if (hasAnyUpdates) {
            showAlert('সফল সিঙ্ক 🎉', 'মোবাইল বা অন্য ডিভাইস থেকে দেওয়া সর্বশেষ আপডেটগুলো পিসিতে সফলভাবে সিঙ্ক ও আপডেট করা হয়েছে!', 'success');
          } else {
            showAlert('হালনাগাদ ✔️', 'আপনার সমস্ত ডাটা অলরেডি সার্ভারের সাথে সম্পূর্ণ মিল রয়েছে। কোনো নতুন ডাটা নেই!', 'info');
          }
        }
      } else if (!silent) {
        showAlert('তথ্য নেই ⚠️', 'সার্ভারে কোনো ডাটাবেজ ব্যাকআপ বা সিঙ্ক ফাইল পাওয়া যায়নি।', 'info');
      }
    } catch (err) {
      console.error('Manual sync fetch fails:', err);
      if (!silent) {
        showAlert('সংযুক্তি ত্রুটি ❌', 'সার্ভার থেকে ডাটা আনতে ব্যর্থ হয়েছে। আপনার ইন্টারনেট বা হোস্ট কানেকশন চেক করুন।', 'error');
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSaveAttendance = async (recordsToSave: AttendanceRecord[], silent: boolean = false) => {
    setAttendance((prev) => {
      const recordMap = new Map<string, AttendanceRecord>();
      // Populate with existing records
      prev.forEach(r => {
        recordMap.set(`${r.date}_${r.id}`, r);
      });
      // Add or overwrite with new records
      recordsToSave.forEach(r => {
        const classId = r.classId || students.find(s => s.id === r.id)?.classId || selectedClassId;
        recordMap.set(`${r.date}_${r.id}`, { ...r, classId });
      });
      return Array.from(recordMap.values());
    });
    registerLocalChange();
    if (!silent) {
      await showAlert('আজকের দিনের হাজিরা সফলভাবে সংরক্ষণ করা হয়েছে! 💾', 'success');
    }
  };

  const handleSaveDiary = async (date: string, content: string, silent: boolean = false) => {
    setDiary((prev) => {
      const filtered = prev.filter((d) => !(d.date === date && (d.classId || 'class1') === selectedClassId));
      if (content !== '') {
        return [...filtered, { date, content, classId: selectedClassId }];
      }
      return filtered;
    });
    registerLocalChange();
    if (!silent) {
      await showAlert('ডায়েরি বার্তা সফলভাবে সেভ করা হয়েছে!', 'success');
    }
  };

  const handleAddMark = (
    roll: string,
    exam: string,
    subject: string,
    obtained: number,
    total: number
  ) => {
    const newRecord: MarkRecord = {
      id: `M-${Date.now()}`,
      date: getLocalDateString(),
      roll,
      exam,
      subject,
      marks: obtained,
      total,
      classId: selectedClassId,
    };
    setMarks((prev) => [newRecord, ...prev]);
    registerLocalChange();
  };

  const handleDeleteMark = (id: string) => {
    setMarks((prev) => prev.filter((m) => m.id !== id));
    registerLocalChange();
  };

  const handleAddLeave = (
    roll: string,
    startDate: string,
    endDate: string,
    reason: string
  ) => {
    const newLeave: LeaveRecord = {
      id: `L-${Date.now()}`,
      date: getLocalDateString(),
      roll,
      startDate,
      endDate,
      reason,
      classId: selectedClassId,
    };
    setLeaves((prev) => [newLeave, ...prev]);

    // Automatically update student status to Leave '🏠' inside saved attendance records for dates falling inside this duration
    setAttendance((prev) => {
      return prev.map((rec) => {
        if (rec.roll === roll && rec.date >= startDate && rec.date <= endDate) {
          return { ...rec, status: '🏠' as const };
        }
        return rec;
      });
    });
    registerLocalChange();
  };

  const handleDeleteLeave = (id: string) => {
    setLeaves((prev) => prev.filter((l) => l.id !== id));
    registerLocalChange();
  };

  const handleSaveLessonPerf = (date: string, roll: string, status: LessonPerformanceStatus) => {
    setLessons((prev) => {
      const filtered = prev.filter((rec) => !(rec.date === date && rec.roll === roll && (rec.classId || 'class1') === selectedClassId));
      return [...filtered, { date, roll, status, classId: selectedClassId }];
    });
    registerLocalChange();
  };

  const handleSaveAllLessonPerf = async (date: string, list: { roll: string; status: LessonPerformanceStatus }[]) => {
    setLessons((prev) => {
      const filtered = prev.filter((rec) => !(rec.date === date && (rec.classId || 'class1') === selectedClassId));
      const newRecords = list.map((item) => ({
        date,
        roll: item.roll,
        status: item.status,
        classId: selectedClassId,
      }));
      return [...filtered, ...newRecords];
    });
    registerLocalChange();
    await showAlert('আজকের পড়া/সবক মূল্যায়ন সফলভাবে ডাটাবেজে সংরক্ষণ করা হয়েছে! 💾', 'success');
  };

  const handleUpdateSettings = (newSettings: AppSettings) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
    registerLocalChange();
  };

  const handleAddStudent = (name: string, roll: string, phone: string = '', photo: string = '') => {
    const nextNum = students.length > 0 
      ? Math.max(...students.map(s => {
          const match = s.id.match(/STU-(\d+)/);
          return match ? parseInt(match[1], 10) : 100;
        })) + 1
      : 101;

    const newStudent: Student = {
      id: `STU-${nextNum}`,
      name,
      roll,
      classId: selectedClassId,
      phone,
      photo,
    };
    setStudents((prev) => [...prev, newStudent]);
    registerLocalChange();
  };

  const handleEditStudent = (id: string, name: string, roll: string, phone: string = '', photo: string = '') => {
    const originalStudent = students.find((s) => s.id === id);
    if (!originalStudent) return;

    const oldRoll = originalStudent.roll;

    // 1. Update the student list
    setStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, name, roll, phone, photo, classId: s.classId || selectedClassId } : s))
    );

    // 2. Update attendance records (match by student ID, update name & roll)
    setAttendance((prev) =>
      prev.map((rec) =>
        rec.id === id ? { ...rec, name, roll } : rec
      )
    );

    // 3. Update marks (match by roll)
    setMarks((prev) =>
      prev.map((m) => (m.roll === oldRoll ? { ...m, roll } : m))
    );

    // 4. Update leaves (match by roll)
    setLeaves((prev) =>
      prev.map((l) => (l.roll === oldRoll ? { ...l, roll } : l))
    );

    // 5. Update lessons (match by roll)
    setLessons((prev) =>
      prev.map((les) => (les.roll === oldRoll ? { ...les, roll } : les))
    );

    registerLocalChange();
  };

  const handleDeleteStudent = (id: string) => {
    const studentToDelete = students.find((s) => s.id === id);
    if (!studentToDelete) return;

    setStudents((prev) => prev.filter((s) => s.id !== id));
    // Remove references to keep database consistent
    setAttendance((prev) => prev.filter((rec) => rec.roll !== studentToDelete.roll));
    setMarks((prev) => prev.filter((m) => m.roll !== studentToDelete.roll));
    setLeaves((prev) => prev.filter((l) => l.roll !== studentToDelete.roll));
    setLessons((prev) => prev.filter((les) => les.roll !== studentToDelete.roll));

    registerLocalChange();
  };

  // Export database state to a JSON file
  const handleExportBackup = () => {
    const dataStr = JSON.stringify({
      students,
      attendance,
      diary,
      marks,
      leaves,
      lessons,
      settings,
    }, null, 2);

    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `smart_attendance_backup_${selectedDate}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Import / restore database state from imported backup file
  const handleImportBackup = (importedData: any) => {
    if (importedData.students) setStudents(importedData.students);
    if (importedData.attendance) setAttendance(importedData.attendance);
    if (importedData.diary) setDiary(importedData.diary);
    if (importedData.marks) setMarks(importedData.marks);
    if (importedData.leaves) setLeaves(importedData.leaves);
    if (importedData.lessons) setLessons(importedData.lessons);
    if (importedData.settings) setSettings(importedData.settings);
    registerLocalChange();
  };

  // Reset database entirely to initial dummy data state
  const handleResetToDefault = async () => {
    const confirmReset = await showConfirm(
      'আপনি কি বিদ্যালয় ডাটাবেজটি রিকোভার করে ডেমো ডাটাতে রিস্টোর করতে চান? আপনার তৈরি করা হাজিরা মুছে যাবে!'
    );
    if (confirmReset) {
      setStudents(DEFAULT_STUDENTS);
      setAttendance(getInitialAttendance());
      setDiary(getInitialDiary());
      setMarks(getInitialMarks());
      setLeaves(getInitialLeaves());
      setLessons(getInitialLessons());
      setSettings(DEFAULT_SETTINGS);
      registerLocalChange();
      await showAlert('সফলভাবে ডেমো ডাটা ডেটাবেজে ব্যাকআপ করা হয়েছে।', 'success');
    }
  };

  // Active Class Scoped Data Selections
  const activeClassStudents = students.filter(s => (s.classId || 'class1') === selectedClassId);
  const activeClassAttendance = attendance.filter(r => (r.classId || 'class1') === selectedClassId);
  const activeClassDiary = diary.filter(d => (d.classId || 'class1') === selectedClassId);
  const activeClassMarks = marks.filter(m => (m.classId || 'class1') === selectedClassId);
  const activeClassLeaves = leaves.filter(l => (l.classId || 'class1') === selectedClassId);
  const activeClassLessons = lessons.filter(lp => (lp.classId || 'class1') === selectedClassId);

  // Helper selectors for consecutive absences
  const getConsecutiveAbsences = (roll: string) => {
    const todayStr = getLocalDateString();
    const isOnLeave = activeClassLeaves.some(
      (l) => l.roll === roll && todayStr >= l.startDate && todayStr <= l.endDate
    );
    if (isOnLeave) return 0;

    const studentHistory = activeClassAttendance
      .filter((rec) => rec.roll === roll)
      .sort((a, b) => b.date.localeCompare(a.date));

    let absentCount = 0;
    for (let i = 0; i < studentHistory.length; i++) {
      if (studentHistory[i].status === '❌') {
        absentCount++;
      } else if (studentHistory[i].status === '🏠') {
        break;
      } else {
        break;
      }
    }

    return absentCount;
  };

  // Error boundary trigger test
  const triggerSimulatedError = async () => {
    try {
      // Simulate reading a corrupted state
      throw new Error('গুগল শিট সেলস বিন্যাসের মান পড়া ও রেন্ডার করতে ব্যর্থ হয়েছে!');
    } catch (e: any) {
      await showAlert(`আল্টিমেট প্রোটেকশন অ্যালার্ট:\n${e.message}\n\nসুপার-রিস্টোরার নিজে থেকেই এই এরর বাইপাস করবে।`, 'error');
    }
  };

  const alertStudents = activeClassStudents
    .map((stu) => {
      const consecutiveDays = getConsecutiveAbsences(stu.roll);
      return { ...stu, consecutiveDays };
    })
    .filter((stu) => stu.consecutiveDays >= 2);

  const handleShareRedAlert = (name: string, roll: string, days: number) => {
    const message = `📢 রেড অ্যালার্ট নোটিশ - ${settings.schoolName}\n━━━━━━━━━━━━━━━━━━━\n\nসম্মানিত অভিভাবক,\nআপনার সন্তান "${name}" (রোল: ${roll}) অত্র বিদ্যালয় থেকে টানা ${days} দিন অনুপস্থিত রয়েছে। যা অত্যন্ত উদ্বেগজনক।\n\n${settings.redAlertMsg || ''}\n\nধন্যবাদান্তে,\n${settings.schoolName}`;
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'referrerPolicy=no-referrer');
  };

  const todayDiary = activeClassDiary.find((d) => d.date === selectedDate);
  const todayAttendance = activeClassAttendance.filter((rec) => rec.date === selectedDate);
  const presentCount = todayAttendance.filter((r) => r.status === '✅' || r.status === '⏰').length;
  const absentCount = todayAttendance.filter((r) => r.status === '❌').length;

  if (superAdminPass !== null) {
    return (
      <SuperAdminPanel
        adminPass={superAdminPass}
        onClose={() => {
          setSuperAdminPass(null);
          safeSessionStorage.removeItem('smart_attendance_unlocked');
          setIsUnlocked(false);
          setUserRole(null);
        }}
        onImpersonate={async (tId, name) => {
          safeSessionStorage.setItem('smart_attendance_impersonating', 'true');
          safeSessionStorage.setItem('smart_attendance_super_admin_pass', superAdminPass);
          setIsImpersonating(true);
          setStoredSuperAdminPass(superAdminPass);

          setTenantId(tId);
          safeLocalStorage.setItem('smart_attendance_tenant_id', tId);
          await handleTenantChange(tId, name);
          
          safeSessionStorage.setItem('smart_attendance_unlocked', 'true');
          safeSessionStorage.setItem('smart_attendance_role', 'admin');
          safeSessionStorage.setItem('smart_attendance_class', 'class1');
          setIsUnlocked(true);
          setUserRole('admin');
          setSelectedClassId('class1');
          setSuperAdminPass(null);
          
          await showAlert(`আপনি বর্তমানে "${name}" স্কুলের পূর্ণ কন্ট্রোল প্যানেলে প্রবেশ করেছেন।`, 'success');
        }}
        showAlert={showAlert}
        showConfirm={showConfirm}
      />
    );
  }

  if (settings.isPasswordProtected && !isUnlocked) {
    return (
      <LockScreen
        correctPassword={settings.appPassword || ''}
        schoolName={settings.schoolName || 'দারুল খবীর ইসলামীক স্কুল'}
        onUnlock={(role, classId) => {
          safeSessionStorage.setItem('smart_attendance_unlocked', 'true');
          safeSessionStorage.setItem('smart_attendance_role', role);
          safeSessionStorage.setItem('smart_attendance_class', classId);
          setIsUnlocked(true);
          setUserRole(role);
          setSelectedClassId(classId);
        }}
        onTenantChange={handleTenantChange}
        onSuperAdminUnlock={(passKey) => {
          setSuperAdminPass(passKey);
        }}
      />
    );
  }

  if (activeTab !== 'dashboard') {
    const activeTabMeta = [
      { id: 'attendance', label: language === 'BN' ? 'দৈনিক হাজিরা' : 'Daily Attendance', icon: '📋' },
      { id: 'report', label: language === 'BN' ? 'রিপোর্ট কার্ড' : 'Report Card', icon: '📊' },
      { id: 'diary', label: language === 'BN' ? 'শ্রেণি ডায়েরি' : 'Class Diary', icon: '📝' },
      { id: 'lessons', label: language === 'BN' ? 'পড়া রিপোর্ট' : 'Lesson Report', icon: '📖' },
      { id: 'red_alert', label: language === 'BN' ? 'রেড অ্যালার্ট' : 'Red Alert', icon: '⚠️' },
      { id: 'marks', label: language === 'BN' ? 'পরীক্ষার নম্বর' : 'Exam Marks', icon: '🏅' },
      { id: 'leave', label: language === 'BN' ? 'ছুটি মঞ্জুর' : 'Leave Approval', icon: '🏠' },
      { id: 'sms_panel', label: language === 'BN' ? 'যোগাযোগ ও নোটিশ' : 'Communications & Notice', icon: '✉️' },
      { id: 'principal', label: language === 'BN' ? 'প্রিন্সিপাল প্যানেল' : 'Principal Panel', icon: '👑' },
      { id: 'settings', label: language === 'BN' ? 'সেটিংস' : 'Settings', icon: '⚙️' },
    ].find(t => t.id === activeTab);

    return (
      <div className={`min-h-screen flex flex-col ${activeTheme.bg} font-sans overflow-x-hidden relative`} id="full-page-module-container">
        {/* Subtle background layers */}
        {theme === 'dark' && (
          <>
            <div className="absolute inset-0 bg-gradient-to-tr from-indigo-950 via-slate-950 to-slate-900 pointer-events-none -z-10" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-indigo-500/10 via-transparent to-transparent pointer-events-none -z-10" />
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.005)_1.5px,transparent_1.5px),linear-gradient(90deg,rgba(255,255,255,0.005)_1.5px,transparent_1.5px)] bg-[size:24px_24px] opacity-20 -z-10" />
          </>
        )}
        {theme === 'forest' && (
          <>
            <div className="absolute inset-0 bg-gradient-to-tr from-emerald-900 via-teal-950 to-slate-950 pointer-events-none -z-10" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-emerald-500/10 via-transparent to-transparent pointer-events-none -z-10" />
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.005)_1.5px,transparent_1.5px),linear-gradient(90deg,rgba(255,255,255,0.005)_1.5px,transparent_1.5px)] bg-[size:24px_24px] opacity-20 -z-10" />
          </>
        )}
        {theme === 'sunset' && (
          <>
            <div className="absolute inset-0 bg-gradient-to-tr from-purple-950 via-rose-950 to-slate-950 pointer-events-none -z-10" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-pink-500/10 via-transparent to-transparent pointer-events-none -z-10" />
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.005)_1.5px,transparent_1.5px),linear-gradient(90deg,rgba(255,255,255,0.005)_1.5px,transparent_1.5px)] bg-[size:24px_24px] opacity-20 -z-10" />
          </>
        )}
        {isImpersonating && (
          <div className="bg-slate-900 border-b border-indigo-500/30 text-white py-2 px-4 flex flex-col sm:flex-row justify-between items-center gap-2 relative z-50 text-xs shadow-md">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-400 animate-ping" />
              <span className="font-extrabold text-indigo-300">🛡️ সুপার এডমিন ভিউ:</span>
              <span className="font-bold">আপনি বর্তমানে <strong className="text-amber-400">"{settings.schoolName || 'দারুল খবীর ইসলামীক স্কুল'}"</strong> পরিচালনা করছেন।</span>
            </div>
            <button
              type="button"
              onClick={() => {
                safeSessionStorage.removeItem('smart_attendance_impersonating');
                setIsImpersonating(false);
                setSuperAdminPass(storedSuperAdminPass);
                setIsUnlocked(false);
              }}
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-[10px] px-3 py-1.5 rounded-lg cursor-pointer transition active:scale-95 shadow-lg border border-indigo-500"
            >
              🛡️ সুপার এডমিন প্যানেলে ফিরে যান
            </button>
          </div>
        )}
        {/* Compact, elegant full-page top navigation bar */}
        <header className={`${activeTheme.header} px-4 py-2.5 sm:px-6 flex flex-col sm:flex-row justify-between items-center shrink-0 gap-3 shadow-lg relative z-30`}>
          <div className="flex items-center gap-3 w-full sm:w-auto select-none">
            {/* STUNNING "Back to Dashboard" button */}
            <button
              type="button"
              onClick={() => {
                if (window.history.state && window.history.state.tab && window.history.state.tab !== 'dashboard') {
                  window.history.back();
                } else {
                  setActiveTab('dashboard');
                }
              }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-white/10 hover:bg-white/20 border border-white/25 text-white font-black text-xs rounded-full transition cursor-pointer shrink-0 active:scale-95"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{language === 'BN' ? 'ড্যাশবোর্ড' : 'Dashboard'}</span>
            </button>
            <div className="h-5 w-[1px] bg-white/20 hidden sm:block"></div>
            <div className="flex items-center gap-1.5">
              <span className="text-lg shrink-0">{activeTabMeta?.icon}</span>
              <h2 className="text-xs sm:text-sm font-black text-white leading-tight">
                {activeTabMeta?.label}
              </h2>
            </div>
          </div>

          {/* Quick controls on the right of the full-page top bar */}
          <div className="flex flex-wrap gap-2 items-center justify-end w-full sm:w-auto">
            {/* Class selection dropdown */}
            {(() => {
              const curCls = CLASSES_METADATA.find(c => c.id === selectedClassId) || CLASSES_METADATA[2];
              return (
                <div className="inline-flex items-center gap-1 text-[10px] sm:text-xs font-extrabold bg-white/10 border border-white/20 text-white rounded-lg px-2.5 py-1">
                  <span className="text-[11px] sm:text-[12px]">{curCls.icon}</span>
                  <select
                    value={selectedClassId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedClassId(val);
                      safeSessionStorage.setItem('smart_attendance_class', val);
                    }}
                    className="bg-transparent text-[9px] sm:text-[10px] font-black text-white focus:outline-none cursor-pointer outline-none border-none py-0 focus:ring-0"
                  >
                    {CLASSES_METADATA.map((cls) => (
                      <option key={cls.id} value={cls.id} className="bg-slate-900 text-white font-bold">
                        {cls.icon} {cls.banglaName}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })()}

            {/* Sync button */}
            <button
              type="button"
              onClick={() => handleManualSync(false)}
              disabled={isSyncing}
              className={`flex items-center gap-1 px-2.5 py-1 bg-white/10 border border-white/20 text-white rounded-lg text-[10px] sm:text-xs font-black transition-all cursor-pointer active:scale-95 ${
                isSyncing ? 'opacity-50 pointer-events-none' : 'hover:bg-white/20'
              }`}
            >
              <span className={`inline-block ${isSyncing ? 'animate-spin' : ''}`}>🔄</span>
              <span>{language === 'BN' ? 'রিফ্রেশ' : 'Refresh'}</span>
            </button>
          </div>
        </header>

        {/* Spacious, full-bleed main content container */}
        <div className="flex-1 max-w-7xl w-full mx-auto p-2 sm:p-5 flex flex-col gap-4 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="flex-1"
            >
              <div className={`${activeTheme.attendanceCard} min-h-[500px] relative z-10`}>
                {activeTab === 'attendance' && (
                  <AttendanceTab
                    students={activeClassStudents}
                    allStudents={students}
                    attendance={activeClassAttendance}
                    allAttendance={attendance}
                    leaves={activeClassLeaves}
                    selectedDate={selectedDate}
                    setSelectedDate={setSelectedDate}
                    onSaveAttendance={handleSaveAttendance}
                    onOpenStudentProfile={setActiveProfileStudent}
                    isGuardian={userRole === 'guardian'}
                  />
                )}

                {activeTab === 'report' && (
                  <ReportTab
                    students={activeClassStudents}
                    attendance={activeClassAttendance}
                    leaves={activeClassLeaves}
                    selectedDate={selectedDate}
                    setSelectedDate={setSelectedDate}
                    rewardMsg={settings.rewardMsg}
                    schoolName={settings.schoolName}
                    schoolLogo={settings.schoolLogo}
                  />
                )}

                {activeTab === 'diary' && (
                  <DiaryTab
                    diary={activeClassDiary}
                    selectedDate={selectedDate}
                    setSelectedDate={setSelectedDate}
                    onSaveDiary={handleSaveDiary}
                    schoolName={settings.schoolName}
                    isGuardian={userRole === 'guardian'}
                  />
                )}

                {activeTab === 'lessons' && (
                  <LessonTab
                    students={activeClassStudents}
                    lessons={activeClassLessons}
                    selectedDate={selectedDate}
                    setSelectedDate={setSelectedDate}
                    onSaveLessonPerf={handleSaveLessonPerf}
                    onSaveAllLessonPerf={handleSaveAllLessonPerf}
                    schoolName={settings.schoolName}
                    isGuardian={userRole === 'guardian'}
                  />
                )}

                {activeTab === 'red_alert' && (
                  <RedAlertTab
                    students={activeClassStudents}
                    attendance={activeClassAttendance}
                    leaves={activeClassLeaves}
                    redAlertMsg={settings.redAlertMsg}
                    schoolName={settings.schoolName}
                  />
                )}

                {activeTab === 'marks' && (
                  <MarksTab
                    students={activeClassStudents}
                    marks={activeClassMarks}
                    onAddMark={handleAddMark}
                    onDeleteMark={handleDeleteMark}
                    isGuardian={userRole === 'guardian'}
                    schoolName={settings.schoolName}
                  />
                )}

                {activeTab === 'leave' && (
                  <LeaveTab
                    students={activeClassStudents}
                    leaves={activeClassLeaves}
                    onAddLeave={handleAddLeave}
                    onDeleteLeave={handleDeleteLeave}
                  />
                )}

                {activeTab === 'sms_panel' && (
                  <MessageCenterTab
                    students={students}
                    schoolName={settings.schoolName}
                    smsProvider={settings.smsProvider || 'manual'}
                    smsApiKey={settings.smsApiKey || ''}
                    smsSenderId={settings.smsSenderId || ''}
                    selectedClassId={selectedClassId}
                    classes={CLASSES_METADATA}
                  />
                )}

                {activeTab === 'principal' && (
                  <PrincipalTab
                    students={students}
                    attendance={attendance}
                    lessons={lessons}
                    settings={settings}
                    onUpdateSettings={handleUpdateSettings}
                    selectedDate={selectedDate}
                  />
                )}

                {activeTab === 'settings' && (
                  <SettingsTab
                    settings={settings}
                    students={activeClassStudents}
                    onUpdateSettings={handleUpdateSettings}
                    onAddStudent={handleAddStudent}
                    onEditStudent={handleEditStudent}
                    onDeleteStudent={handleDeleteStudent}
                    onImportBackup={handleImportBackup}
                    onExportBackup={handleExportBackup}
                    theme={theme}
                    onThemeChange={setTheme}
                  />
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Slide-in Detailed Interactive Student Profile Dialog */}
        <AnimatePresence>
          {activeProfileStudent && (
            <StudentProfileModal
              student={students.find((s) => s.id === activeProfileStudent.id) || activeProfileStudent}
              attendance={attendance}
              marks={marks}
              leaves={leaves}
              lessons={lessons}
              selectedDate={selectedDate}
              onClose={() => setActiveProfileStudent(null)}
              onEditStudent={handleEditStudent}
              settings={settings}
            />
          )}
          {isDevModalOpen && (
            <DeveloperModal onClose={() => setIsDevModalOpen(false)} />
          )}
        </AnimatePresence>

        {/* Compact, Clean Footer in Full-Page mode */}
        <footer className="bg-slate-950/40 backdrop-blur-md border-t border-white/10 px-6 py-4 flex justify-between items-center text-[10px] font-bold text-slate-400 shrink-0 select-none">
          <span>{settings.schoolName} • আল্টিমেট কন্ট্রোল প্যানেল</span>
          <span className="text-emerald-400 font-extrabold flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse shadow-[0_0_6px_rgba(16,185,129,0.5)]"></span>
            ফুল-স্ক্রিন মোড সক্রিয়
          </span>
        </footer>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex flex-col ${activeTheme.bg} font-sans overflow-x-hidden relative`}>
      {/* Subtle background layers */}
      {theme === 'dark' && (
        <>
          <div className="absolute inset-0 bg-gradient-to-b from-indigo-950 via-slate-950 to-black pointer-events-none -z-10" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-indigo-500/10 via-transparent to-transparent pointer-events-none -z-10" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.005)_1.5px,transparent_1.5px),linear-gradient(90deg,rgba(255,255,255,0.005)_1.5px,transparent_1.5px)] bg-[size:24px_24px] opacity-20 -z-10" />
        </>
      )}
      {theme === 'forest' && (
        <>
          <div className="absolute inset-0 bg-gradient-to-b from-emerald-900 via-teal-950 to-slate-950 pointer-events-none -z-10" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-emerald-500/10 via-transparent to-transparent pointer-events-none -z-10" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.005)_1.5px,transparent_1.5px),linear-gradient(90deg,rgba(255,255,255,0.005)_1.5px,transparent_1.5px)] bg-[size:24px_24px] opacity-20 -z-10" />
        </>
      )}
      {theme === 'sunset' && (
        <>
          <div className="absolute inset-0 bg-gradient-to-b from-purple-950 via-rose-950 to-slate-950 pointer-events-none -z-10" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-pink-500/10 via-transparent to-transparent pointer-events-none -z-10" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.005)_1.5px,transparent_1.5px),linear-gradient(90deg,rgba(255,255,255,0.005)_1.5px,transparent_1.5px)] bg-[size:24px_24px] opacity-20 -z-10" />
        </>
      )}
      {isImpersonating && (
        <div className="bg-slate-900 border-b border-indigo-500/30 text-white py-2 px-4 flex flex-col sm:flex-row justify-between items-center gap-2 relative z-50 text-xs shadow-md">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-indigo-400 animate-ping" />
            <span className="font-extrabold text-indigo-300">🛡️ সুপার এডমিন ভিউ:</span>
            <span className="font-bold">আপনি বর্তমানে <strong className="text-amber-400">"{settings.schoolName || 'দারুল খবীর ইসলামীক স্কুল'}"</strong> পরিচালনা করছেন।</span>
          </div>
          <button
            type="button"
            onClick={() => {
              safeSessionStorage.removeItem('smart_attendance_impersonating');
              setIsImpersonating(false);
              setSuperAdminPass(storedSuperAdminPass);
              setIsUnlocked(false);
            }}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-[10px] px-3 py-1.5 rounded-lg cursor-pointer transition active:scale-95 shadow-lg border border-indigo-500"
          >
            🛡️ সুপার এডমিন প্যানেলে ফিরে যান
          </button>
        </div>
      )}

      {/* Top Header styled to match the clean theme */}
      <header className={`${activeTheme.header} px-6 py-4.5 sm:px-8 sm:py-5 flex flex-col sm:flex-row items-center justify-between gap-4 w-full shrink-0 select-none max-w-7xl mx-auto rounded-3xl mt-4 sm:mt-6 mb-5 relative overflow-hidden`}>
        {/* Subtle, beautiful cover illustration blending into the header with double-layered high-end walking animation */}
        <div className="absolute right-0 top-0 bottom-0 w-[45%] xs:w-[40%] sm:w-[320px] md:w-[380px] lg:w-[440px] h-full opacity-15 sm:opacity-40 pointer-events-none select-none z-0 overflow-hidden animate-walk-slide">
          <img
            src="/muslim_school_children.jpg"
            alt="School children coming to school happily"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover animate-walk-bounce"
            style={{
              WebkitMaskImage: 'linear-gradient(to left, rgba(0,0,0,1) 20%, rgba(0,0,0,0) 100%)',
              maskImage: 'linear-gradient(to left, rgba(0,0,0,1) 20%, rgba(0,0,0,0) 100%)'
            }}
          />
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-4.5 w-full sm:w-auto relative z-10">
          <div className="flex items-center gap-4.5 w-full sm:w-auto">
            {settings.schoolLogo ? (
              <div className="relative group shrink-0">
                <div className="absolute -inset-0.5 bg-gradient-to-r from-amber-400 to-emerald-400 rounded-full blur-xs opacity-60 group-hover:opacity-100 transition duration-300"></div>
                <img
                  src={settings.schoolLogo}
                  alt="School Logo"
                  referrerPolicy="no-referrer"
                  className="relative w-12 h-12 sm:w-16 sm:h-16 object-contain rounded-full border border-white/10 bg-slate-900 p-1 shadow-sm shrink-0"
                />
              </div>
            ) : (
              <div className="relative group shrink-0">
                <div className="absolute -inset-0.5 bg-gradient-to-r from-emerald-500 to-amber-500 rounded-full blur-xs opacity-30"></div>
                {/* Custom High-End School Crest/Shield SVG Logo */}
                <svg viewBox="0 0 100 100" className={`relative w-12 h-12 sm:w-16 sm:h-16 ${isLightTheme ? 'text-emerald-600 bg-emerald-50 border-emerald-100' : 'text-amber-400 bg-white/5 border-white/10'} drop-shadow-sm select-none shrink-0 rounded-full p-0.5 border`}>
                  {/* Shield Outline */}
                  <path d="M50 8 Q82 13 82 45 Q82 77 50 91 Q18 77 18 45 Q18 13 50 8 Z" fill={isLightTheme ? '#ffffff' : '#1e1b4b'} stroke="currentColor" strokeWidth="2" />
                  <path d="M50 12 Q78 17 78 45 Q78 73 50 86 Q22 73 22 45 Q22 17 50 12 Z" fill={isLightTheme ? '#10b981' : '#fbbf24'} fillOpacity="0.1" stroke="currentColor" strokeWidth="1.5" />
                  {/* Book & Star/Glow motif */}
                  <path d="M35 50 Q50 42 65 50 L65 60 Q50 52 35 60 Z" fill={isLightTheme ? '#047857' : '#fbbf24'} />
                  <path d="M50 52 L50 68" stroke={isLightTheme ? '#047857' : '#fbbf24'} strokeWidth="2.5" strokeLinecap="round" />
                  {/* Glowing Star in upper half */}
                  <path d="M50 20 L53 28 L61 28 L55 33 L57 41 L50 36 L43 41 L45 33 L39 28 L47 28 Z" fill={isLightTheme ? '#d97706' : '#fbbf24'} />
                </svg>
              </div>
            )}
            <div className="min-w-0">
              <h1 className={`text-xl sm:text-2xl lg:text-3xl font-black leading-tight tracking-tight ${activeTheme.headerText} flex flex-wrap items-center gap-2`}>
                <span>{settings.schoolName || 'স্মার্ট স্কুল ম্যানেজমেন্ট সিস্টেম'}</span>
                <span className="inline-block bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 text-[9px] sm:text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider shadow-[0_0_15px_rgba(251,191,36,0.4)] border border-amber-300 animate-pulse">
                  DEVELOPED BY RAHAT 👑
                </span>
              </h1>
              <p className={`text-[10px] sm:text-xs ${isLightTheme ? 'text-slate-500' : 'text-slate-300'} font-bold tracking-wide mt-1.5 flex items-center gap-2`}>
                <span className={`w-2 h-2 rounded-full ${isLightTheme ? 'bg-emerald-500' : 'bg-emerald-400'} inline-block animate-pulse shadow-[0_0_8px_rgba(52,211,153,1)]`}></span>
                <span>স্মার্ট স্কুল... ওয়ান স্টপ সলিউশন</span>
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-6 flex flex-col lg:flex-row gap-5 overflow-hidden lg:items-start">
        
        {/* Center Content Area */}
        <div className="flex-1 flex flex-col gap-5 overflow-hidden min-w-0">

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="flex-1"
            >
              <div className={activeTab === 'dashboard' ? "flex flex-col gap-6" : "bg-white rounded-2xl shadow-sm border border-slate-200 p-5 min-h-[460px]"}>
                {activeTab === 'dashboard' && (
                  <div className="flex flex-col gap-6">
                    {/* 1. INTERACTIVE COMPONENT: Circular Quick Operations Grid */}
                    <div className={`${activeTheme.card} select-none animate-fade-in`}>
                      <div className="flex justify-between items-center mb-5">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-9 h-9 rounded-2xl ${isLightTheme ? 'bg-slate-100 border border-slate-200 text-slate-700' : 'bg-white/5 border border-white/10'} flex items-center justify-center text-base shadow-lg`}>
                            🎯
                          </div>
                          <div>
                            <h4 className={`font-extrabold ${activeTheme.text} text-xs sm:text-sm uppercase tracking-wider leading-none`}>
                              {language === 'BN' ? 'কুইজ ও দ্রুত কন্ট্রোল মেনু' : 'Quiz & Quick Control Menu'}
                            </h4>
                            <p className={`text-[10px] ${activeTheme.subtext} font-bold leading-none mt-1.5`}>
                              {language === 'BN' ? 'ক্লিক করে মডিউলে প্রবেশ করুন' : 'Click to enter the module'}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-5 sm:grid-cols-5 md:grid-cols-5 lg:grid-cols-10 gap-x-2 gap-y-5">
                        {[
                          { id: 'attendance', label: language === 'BN' ? 'দৈনিক হাজিরা' : 'Attendance', icon: '📋', color: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25 shadow-[0_0_15px_rgba(16,185,129,0.15)] hover:bg-emerald-500/25' },
                          { id: 'diary', label: language === 'BN' ? 'শ্রেণি ডায়েরি' : 'Class Diary', icon: '📝', color: 'bg-purple-500/15 text-purple-400 border-purple-500/25 shadow-[0_0_15px_rgba(168,85,247,0.15)] hover:bg-purple-500/25' },
                          { id: 'lessons', label: language === 'BN' ? 'পড়া রিপোর্ট' : 'Lesson Report', icon: '📖', color: 'bg-amber-500/15 text-amber-400 border-amber-500/25 shadow-[0_0_15px_rgba(245,158,11,0.15)] hover:bg-amber-500/25' },
                          { id: 'marks', label: language === 'BN' ? 'পরীক্ষার নম্বর' : 'Exam Marks', icon: '🏅', color: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/25 shadow-[0_0_15px_rgba(99,102,241,0.15)] hover:bg-indigo-500/25' },
                          { id: 'leave', label: language === 'BN' ? 'ছুটি মঞ্জুর' : 'Leave Approval', icon: '🏠', color: 'bg-teal-500/15 text-teal-400 border-teal-500/25 shadow-[0_0_15px_rgba(20,184,166,0.15)] hover:bg-teal-500/25' },
                          { id: 'red_alert', label: language === 'BN' ? 'রেড অ্যালার্ট' : 'Red Alert', icon: '⚠️', color: 'bg-rose-500/15 text-rose-400 border-rose-500/25 shadow-[0_0_15px_rgba(244,63,94,0.15)] hover:bg-rose-500/25' },
                          { id: 'sms_panel', label: language === 'BN' ? 'যোগাযোগ' : 'SMS Panel', icon: '✉️', color: 'bg-sky-500/15 text-sky-400 border-sky-500/25 shadow-[0_0_15px_rgba(14,165,233,0.15)] hover:bg-sky-500/25' },
                          { id: 'report', label: language === 'BN' ? 'রিপোর্ট কার্ড' : 'Report Card', icon: '📊', color: 'bg-blue-500/15 text-blue-400 border-blue-500/25 shadow-[0_0_15px_rgba(59,130,246,0.15)] hover:bg-blue-500/25' },
                          { id: 'principal', label: language === 'BN' ? 'প্রিন্সিপাল' : 'Principal', icon: '👑', color: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/25 shadow-[0_0_15px_rgba(234,179,8,0.15)] hover:bg-yellow-500/25' },
                          { id: 'settings', label: language === 'BN' ? 'সেটিংস' : 'Settings', icon: '⚙️', color: 'bg-slate-500/15 text-slate-400 border-slate-500/25 shadow-[0_0_15px_rgba(100,116,139,0.15)] hover:bg-slate-500/25' },
                        ].filter((btn) => {
                          if (userRole === 'guardian') {
                            return ['attendance', 'diary', 'lessons', 'marks', 'report', 'settings'].includes(btn.id);
                          }
                          return true;
                        }).map((btn) => (
                          <button
                            type="button"
                            key={btn.id}
                            onClick={() => setActiveTab(btn.id)}
                            className="flex flex-col items-center gap-1.5 group cursor-pointer"
                          >
                            <div className={`w-11 h-11 rounded-full ${btn.color} border flex items-center justify-center text-lg transition-transform duration-200 group-hover:scale-110 group-active:scale-95 shadow-lg backdrop-blur-md`}>
                              {btn.icon}
                            </div>
                            <span className={`text-[10px] font-black ${isLightTheme ? 'text-slate-700' : 'text-slate-300'} text-center leading-tight group-hover:text-amber-500 group-hover:underline truncate max-w-[65px]`}>
                              {btn.label}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 2. TIME & SYSTEM CONTROL CARD (Positioned right below Quick Control menu) */}
                    <div className={`${activeTheme.card} flex flex-col sm:flex-row items-center justify-between gap-4 select-none animate-fade-in`}>
                      {/* Live Bangladesh Clock Widget */}
                      <div className={`${activeTheme.innerCard} rounded-2xl p-4 flex flex-col items-center justify-center shadow-inner min-w-[210px] w-full sm:w-auto`}>
                        <div className={`text-2xl font-mono font-black ${isLightTheme ? 'text-indigo-600' : 'text-amber-400'} tracking-wider drop-shadow-[0_0_8px_rgba(251,191,36,0.3)]`} id="live-bangladesh-clock">
                          {currentTime || '৬:২৬:৫২ PM'}
                        </div>
                        <div className={`text-[10px] sm:text-xs ${isLightTheme ? 'text-slate-600' : 'text-slate-300'} font-extrabold tracking-wide mt-1.5 text-center leading-none`}>
                          {getBengaliDateString(selectedDate)}
                        </div>
                      </div>

                      {/* Controls Area */}
                      <div className="flex flex-col md:flex-row flex-1 items-stretch md:items-center justify-end gap-3 w-full">
                        <div className="grid grid-cols-2 gap-2 sm:min-w-[220px]">
                          {(() => {
                            const curCls = CLASSES_METADATA.find(c => c.id === selectedClassId) || CLASSES_METADATA[2];
                            return (
                              <div className={`inline-flex items-center justify-center gap-1 ${isLightTheme ? 'bg-slate-100 border border-slate-250 hover:bg-slate-200 text-slate-800 font-extrabold' : 'bg-white/5 border border-white/15 hover:bg-white/10 text-white font-black'} rounded-xl px-2 py-1.5 text-[11px] relative cursor-pointer transition shadow-lg min-h-[36px]`}>
                                <span className="truncate">📚 {language === 'BN' ? curCls.banglaName : curCls.name}</span>
                                <select
                                  value={selectedClassId}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setSelectedClassId(val);
                                    safeSessionStorage.setItem('smart_attendance_class', val);
                                  }}
                                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                >
                                  {CLASSES_METADATA.map((cls) => (
                                    <option key={cls.id} value={cls.id} className="bg-slate-900 text-white font-bold">
                                      {cls.icon} {language === 'BN' ? cls.banglaName : cls.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            );
                          })()}

                          {/* Language Switcher Dropdown */}
                          <div className={`inline-flex items-center justify-center gap-1 ${isLightTheme ? 'bg-slate-100 border border-slate-250 hover:bg-slate-200 text-slate-800 font-extrabold' : 'bg-white/5 border border-white/15 hover:bg-white/10 text-white font-black'} rounded-xl px-2 py-1.5 text-[11px] relative cursor-pointer transition shadow-lg min-h-[36px]`}>
                            <span>🌐 {language === 'BN' ? 'বাংলা' : 'English'}</span>
                            <select
                              value={language}
                              onChange={(e) => {
                                const val = e.target.value as 'BN' | 'EN';
                                  setLanguage(val);
                                  safeSessionStorage.setItem('smart_attendance_lang', val);
                                }}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                              >
                                <option value="BN" className="bg-slate-900 text-white font-bold">বাংলা</option>
                                <option value="EN" className="bg-slate-900 text-white font-bold">English</option>
                              </select>
                            </div>
                          </div>

                        <div className="flex flex-wrap items-center gap-2 self-stretch md:self-auto justify-center md:justify-end">
                          {userRole === 'guardian' ? (
                            <button
                              type="button"
                              onClick={() => {
                                safeSessionStorage.removeItem('smart_attendance_unlocked');
                                safeSessionStorage.removeItem('smart_attendance_role');
                                setIsUnlocked(false);
                                setUserRole(null);
                              }}
                              className="bg-amber-400 hover:bg-amber-300 text-slate-950 px-3 py-1.5 rounded-xl text-[11px] font-black flex items-center gap-1 transition active:scale-[0.98] cursor-pointer shadow-md"
                            >
                              <span>🔑</span>
                              <span>অভিভাবক ভিউ (লগআউট)</span>
                            </button>
                          ) : (
                            <div className={`${isLightTheme ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25'} px-3 py-1.5 rounded-xl text-[11px] font-black flex items-center gap-1 shadow-md border`}>
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                              <span>👑 শিক্ষক প্যানেল</span>
                            </div>
                          )}

                          {settings.isPasswordProtected && (
                            <button
                              type="button"
                              onClick={() => {
                                safeSessionStorage.removeItem('smart_attendance_unlocked');
                                safeSessionStorage.removeItem('smart_attendance_role');
                                setIsUnlocked(false);
                                setUserRole(null);
                              }}
                              className={`${isLightTheme ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200' : 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20'} px-3 py-1.5 rounded-xl text-[11px] font-black flex items-center gap-1 cursor-pointer transition active:scale-[0.98] shadow-md border`}
                            >
                              <span>🔒 লক</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleManualSync(false)}
                            disabled={isSyncing}
                            className={`${isLightTheme ? 'bg-slate-100 border border-slate-200 hover:bg-slate-200 text-slate-800' : 'bg-white/5 border border-white/15 hover:bg-white/10 text-white'} px-3 py-1.5 rounded-xl text-[11px] font-black flex items-center gap-1 cursor-pointer transition active:scale-[0.98] shadow-md`}
                          >
                            <span className={isSyncing ? 'animate-spin' : ''}>🔄</span>
                            <span>রিফ্রেশ</span>
                          </button>

                          {/* Online Status Badge */}
                          <div className={`${isLightTheme ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-emerald-500/10 border border-emerald-500/25 text-emerald-400'} px-3 py-1.5 rounded-xl text-[11px] font-black flex items-center gap-1 select-none shadow-md border`}>
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_6px_rgba(16,185,129,0.5)]"></span>
                            অনলাইন
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 5. PREMIUM AUTO-PLAYING IMAGE BANNER CAROUSEL (Moved further down below 2x2 grid) */}
                    <div className="relative w-full h-[180px] sm:h-[240px] rounded-3xl overflow-hidden shadow-[0_15px_35px_rgba(0,0,0,0.3)] border border-white/10 group select-none bg-slate-900">
                      {/* Slides Renderer */}
                      <AnimatePresence mode="wait">
                        {DASHBOARD_SLIDES.map((slide, idx) => {
                          if (idx !== carouselIndex) return null;
                          return (
                            <motion.div
                              key={idx}
                              initial={{ opacity: 0, scale: 1.02 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.98 }}
                              transition={{ duration: 0.5 }}
                              className="absolute inset-0 w-full h-full"
                            >
                              {/* Background Image */}
                              <img
                                src={slide.image}
                                alt={slide.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover animate-fade-in"
                              />
                              {/* Dark Elegant Gradient Overlay */}
                              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent" />
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>

                      {/* Translucent Floating User Greetings Header */}
                      <div className="absolute top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 flex justify-between items-center z-20">
                        <div className="bg-slate-950/60 backdrop-blur-md border border-white/10 rounded-xl px-2.5 py-1 sm:px-3.5 sm:py-1.5 flex items-center gap-2 shadow-lg">
                          <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-slate-850 border border-amber-400/50 flex items-center justify-center text-xs sm:text-sm shadow-md">
                            {userRole === 'guardian' ? '👨‍👩‍👦' : '👨‍🏫'}
                          </div>
                          <div>
                            <p className="text-[8px] sm:text-[9px] text-slate-300 font-bold leading-none">আসসালামু আলাইকুম 👋</p>
                            <h4 className="text-[10px] sm:text-xs font-black text-white leading-tight mt-0.5 sm:mt-1">
                              {userRole === 'guardian' ? 'সম্মানিত অভিভাবক' : 'সম্মানিত শিক্ষক মহোদয়'}
                            </h4>
                          </div>
                        </div>

                        <div className="bg-slate-950/60 backdrop-blur-md border border-white/10 rounded-xl px-2.5 py-1 sm:px-3 sm:py-1.5 text-right shadow-lg">
                          <p className="text-[8px] sm:text-[9px] text-slate-300 font-bold leading-none">সেশন ২০২৬</p>
                          <p className="text-[9px] sm:text-[11px] font-extrabold text-amber-400 mt-0.5 leading-tight">
                            {CLASSES_METADATA.find(c => c.id === selectedClassId)?.banglaName || '৭ম শ্রেণি'}
                          </p>
                        </div>
                      </div>

                      {/* Carousel Slide Text Content Block at bottom */}
                      <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6 z-10 flex flex-col justify-end h-full pointer-events-none pb-8">
                        <div className="max-w-xl text-left">
                          <span className="inline-block bg-amber-400 text-slate-950 text-[8px] sm:text-[9px] font-black px-2 py-0.5 rounded-md tracking-wider uppercase shadow-md mb-1 sm:mb-1.5">
                            {DASHBOARD_SLIDES[carouselIndex].badge}
                          </span>
                          <h3 className="text-white font-black text-sm sm:text-lg lg:text-xl leading-tight drop-shadow-lg">
                            {DASHBOARD_SLIDES[carouselIndex].title}
                          </h3>
                        </div>
                      </div>

                      {/* Manual Dot Controls & Slide Counter */}
                      <div className="absolute bottom-3 right-3 z-20 flex items-center gap-2">
                        <div className="flex gap-1 items-center">
                          {DASHBOARD_SLIDES.map((_, idx) => {
                            const isActive = idx === carouselIndex;
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setCarouselIndex(idx)}
                                className={`h-1 rounded-full transition-all duration-300 cursor-pointer ${
                                  isActive ? 'w-4 bg-amber-400 shadow-md' : 'w-1 bg-white/40 hover:bg-white/60'
                                }`}
                                title={`স্লাইড ${idx + 1}`}
                              />
                            );
                          })}
                        </div>
                        <span className="text-[8px] text-amber-400 bg-slate-950/60 backdrop-blur-md border border-white/10 font-bold px-1.5 py-0.5 rounded-md select-none">
                          {carouselIndex + 1}/৩
                        </span>
                      </div>
                    </div>

                    {/* 6. PRIMARY CALL-TO-ACTION BUTTON (Adapted from "Refer a Customer" at bottom of Screenshot #1) */}
                    <button
                      type="button"
                      onClick={() => setActiveTab('attendance')}
                      className="w-full bg-amber-400 hover:bg-amber-500 active:scale-[0.98] text-slate-950 py-3.5 sm:py-4 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-[0_10px_25px_rgba(251,191,36,0.2)] transition-all cursor-pointer border border-amber-500 select-none"
                    >
                      <span>📋</span>
                      <span>{language === 'BN' ? 'আজকের ক্লাসের দৈনিক হাজিরা আপডেট করুন' : 'Update Today\'s Attendance Register'}</span>
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Right Sidebar - Alerts & Stats */}
        <aside className="w-full lg:w-72 flex flex-col gap-4 shrink-0 relative z-10">

          {/* Active Attendance Summary Header */}
          <div className={`${activeTheme.card} p-4 shadow-md`}>
            <h4 className={`font-bold ${isLightTheme ? 'text-slate-800' : 'text-slate-300'} text-sm mb-3 flex items-center gap-2`}>
              <span className="w-2 h-4 bg-amber-400 rounded-full"></span>
              আজকের হাজিরা বিবরণ
            </h4>
            <div className="flex gap-2">
              <span className={`flex-1 text-center py-2 ${isLightTheme ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'} rounded-lg text-xs font-bold border`}>
                উপস্থিত: {presentCount}
              </span>
              <span className={`flex-1 text-center py-2 ${isLightTheme ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'} rounded-lg text-xs font-bold border`}>
                অনুপস্থিত: {absentCount}
              </span>
            </div>
          </div>

          {/* Red Alert Mini Section */}
          <div className={`${activeTheme.card} border-2 border-rose-500/30 p-4 relative overflow-hidden`}>
            <div className="absolute top-0 right-0 p-1 bg-rose-500 text-white text-[8px] font-bold uppercase tracking-tighter rounded-bl-lg">
              Red Alert
            </div>
            <h4 className="text-rose-500 font-extrabold text-sm mb-3 flex items-center gap-2">
              <span className="animate-pulse">⚠️</span> টানা ২ দিন অনুপস্থিত
            </h4>
            <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
              {alertStudents.length === 0 ? (
                <div className={`text-center py-4 ${isLightTheme ? 'bg-slate-50 border-slate-150' : 'bg-slate-950/40 border-white/5'} rounded-lg border`}>
                  <p className="text-[11px] text-slate-400 font-bold">সবাই নিয়মানুবর্তী!</p>
                </div>
              ) : (
                alertStudents.map((stu) => (
                  <div
                    key={stu.id}
                    className={`flex justify-between items-center p-2.5 ${isLightTheme ? 'bg-rose-50 border-rose-150 text-slate-800 hover:bg-rose-100/50' : 'bg-rose-950/20 border-rose-500/20 text-slate-200 hover:bg-rose-950/30'} rounded-lg border transition`}
                  >
                    <div>
                      <p className={`text-xs font-bold ${isLightTheme ? 'text-slate-850' : 'text-slate-200'}`}>{stu.name}</p>
                      <p className="text-[10px] text-rose-600 uppercase font-bold">
                        রোল: {stu.roll} • {stu.consecutiveDays} দিন
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleShareRedAlert(stu.name, stu.roll, stu.consecutiveDays)}
                      className="bg-emerald-500 hover:bg-emerald-600 text-white p-1 rounded shadow-sm text-xs cursor-pointer transition active:scale-95"
                      title="WhatsApp এ বার্তা প্রেষণ করুন"
                    >
                      💬
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Principal Notice in Sidebar */}
          {settings.principalNotices && settings.principalNotices.length > 0 && (
            <div className={`${activeTheme.card} border border-amber-500/20 p-4 flex flex-col gap-2`}>
              <h4 className="font-extrabold text-amber-500 text-xs flex items-center gap-1">
                <span>👑</span> প্রধান শিক্ষকের বিশেষ নোটিশ
              </h4>
              <div className={`${activeTheme.innerCard} rounded-xl p-3 border border-amber-500/20 shadow-inner`}>
                <p className={`font-extrabold ${isLightTheme ? 'text-slate-850' : 'text-white'} text-xs mb-1 line-clamp-1`}>{settings.principalNotices[0].title}</p>
                <p className={`text-[9px] ${isLightTheme ? 'text-slate-500' : 'text-slate-400'} font-bold mb-2`}>প্রকাশিত: {getBengaliDateString(settings.principalNotices[0].date)}</p>
                <p className={`${isLightTheme ? 'text-slate-600' : 'text-slate-300'} text-[11px] leading-relaxed line-clamp-4 whitespace-pre-line font-medium`}>
                  {settings.principalNotices[0].content}
                </p>
              </div>
            </div>
          )}

          {/* Diary Summary Info */}
          <div className={`${activeTheme.card} p-4 flex-1 relative min-h-[180px] flex flex-col justify-between`}>
            <div>
              <h4 className={`${isLightTheme ? 'text-emerald-700' : 'text-emerald-400'} font-bold text-sm mb-3`}>আজকের ক্লাসের ডায়েরি</h4>
              <div className={`${activeTheme.innerCard} rounded-xl p-3 text-xs leading-relaxed italic min-h-[60px]`}>
                {todayDiary ? `"${todayDiary.content}"` : '"আজকের ডায়েরিতে কোনো পড়া লেখা হয়নি।"'}
              </div>
            </div>
            
            <div className="mt-4">
              <h4 className={`${isLightTheme ? 'text-slate-500' : 'text-slate-400'} font-bold text-[10px] uppercase tracking-widest mb-1.5`}>পুরস্কার বার্তা</h4>
              <p className={`text-[11px] ${isLightTheme ? 'bg-emerald-50 text-emerald-800 border-emerald-150' : 'bg-emerald-500/10 text-emerald-200 border-emerald-500/20'} p-2.5 rounded-lg border leading-relaxed font-semibold`}>
                {settings.rewardMsg || 'মাসে ১ দিনও যে অনুপস্থিত থাকবে না তাকে পুরস্কৃত করা হবে।'}
              </p>
            </div>

            {/* Error Monitoring Placeholder (Ultimate Protection) */}
            <div className={`mt-4 pt-3 border-t ${isLightTheme ? 'border-slate-150' : 'border-white/5'} flex items-center gap-2 text-[10px] font-mono ${isLightTheme ? 'text-slate-500' : 'text-slate-400'} select-none`}>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>Sheet Link Guard Active: Stable</span>
            </div>
          </div>
        </aside>

      </div>

      {/* Slide-in Detailed Interactive Student Profile Dialog */}
      <AnimatePresence>
        {activeProfileStudent && (
          <StudentProfileModal
            student={students.find((s) => s.id === activeProfileStudent.id) || activeProfileStudent}
            attendance={attendance}
            marks={marks}
            leaves={leaves}
            lessons={lessons}
            selectedDate={selectedDate}
            onClose={() => setActiveProfileStudent(null)}
            onEditStudent={handleEditStudent}
            settings={settings}
          />
        )}
        {isDevModalOpen && (
          <DeveloperModal onClose={() => setIsDevModalOpen(false)} />
        )}
      </AnimatePresence>

      {/* Bottom Footer */}
      <footer className="bg-slate-950/80 backdrop-blur-md border-t border-white/10 px-6 py-4 flex flex-col sm:flex-row justify-between items-center text-[11px] font-semibold text-slate-400 shrink-0 gap-2 relative z-10">
        <div className="flex flex-wrap items-center gap-3">
          <span>سফটওয়্যার ভার্সন: ৩.৫.২ (বিল্ড ২০২৪)</span>
          <span className="hidden sm:inline text-slate-700">|</span>
          <button
            type="button"
            onClick={() => setIsDevModalOpen(true)}
            className="text-amber-400 hover:text-amber-300 transition cursor-pointer font-bold underline flex items-center gap-1 active:scale-95 bg-white/5 border border-white/10 rounded-lg px-2.5 py-1"
          >
            💻 DEVELOPED BY RAHAT 👑
          </button>
          <span className="hidden sm:inline text-slate-700">|</span>
          <button
            type="button"
            onClick={triggerSimulatedError}
            className="text-rose-400 hover:text-rose-300 transition cursor-pointer font-bold underline"
          >
            সিমুলেটেড টেস্ট
          </button>
          <span className="hidden sm:inline text-slate-700">|</span>
          <button
            type="button"
            onClick={handleResetToDefault}
            className="text-amber-500 hover:text-amber-400 transition cursor-pointer font-bold underline flex items-center gap-0.5"
          >
            <RotateCcw className="w-3 h-3" />
            রিস্টোর ডেমো
          </button>
        </div>
        <div className="flex flex-col sm:flex-row gap-4 items-center">
          <span className="text-[11px] font-bold text-slate-400 bg-white/5 px-3 py-1 rounded-full border border-white/10">
            © 2026 • Designed & Built by Rasiul Islam Rahat
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-ping"></span>
            <span className="w-2 h-2 bg-emerald-400 rounded-full absolute"></span>
            সার্ভার কানেক্টেড
          </span>
          <span className="text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 select-none text-[10px]">
            ক্যাশ মেমোরি ক্লিয়ার্ড
          </span>
        </div>
      </footer>
    </div>
  );
}
