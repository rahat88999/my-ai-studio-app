import React, { useState, useMemo } from 'react';
import { Student, AttendanceRecord, LessonPerformanceRecord, AppSettings } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  AlertTriangle, 
  Megaphone, 
  Send, 
  CheckCircle, 
  Clock, 
  X, 
  Search, 
  Plus, 
  Trash2, 
  Phone,
  MessageSquare,
  TrendingUp,
  Building,
  GraduationCap,
  Calendar,
  Settings,
  UserCheck,
  Check,
  Info,
  ChevronRight,
  ShieldCheck,
  DollarSign,
  Lock,
  Unlock,
  ShieldAlert,
  Key,
  ArrowLeft,
  ChevronLeft
} from 'lucide-react';
import { CLASSES_METADATA } from './LockScreen';

interface PrincipalTabProps {
  students: Student[];
  attendance: AttendanceRecord[];
  lessons: LessonPerformanceRecord[];
  settings: AppSettings;
  onUpdateSettings: (newSettings: AppSettings) => void;
  selectedDate: string;
}

type SubTab = 'accounts_monthly' | 'class_fees' | 'student_waivers' | 'admission_fees' | 'due_notice' | 'absentees' | 'poor_lessons' | 'notices' | 'security';

const BENGALI_MONTHS = [
  { id: '1', name: 'জানুয়ারি', short: 'জা' },
  { id: '2', name: 'ফেব্রুয়ারি', short: 'ফে' },
  { id: '3', name: 'মার্চ', short: 'মা' },
  { id: '4', name: 'এপ্রিল', short: 'এ' },
  { id: '5', name: 'মে', short: 'মে' },
  { id: '6', name: 'জুন', short: 'জু' },
  { id: '7', name: 'জুলাই', short: 'জু' },
  { id: '8', name: 'আগস্ট', short: 'আ' },
  { id: '9', name: 'সেপ্টেম্বর', short: 'সে' },
  { id: '10', name: 'অক্টোবর', short: 'অ' },
  { id: '11', name: 'নভেম্বর', short: 'ন' },
  { id: '12', name: 'ডিসেম্বর', short: 'ডি' },
];

export default function PrincipalTab({
  students,
  attendance,
  lessons,
  settings,
  onUpdateSettings,
  selectedDate,
}: PrincipalTabProps) {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>('accounts_monthly');
  
  // Security validation state
  const [isVerified, setIsVerified] = useState<boolean>(() => {
    return sessionStorage.getItem('smart_attendance_principal_verified') === 'true';
  });
  const [enteredPin, setEnteredPin] = useState<string>('');
  const [pinError, setPinError] = useState<string>('');

  const correctPin = settings.principalPassword || '7788';

  const handleKeyPress = (num: string) => {
    setPinError('');
    if (enteredPin.length < 4) {
      const nextPin = enteredPin + num;
      setEnteredPin(nextPin);
      if (nextPin.length === 4) {
        // Auto-verify when 4 digits are entered
        if (nextPin === correctPin) {
          sessionStorage.setItem('smart_attendance_principal_verified', 'true');
          setEnteredPin('');
          setPinError('');
          setTimeout(() => {
            setIsVerified(true);
          }, 60);
        } else {
          setTimeout(() => {
            setPinError('ভুল পিন কোড! পুনরায় সঠিক ৪ সংখ্যার পিন কোড দিন।');
            setEnteredPin('');
          }, 250);
        }
      }
    }
  };

  const handleBackspace = () => {
    setPinError('');
    setEnteredPin(prev => prev.slice(0, -1));
  };

  // Physical keyboard listener for security pin input
  React.useEffect(() => {
    if (isVerified) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleKeyPress(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enteredPin, isVerified, correctPin]);

  // Security setting states (Pin update)
  const [oldPinInput, setOldPinInput] = useState<string>('');
  const [newPinInput, setNewPinInput] = useState<string>('');
  const [confirmPinInput, setConfirmPinInput] = useState<string>('');
  const [changePinSuccess, setChangePinSuccess] = useState<string>('');
  const [changePinError, setChangePinError] = useState<string>('');

  const handleUpdatePin = (e: React.FormEvent) => {
    e.preventDefault();
    setChangePinSuccess('');
    setChangePinError('');

    if (oldPinInput !== correctPin) {
      setChangePinError('বর্তমান পিন কোডটি সঠিক নয়।');
      return;
    }
    if (newPinInput.length !== 4 || !/^\d{4}$/.test(newPinInput)) {
      setChangePinError('নতুন পিন কোডটি অবশ্যই ৪ সংখ্যার হতে হবে।');
      return;
    }
    if (newPinInput !== confirmPinInput) {
      setChangePinError('নতুন পিন কোড ও নিশ্চিতকরণ পিন কোড মেলেনি।');
      return;
    }

    onUpdateSettings({
      ...settings,
      principalPassword: newPinInput
    });

    setChangePinSuccess('সফলভাবে প্রিন্সিপাল পিন কোড পরিবর্তন করা হয়েছে!');
    setOldPinInput('');
    setNewPinInput('');
    setConfirmPinInput('');
  };

  const [selectedClassId, setSelectedClassId] = useState<string>('all');
  const [paySearchQuery, setPaySearchQuery] = useState<string>('');
  
  // Monthly tracking state
  const [selectedMonth, setSelectedMonth] = useState<string>('6'); // Default to June ('6')

  // Edit class fees state
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [editingClassFee, setEditingClassFee] = useState<number>(0);

  // Edit student waiver state
  const [selectedWaiverStudent, setSelectedWaiverStudent] = useState<Student | null>(null);
  const [customFeeInput, setCustomFeeInput] = useState<string>('');
  const [customFeeReason, setCustomFeeReason] = useState<string>('');

  // Notice Board form states
  const [newNoticeTitle, setNewNoticeTitle] = useState('');
  const [newNoticeContent, setNewNoticeContent] = useState('');
  const [isAddingNotice, setIsAddingNotice] = useState(false);

  // Quick SMS overlay states
  const [smsOverlayStudent, setSmsOverlayStudent] = useState<{ id: string; name: string; phone: string; fee: number; monthName: string } | null>(null);
  const [smsTemplateText, setSmsTemplateText] = useState('');
  const [smsStatus, setSmsStatus] = useState<'idle' | 'sending' | 'success'>('idle');

  // Monthly Custom Payment Modal States
  const [paymentModalStudent, setPaymentModalStudent] = useState<any | null>(null);
  const [paymentDateInput, setPaymentDateInput] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [paymentAmountInput, setPaymentAmountInput] = useState<number>(0);
  const [paymentNotesInput, setPaymentNotesInput] = useState<string>('');

  // Receipt Modal State
  const [receiptModalStudent, setReceiptModalStudent] = useState<any | null>(null);

  // Admission Fees Tracking States
  const [editingAdmissionClassId, setEditingAdmissionClassId] = useState<string | null>(null);
  const [editingAdmissionClassFee, setEditingAdmissionClassFee] = useState<number>(0);

  const [selectedAdmissionStudent, setSelectedAdmissionStudent] = useState<Student | null>(null);
  const [admissionPaidAmountInput, setAdmissionPaidAmountInput] = useState<string>('');
  const [admissionNotesInput, setAdmissionNotesInput] = useState<string>('');
  const [admissionStatusInput, setAdmissionStatusInput] = useState<'paid' | 'unpaid' | 'partial'>('unpaid');
  const [admissionDateInput, setAdmissionDateInput] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });

  const [admissionClassFilter, setAdmissionClassFilter] = useState<string>('all');
  const [admissionSearchQuery, setAdmissionSearchQuery] = useState<string>('');
  const [admissionStatusFilter, setAdmissionStatusFilter] = useState<string>('all');

  // Helper to convert number to Bengali digits
  const toBnNumber = (num: number | string | undefined | null) => {
    if (num === undefined || num === null) return '';
    const numStr = num.toString();
    const bnDigits: Record<string, string> = {
      '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪',
      '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯'
    };
    return numStr.split('').map(c => bnDigits[c] || c).join('');
  };

  // Helper to convert Month ID to Month Name
  const getMonthName = (monthId: string) => {
    const found = BENGALI_MONTHS.find(m => m.id === monthId);
    return found ? found.name : '';
  };

  // Format Date in Bengali helper
  const formatBengaliDate = (dateStr: string) => {
    try {
      const parts = dateStr.split('-');
      if (parts.length !== 3) return dateStr;
      const bnDigits: Record<string, string> = {
        '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪',
        '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯'
      };
      const toBn = (s: string) => s.split('').map(c => bnDigits[c] || c).join('');
      const months = [
        'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
        'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'
      ];
      return `${toBn(parts[2])} ${months[parseInt(parts[1]) - 1]} ${toBn(parts[0])}`;
    } catch {
      return dateStr;
    }
  };

  // Helper to convert number to Bengali currency words
  const getBengaliWords = (amount: number): string => {
    const words: Record<number, string> = {
      0: 'শূন্য', 1: 'এক', 2: 'দুই', 3: 'তিন', 4: 'চার', 5: 'পাঁচ', 6: 'ছয়', 7: 'সাত', 8: 'আট', 9: 'নয়', 10: 'দশ',
      11: 'এগারো', 12: 'বারো', 13: 'তেরো', 14: 'চৌদ্দ', 15: 'পনেরো', 16: 'ষোলো', 17: 'সতেরো', 18: 'আঠারো', 19: 'উনিশ', 20: 'বিশ',
      30: 'ত্রিশ', 40: 'চল্লিশ', 50: 'পঞ্চাশ', 60: 'ষাট', 70: 'সত্তর', 80: 'আশি', 90: 'নব্বই',
      100: 'একশত', 200: 'দুইশত', 300: 'তিনশত', 400: 'চারশত', 500: 'পাঁচশত', 600: 'ছয়শত', 700: 'সাতশত', 800: 'আটশত', 900: 'নয়শত',
      1000: 'এক হাজার', 2000: 'দুই হাজার', 3000: 'তিন হাজার', 4000: 'চার হাজার', 5000: 'পাঁচ হাজার'
    };
    if (words[amount]) return words[amount] + ' টাকা মাত্র';
    
    if (amount > 100 && amount < 1000) {
      const hundreds = Math.floor(amount / 100) * 100;
      const remainder = amount % 100;
      if (words[remainder]) return words[hundreds] + ' ' + words[remainder] + ' টাকা মাত্র';
      const tens = Math.floor(remainder / 10) * 10;
      const ones = remainder % 10;
      return words[hundreds] + ' ' + (words[tens] || '') + ' ' + (words[ones] || '') + ' টাকা মাত্র';
    }
    
    if (amount > 1000 && amount < 10000) {
      const thousands = Math.floor(amount / 1000) * 1000;
      const remainder = amount % 1000;
      if (remainder === 0) return words[thousands] + ' টাকা মাত্র';
      const hundreds = Math.floor(remainder / 100) * 100;
      const subRemainder = remainder % 100;
      const parts = [words[thousands]];
      if (hundreds > 0) parts.push(words[hundreds]);
      if (subRemainder > 0) {
        if (words[subRemainder]) parts.push(words[subRemainder]);
        else {
          const tens = Math.floor(subRemainder / 10) * 10;
          const ones = subRemainder % 10;
          if (tens > 0) parts.push(words[tens]);
          if (ones > 0) parts.push(words[ones]);
        }
      }
      return parts.join(' ') + ' টাকা মাত্র';
    }
    return amount + ' টাকা মাত্র';
  };

  // 1. Get class tuition fees map
  const tuitionFees = useMemo(() => {
    const defaults: Record<string, number> = {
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
    };
    return { ...defaults, ...(settings.tuitionFees || {}) };
  }, [settings.tuitionFees]);

  // 2. Map of student custom fees & waivers
  const studentCustomFees = useMemo(() => {
    return settings.studentCustomFees || {};
  }, [settings.studentCustomFees]);

  // 3. Map of monthly payments
  // Structure: { [studentId]: { [monthId]: { status: 'paid' | 'unpaid', paidAmount: number } } }
  const paymentsMonthly = useMemo(() => {
    return settings.paymentsMonthly || {};
  }, [settings.paymentsMonthly]);

  // Calculations for selected month's financial stats
  const monthlyStats = useMemo(() => {
    let totalExpected = 0;
    let totalCollected = 0;

    students.forEach(student => {
      if (selectedClassId !== 'all' && student.classId !== selectedClassId) {
        return;
      }
      // Expected fee is either student custom fee or default class fee
      const baseFee = tuitionFees[student.classId || 'class1'] || 500;
      const actualExpectedFee = studentCustomFees[student.id] !== undefined 
        ? studentCustomFees[student.id] 
        : baseFee;

      totalExpected += actualExpectedFee;

      const studentMonthRecord = paymentsMonthly[student.id]?.[selectedMonth];
      if (studentMonthRecord && studentMonthRecord.status === 'paid') {
        totalCollected += studentMonthRecord.paidAmount ?? actualExpectedFee;
      }
    });

    const totalDue = totalExpected - totalCollected;
    const collectionPercentage = totalExpected > 0 ? Math.round((totalCollected / totalExpected) * 100) : 0;

    return {
      totalExpected,
      totalCollected,
      totalDue,
      collectionPercentage,
    };
  }, [students, tuitionFees, studentCustomFees, paymentsMonthly, selectedMonth, selectedClassId]);

  // Calculations for class-wise expected, collected, and due stats
  const classesStats = useMemo(() => {
    let grandExpected = 0;
    let grandCollected = 0;
    let grandStudents = 0;

    const list = CLASSES_METADATA.map(cls => {
      const classStudents = students.filter(s => s.classId === cls.id);
      const studentCount = classStudents.length;
      
      let expected = 0;
      let collected = 0;
      
      classStudents.forEach(student => {
        const baseFee = tuitionFees[student.classId || 'class1'] || 500;
        const actualFee = studentCustomFees[student.id] !== undefined 
          ? studentCustomFees[student.id] 
          : baseFee;
        expected += actualFee;
        
        const record = paymentsMonthly[student.id]?.[selectedMonth];
        if (record && record.status === 'paid') {
          collected += record.paidAmount ?? actualFee;
        }
      });
      
      const due = expected - collected;
      
      grandExpected += expected;
      grandCollected += collected;
      grandStudents += studentCount;

      return {
        ...cls,
        studentCount,
        expected,
        collected,
        due
      };
    });

    const grandDue = grandExpected - grandCollected;

    return {
      list,
      grandStudents,
      grandExpected,
      grandCollected,
      grandDue
    };
  }, [students, tuitionFees, studentCustomFees, paymentsMonthly, selectedMonth]);

  // Toggle student payment status for a specific month
  const handleToggleMonthlyPayment = (studentId: string, monthId: string, customAmount?: number) => {
    const student = students.find(s => s.id === studentId);
    if (!student) return;

    const baseFee = tuitionFees[student.classId || 'class1'] || 500;
    const expectedFee = studentCustomFees[studentId] !== undefined 
      ? studentCustomFees[studentId] 
      : baseFee;

    const currentStudentRecord = paymentsMonthly[studentId] || {};
    const currentMonthRecord = currentStudentRecord[monthId];

    const updatedStudentRecord = { ...currentStudentRecord };

    if (currentMonthRecord && currentMonthRecord.status === 'paid') {
      // Toggle to unpaid
      delete updatedStudentRecord[monthId];
    } else {
      // Toggle to paid
      updatedStudentRecord[monthId] = {
        status: 'paid',
        paidAmount: customAmount ?? expectedFee,
        lastPaidDate: new Date().toISOString().split('T')[0]
      };
    }

    const updatedPaymentsMonthly = {
      ...paymentsMonthly,
      [studentId]: updatedStudentRecord
    };

    onUpdateSettings({
      ...settings,
      paymentsMonthly: updatedPaymentsMonthly
    });
  };

  // Save customized student payment status for a specific month (with custom date, amount, and notes)
  const handleSaveMonthlyPayment = (studentId: string, monthId: string, paidAmount: number, dateStr: string, notes?: string) => {
    const currentStudentRecord = paymentsMonthly[studentId] || {};
    const updatedStudentRecord = { ...currentStudentRecord };

    updatedStudentRecord[monthId] = {
      status: 'paid',
      paidAmount: paidAmount,
      lastPaidDate: dateStr,
      notes: notes || ''
    };

    const updatedPaymentsMonthly = {
      ...paymentsMonthly,
      [studentId]: updatedStudentRecord
    };

    onUpdateSettings({
      ...settings,
      paymentsMonthly: updatedPaymentsMonthly
    });
    setPaymentModalStudent(null);
  };

  // Update standard tuition fee for a class
  const handleSaveClassFee = (classId: string, feeAmount: number) => {
    const updatedFees = {
      ...tuitionFees,
      [classId]: feeAmount
    };

    onUpdateSettings({
      ...settings,
      tuitionFees: updatedFees
    });
    setEditingClassId(null);
  };

  // Admission statistics and helpers
  const admissionFees = useMemo(() => {
    const defaults: Record<string, number> = {
      play: 1500,
      nursery: 1800,
      class1: 2000,
      class2: 2200,
      class3: 2500,
      class4: 2800,
      class5: 3000,
      qaida: 1200,
      ampara: 1500,
      quran: 1800,
    };
    return { ...defaults, ...(settings.admissionFees || {}) };
  }, [settings.admissionFees]);

  const admissionPayments = useMemo(() => {
    return settings.admissionPayments || {};
  }, [settings.admissionPayments]);

  // Find students matching filters
  const filteredAdmissionStudents = useMemo(() => {
    return students.filter(student => {
      // Class filter
      if (admissionClassFilter !== 'all' && student.classId !== admissionClassFilter) {
        return false;
      }
      // Status filter
      const payRecord = admissionPayments[student.id];
      const status = payRecord ? payRecord.status : 'unpaid';
      if (admissionStatusFilter !== 'all' && status !== admissionStatusFilter) {
        return false;
      }
      // Search query
      if (admissionSearchQuery.trim()) {
        const query = admissionSearchQuery.toLowerCase();
        const matchesName = (student.name || '').toLowerCase().includes(query);
        const matchesRoll = (student.roll || '').toLowerCase().includes(query);
        const matchesId = (student.id || '').toLowerCase().includes(query);
        return matchesName || matchesRoll || matchesId;
      }
      return true;
    });
  }, [students, admissionPayments, admissionClassFilter, admissionStatusFilter, admissionSearchQuery]);

  // Overall Admission Stats
  const admissionStats = useMemo(() => {
    let totalExpected = 0;
    let totalCollected = 0;
    let admittedCount = 0;

    students.forEach(student => {
      const classId = student.classId || 'class1';
      const stdFee = admissionFees[classId] || 0;
      totalExpected += stdFee;

      const payRecord = admissionPayments[student.id];
      if (payRecord) {
        totalCollected += payRecord.paidAmount || 0;
        if (payRecord.status === 'paid' || payRecord.status === 'partial') {
          admittedCount++;
        }
      }
    });

    const totalPending = Math.max(0, totalExpected - totalCollected);
    return {
      totalExpected,
      totalCollected,
      totalPending,
      admittedCount,
    };
  }, [students, admissionFees, admissionPayments]);

  // Class-wise statistics
  const classAdmissionStats = useMemo(() => {
    return CLASSES_METADATA.map(c => {
      const classStudents = students.filter(s => s.classId === c.id);
      const stdFee = admissionFees[c.id] || 0;
      const expected = classStudents.length * stdFee;
      let collected = 0;
      let paidCount = 0;
      let partialCount = 0;
      let unpaidCount = 0;

      classStudents.forEach(s => {
        const payRecord = admissionPayments[s.id];
        if (payRecord) {
          collected += payRecord.paidAmount || 0;
          if (payRecord.status === 'paid') paidCount++;
          else if (payRecord.status === 'partial') partialCount++;
          else unpaidCount++;
        } else {
          unpaidCount++;
        }
      });

      const pending = Math.max(0, expected - collected);

      return {
        classId: c.id,
        className: c.name,
        classNameBn: c.banglaName,
        stdFee,
        studentCount: classStudents.length,
        expected,
        collected,
        pending,
        paidCount,
        partialCount,
        unpaidCount,
      };
    });
  }, [students, admissionFees, admissionPayments]);

  // Save Standard Admission Fee for a class
  const handleSaveAdmissionClassFee = (classId: string, feeAmount: number) => {
    const updatedAdmissionFees = {
      ...admissionFees,
      [classId]: feeAmount
    };
    onUpdateSettings({
      ...settings,
      admissionFees: updatedAdmissionFees
    });
    setEditingAdmissionClassId(null);
  };

  // Save Admission Payment Record for a student
  const handleSaveAdmissionPayment = (studentId: string, paidAmount: number, status: 'paid' | 'unpaid' | 'partial', notes?: string, date?: string) => {
    const updatedAdmissionPayments = {
      ...admissionPayments,
      [studentId]: {
        status,
        paidAmount,
        notes: notes || '',
        date: date || new Date().toISOString().split('T')[0]
      }
    };
    onUpdateSettings({
      ...settings,
      admissionPayments: updatedAdmissionPayments
    });
    setSelectedAdmissionStudent(null);
  };

  // Save student waiver / custom fee
  const handleSaveStudentWaiver = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWaiverStudent) return;

    const parsedFee = parseFloat(customFeeInput);
    if (isNaN(parsedFee) || parsedFee < 0) return;

    const updatedCustomFees = {
      ...studentCustomFees,
      [selectedWaiverStudent.id]: parsedFee
    };

    onUpdateSettings({
      ...settings,
      studentCustomFees: updatedCustomFees
    });

    setSelectedWaiverStudent(null);
    setCustomFeeInput('');
    setCustomFeeReason('');
  };

  // Clear student waiver / restore to normal
  const handleRemoveStudentWaiver = (studentId: string) => {
    const updatedCustomFees = { ...studentCustomFees };
    delete updatedCustomFees[studentId];

    onUpdateSettings({
      ...settings,
      studentCustomFees: updatedCustomFees
    });
  };

  // Add a principal notice
  const handleAddNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoticeTitle.trim() || !newNoticeContent.trim()) return;

    const newNotice = {
      id: `NOTICE-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      title: newNoticeTitle,
      content: newNoticeContent,
      author: 'প্রধান শিক্ষক'
    };

    const currentNotices = settings.principalNotices || [];
    onUpdateSettings({
      ...settings,
      principalNotices: [newNotice, ...currentNotices]
    });

    setNewNoticeTitle('');
    setNewNoticeContent('');
    setIsAddingNotice(false);
  };

  // Delete a principal notice
  const handleDeleteNotice = (noticeId: string) => {
    const currentNotices = settings.principalNotices || [];
    onUpdateSettings({
      ...settings,
      principalNotices: currentNotices.filter(notice => notice.id !== noticeId)
    });
  };

  // Fetch list of absentees today
  const absenteesToday = useMemo(() => {
    const recordsToday = attendance.filter(r => r.date === selectedDate && r.status === '❌');
    
    return recordsToday.map(r => {
      const student = students.find(s => s.id === r.id);
      const classMeta = CLASSES_METADATA.find(c => c.id === r.classId);
      return {
        id: r.id,
        name: r.name,
        roll: r.roll,
        classId: r.classId || 'class1',
        classNameBn: classMeta?.banglaName || r.classId,
        phone: student?.phone || '০১৭০০০০০০০০'
      };
    });
  }, [attendance, students, selectedDate]);

  // Fetch list of students who did not learn lessons today
  const poorPerformersToday = useMemo(() => {
    const lessonToday = lessons.filter(l => l.date === selectedDate && l.status === 'failed');

    return lessonToday.map(record => {
      const student = students.find(s => s.classId === record.classId && s.roll === record.roll);
      const classMeta = CLASSES_METADATA.find(c => c.id === record.classId);
      return {
        id: student?.id || `lp-${record.classId}-${record.roll}`,
        name: student?.name || 'শিক্ষার্থী',
        roll: record.roll,
        classId: record.classId || 'class1',
        classNameBn: classMeta?.banglaName || record.classId,
        phone: student?.phone || '০১৭০০০০০০০০'
      };
    });
  }, [lessons, students, selectedDate]);

  // Unpaid/Due list for selected month
  const duePaymentsList = useMemo(() => {
    return students.filter(student => {
      const studentRecord = paymentsMonthly[student.id]?.[selectedMonth];
      const isPaid = studentRecord?.status === 'paid';
      const matchesClass = selectedClassId === 'all' || student.classId === selectedClassId;
      const matchesSearch = (student.name || '').toLowerCase().includes(paySearchQuery.toLowerCase()) || 
                            (student.roll || '').includes(paySearchQuery);
      return !isPaid && matchesClass && matchesSearch;
    }).map(student => {
      const classMeta = CLASSES_METADATA.find(c => c.id === student.classId);
      const baseFee = tuitionFees[student.classId || 'class1'] || 500;
      const fee = studentCustomFees[student.id] !== undefined 
        ? studentCustomFees[student.id] 
        : baseFee;

      return {
        ...student,
        classNameBn: classMeta?.banglaName || student.classId,
        fee
      };
    });
  }, [students, paymentsMonthly, selectedMonth, selectedClassId, paySearchQuery, tuitionFees, studentCustomFees]);

  // Enriched Student Payment List with 12-month payment record details
  const studentPaymentsEnriched = useMemo(() => {
    return students.filter(student => {
      const matchesClass = selectedClassId === 'all' || student.classId === selectedClassId;
      const matchesSearch = (student.name || '').toLowerCase().includes(paySearchQuery.toLowerCase()) || 
                            (student.roll || '').includes(paySearchQuery);
      return matchesClass && matchesSearch;
    }).map(student => {
      const classMeta = CLASSES_METADATA.find(c => c.id === student.classId);
      const baseClassFee = tuitionFees[student.classId || 'class1'] || 500;
      const actualFee = studentCustomFees[student.id] !== undefined 
        ? studentCustomFees[student.id] 
        : baseClassFee;

      const hasCustomFee = studentCustomFees[student.id] !== undefined;

      // Extract 12 months status
      const monthsStatus = BENGALI_MONTHS.map(m => {
        const record = paymentsMonthly[student.id]?.[m.id];
        return {
          monthId: m.id,
          monthName: m.name,
          monthShort: m.short,
          isPaid: record?.status === 'paid',
          paidAmount: record?.paidAmount
        };
      });

      const currentMonthRecord = paymentsMonthly[student.id]?.[selectedMonth];

      return {
        ...student,
        classNameBn: classMeta?.banglaName || student.classId,
        baseClassFee,
        actualFee,
        hasCustomFee,
        monthsStatus,
        isPaidThisMonth: currentMonthRecord?.status === 'paid',
        paidAmountThisMonth: currentMonthRecord?.paidAmount
      };
    });
  }, [students, tuitionFees, studentCustomFees, paymentsMonthly, selectedMonth, selectedClassId, paySearchQuery]);

  // Class List for Configuration
  const classesFeesList = useMemo(() => {
    return CLASSES_METADATA.map(c => {
      return {
        ...c,
        fee: tuitionFees[c.id] || 500
      };
    });
  }, [tuitionFees]);

  // Open Quick SMS modal
  const openDueNoticeModal = (student: any) => {
    setSmsOverlayStudent({
      id: student.id,
      name: student.name,
      phone: student.phone || '০১৭০০০০০০০০',
      fee: student.fee,
      monthName: getMonthName(selectedMonth)
    });
    setSmsTemplateText(
      `সম্মানিত অভিভাবক, ${settings.schoolName}-এ আপনার সন্তান ${student.name} (শ্রেণি: ${student.classNameBn}, রোল: ${toBnNumber(student.roll)})-এর ${getMonthName(selectedMonth)} মাসের বেতন ${toBnNumber(student.fee)}/- টাকা এখনও বকেয়া রয়েছে। অনুগ্রহ করে দ্রুত পরিশোধের ব্যবস্থা করুন। ধন্যবাদ।`
    );
    setSmsStatus('idle');
  };

  const handleSendDueSms = () => {
    setSmsStatus('sending');
    setTimeout(() => {
      setSmsStatus('success');
      setTimeout(() => {
        setSmsOverlayStudent(null);
        setSmsStatus('idle');
      }, 1500);
    }, 1200);
  };

  // Subtab configuration for Dashboard Bento Grid and Active Tab Navigation
  const SUB_TABS_CONFIG = useMemo(() => [
    { 
      id: 'accounts_monthly', 
      label: '১২ মাসের হিসাব ও খাতা', 
      description: '১ম-১২ম মাসের বেতন আদায়, বকেয়া এবং শ্রেণির মোট আয়-ব্যয় হিসাব বিবরণী।', 
      icon: '📊', 
      bg: 'from-blue-500/10 to-indigo-500/10 hover:from-blue-500/15 hover:to-indigo-500/15 border-blue-100', 
      accentColor: 'indigo', 
      count: null 
    },
    { 
      id: 'class_fees', 
      label: 'শ্রেণির বেতন নির্ধারণ', 
      description: 'প্রতিটি শ্রেণির জন্য আদর্শ মাসিক বেতন হার নির্ধারণ করুন।', 
      icon: '🏫', 
      bg: 'from-amber-500/10 to-orange-500/10 hover:from-amber-500/15 hover:to-orange-500/15 border-amber-100', 
      accentColor: 'amber', 
      count: null 
    },
    { 
      id: 'student_waivers', 
      label: 'শিক্ষার্থীর কাস্টম ফি ও ছাড়', 
      description: 'বিশেষ সুবিধাভোগী বা গরীব ও মেধাবী শিক্ষার্থীদের মাসিক বেতন মওকুফ বা ছাড় দিন।', 
      icon: '🤝', 
      bg: 'from-emerald-500/10 to-teal-500/10 hover:from-emerald-500/15 hover:to-emerald-500/15 border-emerald-100', 
      accentColor: 'emerald', 
      count: Object.keys(studentCustomFees).length 
    },
    { 
      id: 'admission_fees', 
      label: 'ভর্তি ফি খাতা', 
      description: 'নতুন শিক্ষাবর্ষের ভর্তি পেমেন্ট রেকর্ড, মোট প্রত্যাশিত ফি ও বকেয়া আদায়।', 
      icon: '🎓', 
      bg: 'from-violet-500/10 to-purple-500/10 hover:from-violet-500/15 hover:to-purple-500/15 border-violet-100', 
      accentColor: 'purple', 
      count: Object.keys(settings.admissionPayments || {}).length || null 
    },
    { 
      id: 'due_notice', 
      label: 'বকেয়া বেতন নোটিশ', 
      description: 'যে সকল শিক্ষার্থীর বেতন বকেয়া আছে তাদের তালিকা ও নোটিশ।',
      icon: '📢',
      bg: 'from-rose-500/10 to-red-500/10 hover:from-rose-500/15 hover:to-red-500/15 border-rose-100',
      accentColor: 'rose',
      count: duePaymentsList.length
    },
    {
      id: 'absentees',
      label: 'অনুপস্থিতি',
      description: 'আজকের অনুপস্থিত শিক্ষার্থীদের তথ্য ও বিবরণ।',
      icon: '❌',
      bg: 'from-rose-500/10 to-red-500/10 hover:from-rose-500/15 hover:to-red-500/15 border-rose-100',
      accentColor: 'rose',
      count: absenteesToday.length
    },
    {
      id: 'poor_lessons',
      label: 'পড়া পারেনি',
      description: 'আজকের পড়া পারেনি এমন শিক্ষার্থীদের তালিকা।',
      icon: '📖',
      bg: 'from-amber-500/10 to-orange-500/10 hover:from-amber-500/15 hover:to-orange-500/15 border-amber-100',
      accentColor: 'amber',
      count: poorPerformersToday.length
    },
    {
      id: 'notices',
      label: 'প্রিন্সিপাল নোটিশ',
      description: 'প্রিন্সিপাল প্যানেল থেকে সাধারণ নোটিশ।',
      icon: '👑',
      bg: 'from-blue-500/10 to-indigo-500/10 hover:from-blue-500/15 hover:to-indigo-500/15 border-blue-100',
      accentColor: 'indigo',
      count: (settings.principalNotices || []).length
    },
    {
      id: 'security',
      label: 'নিরাপত্তা পিন',
      description: 'প্যানেলের নিরাপত্তা পাসকোড পরিবর্তন করুন।',
      icon: '🔐',
      bg: 'from-slate-500/10 to-zinc-500/10 hover:from-slate-500/15 hover:to-zinc-500/15 border-slate-200',
      accentColor: 'slate',
      count: null
    }
  ], [studentCustomFees, settings, duePaymentsList, absenteesToday, poorPerformersToday]);

  if (!isVerified) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 max-w-md mx-auto w-full">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 w-full shadow-lg flex flex-col items-center text-center gap-6"
        >
          {/* Lock Icon Box */}
          <div className="relative">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 animate-none shadow-xs">
              <Lock className="w-8 h-8 stroke-[1.75]" />
            </div>
            <div className="absolute -top-1 -right-1 bg-rose-500 w-4 h-4 rounded-full border-2 border-white flex items-center justify-center text-[8px] text-white font-bold">
              👑
            </div>
          </div>

          {/* Title & Description */}
          <div>
            <h3 className="text-base sm:text-lg font-black text-slate-800">প্রিন্সিপাল সিকিউরিটি লক</h3>
            <p className="text-xs text-slate-400 font-bold mt-1.5 leading-relaxed">
              বেতন খতিয়ান ও প্রশাসনিক কনফিগারেশন সুরক্ষিত রাখতে ৪ সংখ্যার পিন কোডটি প্রবেশ করুন।
            </p>
          </div>

          {/* Code Dots Indicator */}
          <div className="flex justify-center gap-3 my-2">
            {[0, 1, 2, 3].map((index) => {
              const hasDigit = enteredPin.length > index;
              return (
                <div
                  key={index}
                  className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${
                    hasDigit
                      ? 'bg-amber-500 border-amber-500 scale-110 shadow-xs'
                      : 'bg-slate-50 border-slate-300'
                  }`}
                />
              );
            })}
          </div>

          {/* Error Message */}
          {pinError && (
            <p className="text-xs text-rose-500 font-extrabold animate-pulse bg-rose-50 border border-rose-100 rounded-xl px-3 py-1.5 w-full">
              ⚠️ {pinError}
            </p>
          )}

          {/* Numeric Touch Keypad Grid */}
          <div className="grid grid-cols-3 gap-2.5 w-full text-xs">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                type="button"
                key={digit}
                onClick={() => handleKeyPress(digit)}
                className="py-3.5 bg-slate-50 hover:bg-slate-100 border border-slate-100 hover:border-slate-200 rounded-xl font-bold font-mono text-base text-slate-800 transition active:scale-95 cursor-pointer flex items-center justify-center"
              >
                {toBnNumber(digit)}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setEnteredPin('');
                setPinError('');
              }}
              className="py-3.5 bg-rose-50 hover:bg-rose-100 border border-rose-100 rounded-xl font-black text-xs text-rose-600 transition active:scale-95 cursor-pointer flex items-center justify-center"
            >
              মুছুন
            </button>
            <button
              type="button"
              onClick={() => handleKeyPress('0')}
              className="py-3.5 bg-slate-50 hover:bg-slate-100 border border-slate-100 hover:border-slate-200 rounded-xl font-bold font-mono text-base text-slate-800 transition active:scale-95 cursor-pointer flex items-center justify-center"
            >
              {toBnNumber(0)}
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              className="py-3.5 bg-slate-50 hover:bg-slate-100 border border-slate-100 hover:border-slate-200 rounded-xl font-bold text-xs text-slate-600 transition active:scale-95 cursor-pointer flex items-center justify-center"
            >
              ←
            </button>
          </div>

          <p className="text-[10px] text-slate-400 font-bold leading-none">
            ডিফল্ট পিন কোড: <span className="font-mono font-black text-indigo-500">7788</span>
          </p>
        </motion.div>
      </div>
    );
  }

  /* DUPLICATE_REMOVED_START
    { 
      id: 'accounts_monthly', 
      label: '১২ মাসের হিসাব ও খাতা', 
      description: '১ম-১২ম মাসের বেতন আদায়, বকেয়া এবং শ্রেণির মোট আয়-ব্যয় হিসাব বিবরণী।', 
      icon: '📊', 
      bg: 'from-blue-500/10 to-indigo-500/10 hover:from-blue-500/15 hover:to-indigo-500/15 border-blue-100', 
      accentColor: 'indigo', 
      count: null 
    },
    { 
      id: 'class_fees', 
      label: 'শ্রেণির বেতন নির্ধারণ', 
      description: 'প্রতিটি শ্রেণির জন্য আদর্শ মাসিক বেতন হার নির্ধারণ করুন।', 
      icon: '🏫', 
      bg: 'from-amber-500/10 to-orange-500/10 hover:from-amber-500/15 hover:to-orange-500/15 border-amber-100', 
      accentColor: 'amber', 
      count: null 
    },
    { 
      id: 'student_waivers', 
      label: 'শিক্ষার্থীর কাস্টম ফি ও ছাড়', 
      description: 'বিশেষ সুবিধাভোগী বা গরীব ও মেধাবী শিক্ষার্থীদের মাসিক বেতন মওকুফ বা ছাড় দিন।', 
      icon: '🤝', 
      bg: 'from-emerald-500/10 to-teal-500/10 hover:from-emerald-500/15 hover:to-teal-500/15 border-emerald-100', 
      accentColor: 'emerald', 
      count: Object.keys(studentCustomFees).length 
    },
    { 
      id: 'admission_fees', 
      label: 'ভর্তি ফি খাতা', 
      description: 'নতুন শিক্ষাবর্ষের ভর্তি পেমেন্ট রেকর্ড, মোট প্রত্যাশিত ফি ও বকেয়া আদায়।', 
      icon: '🎓', 
      bg: 'from-violet-500/10 to-purple-500/10 hover:from-violet-500/15 hover:to-purple-500/15 border-violet-100', 
      accentColor: 'purple', 
      count: Object.keys(settings.admissionPayments || {}).length || null 
    },
    { 
      id: 'due_notice', 
      label: 'বকেয়া বেতন নোটিশ', 
      description: 'যে সকল শিক্ষার্থীর বেতন বকেয়া আছে তাদের তালিকা ও নোটিশ।',
      icon: '📢',
      bg: 'from-rose-500/10 to-red-500/10 hover:from-rose-500/15 hover:to-red-500/15 border-rose-100',
      accentColor: 'rose',
      count: duePaymentsList.length
    },
    {
      id: 'absentees',
      label: 'অনুপস্থিতি',
      description: 'আজকের অনুপস্থিত শিক্ষার্থীদের তথ্য ও বিবরণ।',
      icon: '❌',
      bg: 'from-rose-500/10 to-red-500/10 hover:from-rose-500/15 hover:to-red-500/15 border-rose-100',
      accentColor: 'rose',
      count: absenteesToday.length
    },
    {
      id: 'poor_lessons',
      label: 'পড়া পারেনি',
      description: 'আজকের পড়া পারেনি এমন শিক্ষার্থীদের তালিকা।',
      icon: '📖',
      bg: 'from-amber-500/10 to-orange-500/10 hover:from-amber-500/15 hover:to-orange-500/15 border-amber-100',
      accentColor: 'amber',
      count: poorPerformersToday.length
    },
    {
      id: 'notices',
      label: 'প্রিন্সিপাল নোটিশ',
      description: 'প্রিন্সিপাল প্যানেল থেকে সাধারণ নোটিশ।',
      icon: '👑',
      bg: 'from-blue-500/10 to-indigo-500/10 hover:from-blue-500/15 hover:to-indigo-500/15 border-blue-100',
      accentColor: 'indigo',
      count: (settings.principalNotices || []).length
    },
    {
      id: 'security',
      label: 'নিরাপত্তা পিন',
      description: 'প্যানেলের নিরাপত্তা পাসকোড পরিবর্তন করুন।',
      icon: '🔐',
      bg: 'from-slate-500/10 to-zinc-500/10 hover:from-slate-500/15 hover:to-zinc-500/15 border-slate-200',
      accentColor: 'slate',
      count: null
    }
  ], [studentCustomFees, settings, duePaymentsList, absenteesToday, poorPerformersToday]);
  DUPLICATE_REMOVED_END */

  return (
    <div id="principal-panel-root" className="flex flex-col gap-5">
      {/* Principal Header Badge */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 bg-gradient-to-br from-amber-500/10 via-amber-600/5 to-slate-50 border border-amber-500/20 p-4 rounded-2xl shadow-xs animate-none">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-amber-500 flex items-center justify-center text-white shadow-md">
            <GraduationCap className="w-6 h-6 stroke-[2]" />
          </div>
          <div>
            <span className="bg-amber-600 text-white font-extrabold text-[9px] uppercase tracking-wider px-2.5 py-0.5 rounded-full inline-block mb-1">
              👑 অফিসিয়াল সুপিরিয়র ড্যাশবোর্ড
            </span>
            <h2 className="text-base sm:text-lg font-black text-slate-800 leading-none">প্রধান শিক্ষক ও প্রশাসনিক কন্ট্রোল প্যানেল</h2>
          </div>
        </div>
        <div className="text-right text-[11px] font-bold text-slate-500">
          📍 সংযুক্ত বিদ্যালয়: <span className="text-emerald-600 font-extrabold">{settings.schoolName}</span>
        </div>
      </div>

      {/* Sub-tabs List (Horizontal scrollable with pills) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none select-none border-b border-slate-200">
        {SUB_TABS_CONFIG.map((tab) => {
          const isActive = activeSubTab === tab.id;
          return (
            <button
              type="button"
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as SubTab)}
              className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all border cursor-pointer active:scale-95 shrink-0 ${
                isActive
                  ? 'bg-amber-500 border-amber-400 text-slate-950 font-black shadow-xs'
                  : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
              }`}
            >
              <span className="text-base">{tab.icon}</span>
              <span>{tab.label}</span>
              {tab.count !== null && (
                <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-black ${
                  isActive ? 'bg-slate-950 text-white' : 'bg-slate-100 text-slate-500'
                }`}>
                  {toBnNumber(tab.count)}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Render local 12-Month Calendar selection inside month-sensitive views */}
      {(activeSubTab === 'accounts_monthly' || activeSubTab === 'due_notice') && (
        <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-xs">
          <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-2 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-amber-500" /> বেতনের হিসাবের মাস পরিবর্তন করুন:
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-12 gap-1.5">
            {BENGALI_MONTHS.map((m) => {
              const isSelected = selectedMonth === m.id;
              return (
                <button
                  type="button"
                  key={m.id}
                  onClick={() => setSelectedMonth(m.id)}
                  className={`py-2 rounded-xl text-xs font-bold transition flex flex-col items-center gap-0.5 relative overflow-hidden cursor-pointer active:scale-95 border ${
                    isSelected
                      ? 'bg-amber-500 border-amber-400 text-white shadow-xs font-black'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  <span className="text-[9px] opacity-75 font-mono">{toBnNumber(m.id)}</span>
                  <span className="leading-tight">{m.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Financial Overview Cards Row for SELECTED MONTH (shown inside accounts_monthly) */}
      {activeSubTab === 'accounts_monthly' && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 p-1 bg-slate-100 text-[8px] font-bold text-slate-500 rounded-bl-lg">
              {getMonthName(selectedMonth)}
            </div>
            <span className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1">
              <Building className="w-3.5 h-3.5 text-indigo-500" /> প্রত্যাশিত মোট বেতন
            </span>
            <div className="mt-2.5">
              <p className="text-base sm:text-xl font-black text-indigo-600">৳{toBnNumber(monthlyStats.totalExpected)}</p>
              <p className="text-[9px] text-slate-400 font-semibold mt-0.5">১ম-১২ম মাসব্যাপী বাজেট অনুযায়ী</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-emerald-200 bg-emerald-500/[0.01] p-4 shadow-xs flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 p-1 bg-emerald-100 text-[8px] font-bold text-emerald-600 rounded-bl-lg">
              {getMonthName(selectedMonth)}
            </div>
            <span className="text-[10px] sm:text-xs font-bold text-emerald-600 uppercase tracking-wide flex items-center gap-1">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-500" /> সংগৃহীত মোট বেতন
            </span>
            <div className="mt-2.5">
              <p className="text-base sm:text-xl font-black text-emerald-600">৳{toBnNumber(monthlyStats.totalCollected)}</p>
              <p className="text-[9px] text-emerald-500/80 font-bold mt-0.5">পরিশোধ হার: {toBnNumber(monthlyStats.collectionPercentage)}%</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-rose-200 bg-rose-500/[0.01] p-4 shadow-xs flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 p-1 bg-rose-100 text-[8px] font-bold text-rose-600 rounded-bl-lg">
              {getMonthName(selectedMonth)}
            </div>
            <span className="text-[10px] sm:text-xs font-bold text-rose-500 uppercase tracking-wide flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-500" /> অনাদায়ী বকেয়া বেতন
            </span>
            <div className="mt-2.5">
              <p className="text-base sm:text-xl font-black text-rose-600">৳{toBnNumber(monthlyStats.totalDue)}</p>
              <p className="text-[9px] text-rose-500/80 font-bold mt-0.5">ফি পরিশোধ হয়নি</p>
            </div>
          </div>

          <div className="bg-slate-950 text-white rounded-2xl p-4 shadow-xs flex flex-col justify-between">
            <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wide flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-amber-400" /> আজকের স্কুল পরিসংখ্যান
            </span>
            <div className="mt-2.5">
              <p className="text-xs sm:text-sm font-black text-amber-400 leading-tight">{formatBengaliDate(selectedDate)}</p>
              <p className="text-[9px] text-slate-300 font-semibold mt-0.5">অনুপস্থিত: {toBnNumber(absenteesToday.length)} জন • পড়া পারেনি: {toBnNumber(poorPerformersToday.length)} জন</p>
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab Content Frame */}
      <div className="min-h-[400px]">
        {/* ======================= SUB-TAB 1: 12-MONTH PAYMENT LEDGER ======================= */}
        {activeSubTab === 'accounts_monthly' && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
              {/* Filters */}
              <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                <select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="bg-white border border-slate-200 text-xs font-bold rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer shadow-xs"
                >
                  <option value="all">সকল শ্রেণি</option>
                  {CLASSES_METADATA.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.banglaName})</option>
                  ))}
                </select>

                <div className="relative flex-1 sm:w-60 min-w-[150px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="রোল বা নাম খুঁজুন..."
                    value={paySearchQuery}
                    onChange={(e) => setPaySearchQuery(e.target.value)}
                    className="w-full bg-white border border-slate-200 text-xs pl-8 pr-3 py-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-bold shadow-xs"
                  />
                </div>
              </div>

              <div className="text-[10px] sm:text-[11px] text-amber-800 font-bold bg-amber-500/5 px-3 py-2 rounded-xl border border-amber-500/10 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>এখানে {getMonthName(selectedMonth)} মাসের বেতন দেখাচ্ছে। শিক্ষার্থীর নামের পাশে ১২ মাসের সবুজ/লাল বৃত্তে সারাবছরের হিসাব দেখা যায়।</span>
              </div>
            </div>

            {/* Class-wise expected and collected tuition fee overview (requested by user) */}
            {selectedClassId === 'all' && (
              <div className="bg-gradient-to-br from-indigo-500/[0.02] via-slate-50 to-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
                      <span>🏫</span> শ্রেণিভিত্তিক প্রত্যাশিত ও সংগৃহীত বেতন বিবরণী ({getMonthName(selectedMonth)} মাস)
                    </h3>
                    <p className="text-[11px] text-slate-500 font-medium">সকল শ্রেণির শিক্ষার্থীদের মোট সংখ্যা, স্ট্যান্ডার্ড বেতন, প্রত্যাশিত সর্বমোট বাজেট এবং বকেয়া বিবরণী এক নজরে।</p>
                  </div>
                  <span className="bg-indigo-100 text-indigo-700 font-black text-[10px] px-2.5 py-1 rounded-lg border border-indigo-200">
                    মোট ছাত্র-ছাত্রী: {toBnNumber(classesStats.grandStudents)} জন
                  </span>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 text-slate-500 font-bold text-[10px] sm:text-xs uppercase tracking-wider border-b border-slate-200">
                          <th className="py-2.5 px-3.5">শ্রেণির নাম</th>
                          <th className="py-2.5 px-3.5 text-center">শিক্ষার্থী সংখ্যা</th>
                          <th className="py-2.5 px-3.5 text-right">সাধারণ বেতন (জনপ্রতি)</th>
                          <th className="py-2.5 px-3.5 text-right bg-indigo-50/30 text-indigo-900">প্রত্যাশিত মোট বেতন</th>
                          <th className="py-2.5 px-3.5 text-right bg-emerald-50/30 text-emerald-900">সংগৃহীত মোট বেতন</th>
                          <th className="py-2.5 px-3.5 text-right bg-rose-50/30 text-rose-900">অনাদায়ী বকেয়া</th>
                          <th className="py-2.5 px-3.5 text-center">আদায় হার (%)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
                        {classesStats.list.map((cls) => {
                          const collectPercent = cls.expected > 0 ? Math.round((cls.collected / cls.expected) * 100) : 0;
                          return (
                            <tr key={cls.id} className="hover:bg-slate-50/50 transition">
                              <td className="py-2 px-3.5 flex items-center gap-2">
                                <span className="text-sm">{cls.icon}</span>
                                <div>
                                  <span className="font-extrabold text-slate-800 block leading-tight">{cls.banglaName}</span>
                                  <span className="text-[9px] text-slate-400 font-mono block leading-none">{cls.name}</span>
                                </div>
                              </td>
                              <td className="py-2 px-3.5 text-center font-bold text-slate-600">{toBnNumber(cls.studentCount)} জন</td>
                              <td className="py-2 px-3.5 text-right text-slate-600">৳{toBnNumber(tuitionFees[cls.id] || 500)}</td>
                              <td className="py-2 px-3.5 text-right bg-indigo-50/10 font-bold text-indigo-750">৳{toBnNumber(cls.expected)}</td>
                              <td className="py-2 px-3.5 text-right bg-emerald-50/10 font-bold text-emerald-750">৳{toBnNumber(cls.collected)}</td>
                              <td className="py-2 px-3.5 text-right bg-rose-50/10 font-bold text-rose-750">৳{toBnNumber(cls.due)}</td>
                              <td className="py-2 px-3.5 text-center">
                                <span className={`px-2 py-0.5 rounded-full text-[9px] font-black ${
                                  collectPercent >= 80 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                                  collectPercent >= 40 ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                                  'bg-rose-50 text-rose-700 border border-rose-200'
                                }`}>
                                  {toBnNumber(collectPercent)}%
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                        {/* Grand Total Row */}
                        <tr className="bg-slate-900 text-white font-black text-xs border-t-2 border-slate-700">
                          <td className="py-3 px-3.5 uppercase font-bold text-amber-400">সর্বমোট হিসাব (Grand Total)</td>
                          <td className="py-3 px-3.5 text-center text-amber-400">{toBnNumber(classesStats.grandStudents)} জন</td>
                          <td className="py-3 px-3.5 text-right text-slate-400">—</td>
                          <td className="py-3 px-3.5 text-right text-indigo-300">৳{toBnNumber(classesStats.grandExpected)}</td>
                          <td className="py-3 px-3.5 text-right text-emerald-400">৳{toBnNumber(classesStats.grandCollected)}</td>
                          <td className="py-3 px-3.5 text-right text-rose-400">৳{toBnNumber(classesStats.grandDue)}</td>
                          <td className="py-3 px-3.5 text-center">
                            <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black">
                              {toBnNumber(classesStats.grandExpected > 0 ? Math.round((classesStats.grandCollected / classesStats.grandExpected) * 100) : 0)}%
                            </span>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* List Table */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 font-bold text-[11px] uppercase tracking-wider border-b border-slate-200">
                      <th className="py-3.5 px-4 text-center w-14">রোল</th>
                      <th className="py-3.5 px-4">শিক্ষার্থীর নাম</th>
                      <th className="py-3.5 px-4">শ্রেণি</th>
                      <th className="py-3.5 px-4 text-right">নির্ধারিত বেতন</th>
                      <th className="py-3.5 px-4 text-center">{getMonthName(selectedMonth)} মাসের অবস্থা</th>
                      <th className="py-3.5 px-4 text-center w-28">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
                    {studentPaymentsEnriched.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center py-10 text-slate-400 font-bold">
                          কোনো শিক্ষার্থীর রেকর্ড খুঁজে পাওয়া যায়নি।
                        </td>
                      </tr>
                    ) : (
                      studentPaymentsEnriched.map((student) => (
                        <tr key={student.id} className="hover:bg-slate-50/50 transition">
                          <td className="py-3 px-4 text-center font-bold text-slate-500">{toBnNumber(student.roll)}</td>
                          <td className="py-3 px-4">
                            <div className="flex flex-col">
                              <span className="font-extrabold text-slate-800">{student.name}</span>
                              <span className="text-[9px] text-slate-400 font-mono">ID: {student.id}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold border border-slate-200">
                              {student.classNameBn}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex flex-col items-end">
                              <span className="font-black text-slate-800">৳{toBnNumber(student.actualFee)}</span>
                              {student.hasCustomFee && (
                                <span className="text-[9px] text-amber-600 font-bold bg-amber-50 px-1 py-0.5 rounded border border-amber-200/50">
                                  ছাড়কৃত (পূর্বে ৳{toBnNumber(student.baseClassFee)})
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center">
                            {student.isPaidThisMonth ? (
                              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold inline-flex items-center gap-1 shadow-2xs">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> পরিশোধিত
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold inline-flex items-center gap-1 shadow-2xs">
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span> বকেয়া রয়েছে
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {student.isPaidThisMonth ? (
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReceiptModalStudent(student);
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg text-[10px] font-black bg-indigo-50 hover:bg-indigo-100 text-indigo-600 border border-indigo-200 cursor-pointer transition active:scale-95 flex items-center gap-1 shadow-2xs"
                                >
                                  🧾 রশিদ/ভাউচার
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleMonthlyPayment(student.id, selectedMonth)}
                                  className="px-2 py-1.5 rounded-lg text-[10px] font-black bg-rose-50 hover:bg-rose-100 text-rose-500 border border-rose-200 cursor-pointer transition active:scale-95 flex items-center gap-0.5"
                                  title="বকেয়া লিখুন"
                                >
                                  ❌ বকেয়া
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setPaymentModalStudent(student);
                                  setPaymentAmountInput(student.actualFee);
                                  setPaymentDateInput(new Date().toISOString().split('T')[0]);
                                  setPaymentNotesInput('');
                                }}
                                className="px-3 py-1.5 rounded-lg text-[10px] font-black cursor-pointer transition active:scale-95 border bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-400 shadow-xs flex items-center gap-1 mx-auto"
                              >
                                ৳ পরিশোধ লিখুন
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ======================= SUB-TAB 2: CLASS TUITION FEES CONFIGURATION ======================= */}
        {activeSubTab === 'class_fees' && (
          <div className="flex flex-col gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div>
              <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
                <Settings className="w-4 h-4 text-amber-500" /> শ্রেণির বেতন নির্ধারণ (Class Standard Tuition Fees)
              </h3>
              <p className="text-[11px] text-slate-500 font-medium">এখানে প্রতিটি শ্রেণির সাধারণ মাসিক বেতন পরিবর্তন করা যাবে। পরিবর্তিত বেতন পরবর্তী সকল হিসাবের মূল ভিত্তি হিসেবে ব্যবহৃত হবে।</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
              {classesFeesList.map((cls) => {
                const isEditing = editingClassId === cls.id;
                return (
                  <div key={cls.id} className="border border-slate-200 hover:border-amber-400 transition p-4 rounded-xl flex flex-col justify-between bg-slate-50">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-black text-slate-800 text-xs sm:text-sm">{cls.name}</h4>
                        <span className="text-[10px] font-bold text-slate-400">{cls.banglaName}</span>
                      </div>
                      <span className="bg-amber-100 text-amber-700 font-black text-[10px] px-2 py-0.5 rounded border border-amber-200">
                        ৳{toBnNumber(cls.fee)}
                      </span>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between">
                      {isEditing ? (
                        <div className="flex items-center gap-1 w-full">
                          <input
                            type="number"
                            value={editingClassFee}
                            onChange={(e) => setEditingClassFee(parseInt(e.target.value) || 0)}
                            className="w-20 bg-white border border-slate-300 rounded px-2 py-1 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-amber-500"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveClassFee(cls.id, editingClassFee)}
                            className="p-1 bg-emerald-500 hover:bg-emerald-600 text-white rounded cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingClassId(null)}
                            className="p-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <span className="text-[10px] font-bold text-slate-500">নির্ধারিত সাধারণ বেতন: ৳{toBnNumber(cls.fee)}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingClassId(cls.id);
                              setEditingClassFee(cls.fee);
                            }}
                            className="text-[10px] font-black text-indigo-600 hover:text-indigo-800 cursor-pointer transition active:scale-95 bg-white border border-indigo-200 px-2.5 py-1 rounded-md shadow-2xs"
                          >
                            ✏️ সংশোধন
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ======================= SUB-TAB 3: STUDENT WAIVERS & CUSTOM FEES ======================= */}
        {activeSubTab === 'student_waivers' && (
          <div className="flex flex-col gap-4">
            <div className="bg-white p-4 border border-slate-200 rounded-2xl shadow-xs">
              <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500" /> বিশেষ শিক্ষার্থীর কাস্টম বেতন ও ছাড় (Student Tuition Exemptions)
              </h3>
              <p className="text-[11px] text-slate-500 font-medium">কোনো শিক্ষার্থীর আর্থিক অসচ্ছলতা, এতিম কোটা, মেধা কোটা বা অন্য কোনো সমস্যা থাকলে এখানে তার বেতন কমিয়ে কাস্টম ফি নির্ধারণ করতে পারেন।</p>

              {/* Quick Search */}
              <div className="mt-3 relative max-w-md">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="বেতন ছাড় দিতে শিক্ষার্থীর নাম বা রোল খুঁজুন..."
                  value={paySearchQuery}
                  onChange={(e) => setPaySearchQuery(e.target.value)}
                  className="w-full bg-white border border-slate-200 text-xs pl-8 pr-3 py-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-bold shadow-2xs"
                />
              </div>
            </div>

            {/* List with Waiver Setup */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Left Student selection list */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 text-xs font-bold text-slate-600">
                  শিক্ষার্থী তালিকা
                </div>
                <div className="divide-y divide-slate-100 max-h-[350px] overflow-y-auto">
                  {studentPaymentsEnriched.slice(0, 8).map((student) => {
                    return (
                      <div key={student.id} className="p-3 hover:bg-slate-50 transition flex items-center justify-between">
                        <div>
                          <p className="font-black text-slate-800 text-xs">{student.name}</p>
                          <div className="flex items-center gap-2 mt-0.5 text-[9px] text-slate-400 font-bold">
                            <span>শ্রেণি: {student.classNameBn}</span>
                            <span>রোল: {toBnNumber(student.roll)}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="text-right">
                            <p className="text-xs font-black text-slate-700">৳{toBnNumber(student.actualFee)}</p>
                            <p className="text-[8px] font-bold text-slate-400">শ্রেণি নির্ধারিত: ৳{toBnNumber(student.baseClassFee)}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedWaiverStudent(student);
                              setCustomFeeInput(student.actualFee.toString());
                              setCustomFeeReason(student.hasCustomFee ? 'সংশোধন' : 'অসচ্ছলতা');
                            }}
                            className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-black px-2.5 py-1.5 rounded-lg border border-indigo-200 cursor-pointer transition active:scale-95 shadow-2xs"
                          >
                            {student.hasCustomFee ? '⚙️ কাস্টম ফি পরিবর্তন' : '➕ ছাড় যোগ করুন'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {studentPaymentsEnriched.length > 8 && (
                    <p className="text-[10px] text-center text-slate-400 font-semibold p-2">
                      উপরের সার্চ বক্সটি ব্যবহার করে আরও শিক্ষার্থী খুঁজুন।
                    </p>
                  )}
                </div>
              </div>

              {/* Right Side: Setup Waiver detail / list of existing waivers */}
              <div className="flex flex-col gap-4">
                {/* Save Waiver Form */}
                {selectedWaiverStudent ? (
                  <form onSubmit={handleSaveStudentWaiver} className="bg-gradient-to-br from-amber-500/[0.04] to-amber-600/[0.02] border border-amber-300 rounded-2xl p-4 flex flex-col gap-3.5 shadow-sm">
                    <h4 className="font-black text-xs text-amber-800 flex items-center gap-1.5">
                      <GraduationCap className="w-4 h-4 text-amber-600" />
                      {selectedWaiverStudent.name}-এর জন্য বিশেষ ছাড় নির্ধারণ
                    </h4>
                    <p className="text-[10px] text-slate-500 font-bold leading-tight">
                      শ্রেণি: {CLASSES_METADATA.find(c => c.id === selectedWaiverStudent.classId)?.banglaName || selectedWaiverStudent.classId} | রোল: {toBnNumber(selectedWaiverStudent.roll)}
                    </p>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">স্বাভাবিক বেতন (টাকা)</label>
                        <input
                          type="text"
                          value={tuitionFees[selectedWaiverStudent.classId || 'class1'] || 500}
                          disabled
                          className="w-full bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-500 cursor-not-allowed"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold text-slate-600 uppercase mb-1">কাস্টম/ছাড়কৃত নতুন বেতন</label>
                        <input
                          type="number"
                          placeholder="যেমন: ৩০০"
                          required
                          value={customFeeInput}
                          onChange={(e) => setCustomFeeInput(e.target.value)}
                          className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-black text-slate-800 focus:ring-1 focus:ring-amber-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold text-slate-600 uppercase mb-1">ছাড় দেওয়ার কারণ/বিবরণ</label>
                      <input
                        type="text"
                        placeholder="যেমন: অতি অসচ্ছল পরিবার, এতিম কোটা..."
                        required
                        value={customFeeReason}
                        onChange={(e) => setCustomFeeReason(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none"
                      />
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedWaiverStudent(null)}
                        className="flex-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-extrabold text-[11px] py-2 rounded-lg cursor-pointer"
                      >
                        বাতিল
                      </button>
                      <button
                        type="submit"
                        className="flex-1 bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-[11px] py-2 rounded-lg cursor-pointer"
                      >
                        সংরক্ষণ করুন
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between flex-1 shadow-xs">
                    <div>
                      <h4 className="font-extrabold text-xs text-slate-500 uppercase tracking-wider mb-2">বর্তমানে ছাড়প্রাপ্ত শিক্ষার্থীদের তালিকা:</h4>
                      <div className="divide-y divide-slate-100 overflow-y-auto max-h-[220px]">
                        {Object.keys(studentCustomFees).length === 0 ? (
                          <p className="text-xs text-slate-400 font-bold py-4 text-center">বর্তমানে কোনো শিক্ষার্থীর বিশেষ ছাড় দেওয়া হয়নি।</p>
                        ) : (
                          Object.keys(studentCustomFees).map((id) => {
                            const stu = students.find(s => s.id === id);
                            const baseFee = stu ? (tuitionFees[stu.classId || 'class1'] || 500) : 500;
                            const customFee = studentCustomFees[id];
                            const discount = baseFee - customFee;
                            if (!stu) return null;
                            return (
                              <div key={id} className="py-2 flex justify-between items-center text-xs">
                                <div>
                                  <p className="font-bold text-slate-800">{stu.name}</p>
                                  <p className="text-[9px] text-slate-400 font-bold">শ্রেণি: {CLASSES_METADATA.find(c => c.id === stu.classId)?.banglaName || stu.classId} | রোল: {toBnNumber(stu.roll)}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                  <div className="text-right">
                                    <p className="font-black text-rose-600">৳{toBnNumber(customFee)}</p>
                                    <p className="text-[9px] font-bold text-slate-400">ছাড়: ৳{toBnNumber(discount)}</p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveStudentWaiver(id)}
                                    className="p-1 bg-rose-50 text-rose-600 border border-rose-100 hover:bg-rose-100 rounded transition cursor-pointer active:scale-95"
                                    title="ছাড় বাতিল করুন"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ======================= SUB-TAB 4: DUE PAYMENT NOTICES & ALERTS ======================= */}
        {activeSubTab === 'due_notice' && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
              <div>
                <h3 className="font-extrabold text-sm text-slate-800">বকেয়া বেতনের জন্য অভিভাবককে নোটিশ ({getMonthName(selectedMonth)} মাস)</h3>
                <p className="text-[11px] text-slate-500 font-medium">যাদের {getMonthName(selectedMonth)} মাসের বেতন পরিশোধ করা হয়নি তাদের তালিকা নিচে দেওয়া হলো।</p>
              </div>
              <div className="flex gap-2">
                <select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="bg-white border border-slate-200 text-xs font-bold rounded-xl px-3 py-1.5 focus:outline-none cursor-pointer"
                >
                  <option value="all">সকল শ্রেণি</option>
                  {CLASSES_METADATA.map(c => (
                    <option key={c.id} value={c.id}>{c.banglaName}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {duePaymentsList.length === 0 ? (
                <div className="md:col-span-2 text-center py-10 bg-white border border-slate-200 rounded-2xl shadow-xs">
                  <p className="text-sm font-bold text-slate-400">🎉 অসাধারন! সকল শিক্ষার্থীর {getMonthName(selectedMonth)} মাসের বেতন পরিশোধ করা হয়েছে।</p>
                </div>
              ) : (
                duePaymentsList.map((stu) => (
                  <div key={stu.id} className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between hover:border-amber-400 transition shadow-xs">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm">{stu.name}</h4>
                        <div className="flex gap-2 items-center mt-1 text-[10px] text-slate-500 font-bold">
                          <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200">{stu.classNameBn}</span>
                          <span>রোল: {toBnNumber(stu.roll)}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="bg-rose-50 text-rose-700 text-[10px] font-black border border-rose-200 px-2.5 py-0.5 rounded-full">
                          বকেয়া: ৳{toBnNumber(stu.fee)}
                        </span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center mt-4 pt-3 border-t border-slate-100">
                      <div className="flex items-center gap-1.5 text-slate-500 text-[10px] font-bold">
                        <Phone className="w-3 h-3 text-slate-400" />
                        <span>অভিভাবক: {toBnNumber(stu.phone || '০১৭০০০০০০০০')}</span>
                      </div>
                      
                      <button
                        type="button"
                        onClick={() => openDueNoticeModal(stu)}
                        className="bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-black px-3 py-1.5 rounded-lg transition active:scale-95 shadow-xs flex items-center gap-1 cursor-pointer"
                      >
                        <MessageSquare className="w-3 h-3" />
                        <span>বকেয়া নোটিশ পাঠান</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ======================= SUB-TAB 5: ABSENTEES TODAY ======================= */}
        {activeSubTab === 'absentees' && (
          <div className="flex flex-col gap-4">
            <div>
              <h3 className="font-extrabold text-sm text-slate-800">আজকের অনুপস্থিত ছাত্র-ছাত্রীদের তালিকা ({formatBengaliDate(selectedDate)})</h3>
              <p className="text-[11px] text-slate-500 font-medium">আজকের দিনে যারা অনুপস্থিত বা যাদের অভিভাবক ছুটি মঞ্জুরের আবেদন করেননি।</p>
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 font-bold text-[11px] border-b border-slate-200">
                    <th className="py-3 px-4">শিক্ষার্থীর নাম</th>
                    <th className="py-3 px-4">শ্রেণি</th>
                    <th className="py-3 px-4 text-center">রোল</th>
                    <th className="py-3 px-4">অভিভাবকের মোবাইল নম্বর</th>
                    <th className="py-3 px-4 text-center">স্ট্যাটাস</th>
                    <th className="py-3 px-4 text-center">যোগাযোগ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
                  {absenteesToday.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-10 text-slate-400 font-bold">
                        🎉 চমৎকার! আজকের দিনে কোনো শিক্ষার্থী অনুপস্থিত নেই।
                      </td>
                    </tr>
                  ) : (
                    absenteesToday.map((r, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50">
                        <td className="py-3 px-4 font-bold text-slate-800">{r.name}</td>
                        <td className="py-3 px-4">{r.classNameBn}</td>
                        <td className="py-3 px-4 text-center font-bold text-slate-500">{toBnNumber(r.roll)}</td>
                        <td className="py-3 px-4 font-mono font-bold text-slate-600">{toBnNumber(r.phone)}</td>
                        <td className="py-3 px-4 text-center">
                          <span className="bg-rose-100 text-rose-700 px-2.5 py-0.5 rounded border border-rose-200 text-[9px] font-black">
                            ❌ অনুপস্থিত
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <a
                              href={`tel:${r.phone}`}
                              className="bg-slate-100 hover:bg-emerald-500 hover:text-white text-slate-600 p-1.5 rounded-lg border border-slate-200 transition active:scale-95"
                              title="সরাসরি ফোন কল করুন"
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </a>
                            <button
                              type="button"
                              onClick={() => {
                                setSmsOverlayStudent({ id: r.id, name: r.name, phone: r.phone, fee: 0, monthName: getMonthName(selectedMonth) });
                                setSmsTemplateText(
                                  `প্রিয় অভিভাবক, আপনার সন্তান ${r.name} (রোল: ${toBnNumber(r.roll)}) আজ অত্র বিদ্যালয়ে অনুপস্থিত রয়েছে। অনুপস্থিতির কারণ জানাতে দয়া করে যোগাযোগ করুন। ধন্যবাদ।`
                                );
                              }}
                              className="bg-slate-100 hover:bg-indigo-500 hover:text-white text-slate-600 p-1.5 rounded-lg border border-slate-200 transition active:scale-95"
                              title="অনুপস্থিতি নোটিশ"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ======================= SUB-TAB 6: POOR LESSON PERFORMERS TODAY ======================= */}
        {activeSubTab === 'poor_lessons' && (
          <div className="flex flex-col gap-4">
            <div>
              <h3 className="font-extrabold text-sm text-slate-800">আজকের পড়া পারেনি যারা ({formatBengaliDate(selectedDate)})</h3>
              <p className="text-[11px] text-slate-500 font-medium">আজকের পড়া রিপোর্টে শিক্ষকদের দ্বারা "পারেনি" হিসেবে চিহ্নিত শিক্ষার্থী সমূহ।</p>
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 font-bold text-[11px] border-b border-slate-200">
                    <th className="py-3 px-4">শিক্ষার্থীর নাম</th>
                    <th className="py-3 px-4">শ্রেণি</th>
                    <th className="py-3 px-4 text-center">রোল</th>
                    <th className="py-3 px-4">অভিভাবকের মোবাইল</th>
                    <th className="py-3 px-4 text-center">রিপোর্ট অবস্থা</th>
                    <th className="py-3 px-4 text-center">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
                  {poorPerformersToday.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-10 text-slate-400 font-bold">
                        🎉 অভিনন্দন! আজ সকলেই বাড়ির পড়া ও পড়া রিপোর্টে সন্তোষজনক পারফর্ম করেছে।
                      </td>
                    </tr>
                  ) : (
                    poorPerformersToday.map((stu, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50">
                        <td className="py-3 px-4 font-bold text-slate-800">{stu.name}</td>
                        <td className="py-3 px-4">{stu.classNameBn}</td>
                        <td className="py-3 px-4 text-center font-bold text-slate-500">{toBnNumber(stu.roll)}</td>
                        <td className="py-3 px-4 font-mono font-bold text-slate-600">{toBnNumber(stu.phone)}</td>
                        <td className="py-3 px-4 text-center">
                          <span className="bg-amber-100 text-amber-700 px-2.5 py-0.5 rounded border border-amber-200 text-[9px] font-black uppercase">
                            ⚠️ পড়া পারেনি
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              setSmsOverlayStudent({ id: stu.id, name: stu.name, phone: stu.phone, fee: 0, monthName: getMonthName(selectedMonth) });
                              setSmsTemplateText(
                                `সম্মানিত অভিভাবক, আজ ক্লাস টেস্টে/পড়া রিপোর্টে আপনার সন্তান ${stu.name} পড়া দিতে অসমর্থ হয়েছে। অনুগ্রহ করে বাড়িতে তার পড়াশোনায় বিশেষ নজর দিন। ধন্যবাদ।`
                              );
                            }}
                            className="bg-indigo-50 hover:bg-indigo-600 hover:text-white border border-indigo-200 text-indigo-700 text-[10px] font-black px-2.5 py-1 rounded-lg cursor-pointer transition active:scale-95 shadow-xs"
                          >
                            অভিভাবককে সতর্ক করুন
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ======================= SUB-TAB 7: PRINCIPAL NOTICEBOARD (CIRCULARS) ======================= */}
        {activeSubTab === 'notices' && (
          <div className="flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-extrabold text-sm text-slate-800">প্রধান শিক্ষকের জরুরি নোটিশ বোর্ড</h3>
                <p className="text-[11px] text-slate-500 font-medium">এখানে প্রকাশিত নোটিশসমূহ অভিভাবক ভিউতেও সরাসরি দৃশ্যমান হবে।</p>
              </div>

              <button
                type="button"
                onClick={() => setIsAddingNotice(!isAddingNotice)}
                className="bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs px-3.5 py-2 rounded-xl transition active:scale-95 shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                {isAddingNotice ? (
                  <>
                    <X className="w-4 h-4" />
                    <span>বন্ধ করুন</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    <span>নতুন নোটিশ লিখুন</span>
                  </>
                )}
              </button>
            </div>

            {/* Create New Notice Panel */}
            <AnimatePresence>
              {isAddingNotice && (
                <motion.form
                  onSubmit={handleAddNotice}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="bg-amber-500/5 border border-amber-500/15 rounded-2xl p-4 flex flex-col gap-3.5 overflow-hidden"
                >
                  <h4 className="font-bold text-xs text-amber-700 flex items-center gap-1">👑 নোটিশ পাবলিশিং প্যানেল</h4>
                  <div className="grid grid-cols-1 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">নোটিশের শিরোনাম</label>
                      <input
                        type="text"
                        placeholder="যেমন: পবিত্র ঈদের ছুটির নোটিশ..."
                        value={newNoticeTitle}
                        onChange={(e) => setNewNoticeTitle(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">বিস্তারিত বিবরণ</label>
                      <textarea
                        rows={3}
                        placeholder="নোটিশের মূল বক্তব্য বিস্তারিতভাবে লিখুন..."
                        value={newNoticeContent}
                        onChange={(e) => setNewNoticeContent(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                        required
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="self-end bg-gradient-to-r from-amber-600 to-amber-500 hover:opacity-95 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl transition active:scale-95 shadow-lg flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>নোটিশ পাবলিশ করুন</span>
                  </button>
                </motion.form>
              )}
            </AnimatePresence>

            {/* List of Notices */}
            <div className="space-y-3.5">
              {(settings.principalNotices || []).length === 0 ? (
                <div className="text-center py-10 bg-white border border-slate-200 rounded-2xl">
                  <p className="text-sm font-bold text-slate-400">কোনো প্রকাশিত নোটিশ নেই।</p>
                </div>
              ) : (
                (settings.principalNotices || []).map((notice) => (
                  <div key={notice.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs relative overflow-hidden group hover:border-amber-400 transition">
                    <div className="absolute top-0 right-0 p-1.5 bg-amber-500 text-white text-[8px] font-bold uppercase tracking-tight rounded-bl-lg">
                      Circular Board
                    </div>
                    
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <h4 className="font-extrabold text-base text-slate-800 mb-1 flex items-center gap-1.5">
                          <Megaphone className="w-4 h-4 text-amber-500" />
                          {notice.title}
                        </h4>
                        <div className="flex items-center gap-2 text-[10px] text-slate-400 font-bold mb-3.5">
                          <Clock className="w-3 h-3" />
                          <span>প্রকাশিত তারিখ: {formatBengaliDate(notice.date)}</span>
                          <span>•</span>
                          <span>লেখক: {notice.author}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteNotice(notice.id)}
                        className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-500 border border-rose-100 transition cursor-pointer active:scale-95"
                        title="নোটিশ ডিলিট করুন"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="text-xs leading-relaxed text-slate-600 font-medium whitespace-pre-line bg-slate-50 p-3 rounded-xl border border-slate-100">
                      {notice.content}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ======================= SUB-TAB 8: SECURITY SETTINGS ======================= */}
        {activeSubTab === 'security' && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 shadow-xs max-w-xl mx-auto flex flex-col gap-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 border border-indigo-100">
                <Key className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-800">প্রিন্সিপাল অ্যাক্সেস পিন কোড পরিবর্তন</h3>
                <p className="text-[11px] text-slate-400 font-bold">এখানে আপনার গোপন প্রিন্সিপাল প্যানেল পিন কোড পরিবর্তন করুন</p>
              </div>
            </div>

            <form onSubmit={handleUpdatePin} className="space-y-4 text-xs">
              {changePinError && (
                <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-rose-600 font-bold">
                  ⚠️ {changePinError}
                </div>
              )}
              {changePinSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-emerald-600 font-black">
                  ✅ {changePinSuccess}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="font-extrabold text-slate-600">বর্তমান পিন কোড (Current PIN)</label>
                <input
                  type="password"
                  maxLength={4}
                  placeholder="••••"
                  value={oldPinInput}
                  onChange={(e) => setOldPinInput(e.target.value.replace(/\D/g, ''))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none font-mono text-center text-base tracking-widest font-black"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-extrabold text-slate-600">নতুন ৪-সংখ্যার পিন কোড (New 4-Digit PIN)</label>
                <input
                  type="password"
                  maxLength={4}
                  placeholder="••••"
                  value={newPinInput}
                  onChange={(e) => setNewPinInput(e.target.value.replace(/\D/g, ''))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none font-mono text-center text-base tracking-widest font-black"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-extrabold text-slate-600">নতুন পিন কোড নিশ্চিত করুন (Confirm New PIN)</label>
                <input
                  type="password"
                  maxLength={4}
                  placeholder="••••"
                  value={confirmPinInput}
                  onChange={(e) => setConfirmPinInput(e.target.value.replace(/\D/g, ''))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none font-mono text-center text-base tracking-widest font-black"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full bg-gradient-to-r from-amber-600 to-amber-500 hover:opacity-95 text-white font-black text-xs py-3.5 rounded-xl cursor-pointer transition active:scale-95 shadow-md flex items-center justify-center gap-1.5"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>পিন কোড আপডেট করুন</span>
              </button>
            </form>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <div className="text-[10px] text-slate-500 font-bold leading-relaxed">
                <p className="text-slate-700 font-extrabold mb-0.5">নিরাপত্তা সতর্কতা:</p>
                <p>প্রধান শিক্ষকের এই ড্যাশবোর্ডে বেতন খতিয়ান, মওকুফ ও নোটিশ প্রকাশের ক্ষমতা সংরক্ষিত থাকে। অননুমোদিত ব্যবহার রোধ করতে আপনার পিন কোডটি অন্য কারো সাথে শেয়ার করবেননা।</p>
                <p className="mt-1 text-slate-400 font-medium font-mono text-xs">ডিফল্ট পিন কোড: <span className="font-mono font-black text-slate-650 text-indigo-600">7788</span></p>
              </div>
            </div>
          </div>
        )}

        {/* ======================= SUB-TAB: ADMISSION FEES TRACKER ======================= */}
        {activeSubTab === 'admission_fees' && (
          <div className="space-y-6">
            {/* 1. Admission Statistics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                  🎓 মোট ভর্তিযোগ্য শিক্ষার্থী
                </span>
                <div className="mt-3">
                  <p className="text-xl sm:text-2xl font-black text-slate-800">
                    {toBnNumber(students.length)} <span className="text-xs font-bold text-slate-400">জন</span>
                  </p>
                  <p className="text-[9px] text-slate-500 font-bold mt-0.5">
                    ভর্তি সম্পন্ন: {toBnNumber(admissionStats.admittedCount)} জন
                  </p>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                  💰 মোট প্রত্যাশিত ভর্তি ফি
                </span>
                <div className="mt-3">
                  <p className="text-xl sm:text-2xl font-black text-indigo-600">
                    ৳{toBnNumber(admissionStats.totalExpected)}
                  </p>
                  <p className="text-[9px] text-slate-500 font-bold mt-0.5">
                    শ্রেণিভিত্তিক মোট ফি লক্ষ্যমাত্রা
                  </p>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5 text-emerald-600">
                  ✅ মোট সংগৃহীত ভর্তি ফি
                </span>
                <div className="mt-3">
                  <p className="text-xl sm:text-2xl font-black text-emerald-600">
                    ৳{toBnNumber(admissionStats.totalCollected)}
                  </p>
                  <p className="text-[9px] text-slate-500 font-bold mt-0.5">
                    মোট সংগৃহীত পেমেন্ট
                  </p>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5 text-rose-600">
                  🚨 মোট বকেয়া ভর্তি ফি
                </span>
                <div className="mt-3">
                  <p className="text-xl sm:text-2xl font-black text-rose-600">
                    ৳{toBnNumber(admissionStats.totalPending)}
                  </p>
                  <p className="text-[9px] text-slate-500 font-bold mt-0.5">
                    এখনও বকেয়া রয়েছে
                  </p>
                </div>
              </div>
            </div>

            {/* 2. Class-wise Admission Fees Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column: Set Standard Fees */}
              <div className="lg:col-span-1 bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                    <span>🏫 শ্রেণির ভর্তি ফি নির্ধারণ</span>
                  </h4>
                  <span className="text-[10px] text-slate-400 font-bold">এডিট করতে ক্লিক করুন</span>
                </div>

                <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                  {CLASSES_METADATA.map((c) => {
                    const stdFee = admissionFees[c.id] || 0;
                    const isEditing = editingAdmissionClassId === c.id;

                    return (
                      <div
                        key={c.id}
                        className="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition"
                      >
                        <div>
                          <p className="text-xs font-extrabold text-slate-800">{c.banglaName}</p>
                          <p className="text-[9px] text-slate-400 uppercase font-bold font-mono">{c.name}</p>
                        </div>

                        {isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              value={editingAdmissionClassFee}
                              onChange={(e) => setEditingAdmissionClassFee(Math.max(0, parseInt(e.target.value) || 0))}
                              className="w-16 px-2 py-1 border border-slate-300 rounded-md text-xs font-bold text-center bg-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveAdmissionClassFee(c.id, editingAdmissionClassFee)}
                              className="px-2 py-1 bg-emerald-500 text-white rounded-md text-[10px] font-black cursor-pointer hover:bg-emerald-600 transition"
                            >
                              টিক
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingAdmissionClassId(null)}
                              className="px-2 py-1 bg-slate-200 text-slate-750 rounded-md text-[10px] font-black cursor-pointer hover:bg-slate-300 transition"
                            >
                              বন্ধ
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAdmissionClassId(c.id);
                              setEditingAdmissionClassFee(stdFee);
                            }}
                            className="bg-white border border-slate-200 hover:border-slate-300 text-slate-800 font-black text-xs px-2.5 py-1 rounded-lg transition active:scale-95 shadow-2xs hover:bg-slate-100 cursor-pointer flex items-center gap-1 font-mono"
                          >
                            ৳{toBnNumber(stdFee)}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Class-wise Summary Table */}
              <div className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-3.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                    <span>📊 ক্লাস ভিত্তিক ভর্তি হিসাব সারসংক্ষেপ</span>
                  </h4>
                  <div className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-lg px-2.5 py-1 font-bold">
                    সরাসরি লাইভ হিসাব
                  </div>
                </div>

                <div className="overflow-x-auto border border-slate-100 rounded-2xl">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 font-bold text-[10px] uppercase tracking-wider border-b border-slate-100 text-center">
                        <th className="py-2.5 px-3 text-left">শ্রেণি</th>
                        <th className="py-2.5 px-3">ভর্তি ফি</th>
                        <th className="py-2.5 px-3">শিক্ষার্থী সংখ্যা</th>
                        <th className="py-2.5 px-3">মোট লক্ষ্যমাত্রা</th>
                        <th className="py-2.5 px-3">সংগৃহীত ফি</th>
                        <th className="py-2.5 px-3 text-right">বকেয়া ফি</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-[11px] font-semibold text-slate-700">
                      {classAdmissionStats.map((cs) => {
                        return (
                          <tr key={cs.classId} className="hover:bg-slate-50/50 transition text-center">
                            <td className="py-2.5 px-3 text-left font-extrabold text-slate-800">
                              {cs.classNameBn}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-slate-500">
                              ৳{toBnNumber(cs.stdFee)}
                            </td>
                            <td className="py-2.5 px-3 font-bold text-slate-600">
                              {toBnNumber(cs.studentCount)} জন
                            </td>
                            <td className="py-2.5 px-3 font-extrabold text-slate-850">
                              ৳{toBnNumber(cs.expected)}
                            </td>
                            <td className="py-2.5 px-3 text-emerald-600 font-black">
                              ৳{toBnNumber(cs.collected)}
                            </td>
                            <td className={`py-2.5 px-3 text-right font-black ${cs.pending > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                              ৳{toBnNumber(cs.pending)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* 3. Student admission ledger & quick status editor */}
            <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                <div>
                  <h4 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                    <span>🧑‍🎓 শিক্ষার্থীর ভর্তি ফি খতিয়ান খাতা</span>
                  </h4>
                  <p className="text-[10px] text-slate-400 font-bold">এখানে প্রতিটি শিক্ষার্থীর ভর্তি পেমেন্ট রেকর্ড সংরক্ষণ ও পরিবর্তন করুন</p>
                </div>

                {/* Filters */}
                <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                  <select
                    value={admissionClassFilter}
                    onChange={(e) => setAdmissionClassFilter(e.target.value)}
                    className="bg-white border border-slate-200 text-xs font-bold rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer shadow-xs"
                  >
                    <option value="all">সকল শ্রেণি</option>
                    {CLASSES_METADATA.map(c => (
                      <option key={c.id} value={c.id}>{c.banglaName}</option>
                    ))}
                  </select>

                  <select
                    value={admissionStatusFilter}
                    onChange={(e) => setAdmissionStatusFilter(e.target.value)}
                    className="bg-white border border-slate-200 text-xs font-bold rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer shadow-xs"
                  >
                    <option value="all">সকল পেমেন্ট স্ট্যাটাস</option>
                    <option value="paid">পরিশোধিত</option>
                    <option value="partial">আংশিক</option>
                    <option value="unpaid">বকেয়া / অপেমেন্ট</option>
                  </select>

                  <div className="relative flex-1 sm:w-52">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="রোল বা নাম খুঁজুন..."
                      value={admissionSearchQuery}
                      onChange={(e) => setAdmissionSearchQuery(e.target.value)}
                      className="w-full bg-white border border-slate-200 text-xs pl-8 pr-3 py-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-bold shadow-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Student table list */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 font-bold text-[11px] uppercase tracking-wider border-b border-slate-200">
                        <th className="py-3 px-4 text-center w-14">রোল</th>
                        <th className="py-3 px-4">শিক্ষার্থীর নাম</th>
                        <th className="py-3 px-4">শ্রেণি</th>
                        <th className="py-3 px-4 text-right">নির্ধারিত ভর্তি ফি</th>
                        <th className="py-3 px-4 text-right">আদায়কৃত ভর্তি ফি</th>
                        <th className="py-3 px-4 text-center">পেমেন্ট অবস্থা</th>
                        <th className="py-3 px-4 text-center">তারিখ ও মন্তব্য</th>
                        <th className="py-3 px-4 text-center w-28">অ্যাকশন</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
                      {filteredAdmissionStudents.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="text-center py-10 text-slate-400 font-bold">
                            কোনো শিক্ষার্থীর ভর্তি রেকর্ড খুঁজে পাওয়া যায়নি।
                          </td>
                        </tr>
                      ) : (
                        filteredAdmissionStudents.map((student) => {
                          const classId = student.classId || 'class1';
                          const stdFee = admissionFees[classId] || 0;
                          const record = admissionPayments[student.id] || { status: 'unpaid', paidAmount: 0 };
                          
                          const classMeta = CLASSES_METADATA.find(c => c.id === student.classId);
                          const classNameBn = classMeta ? classMeta.banglaName : 'অন্যান্য';

                          return (
                            <tr key={student.id} className="hover:bg-slate-50/50 transition">
                              <td className="py-3 px-4 text-center font-bold text-slate-500">{toBnNumber(student.roll)}</td>
                              <td className="py-3 px-4">
                                <div className="flex flex-col">
                                  <span className="font-extrabold text-slate-800">{student.name}</span>
                                  <span className="text-[9px] text-slate-400 font-mono">ID: {student.id}</span>
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                <span className="bg-slate-100 text-slate-800 text-[9px] font-black px-2.5 py-1 rounded-lg border border-slate-200">
                                  {classNameBn}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right font-mono text-slate-500">৳{toBnNumber(stdFee)}</td>
                              <td className="py-3 px-4 text-right font-black text-slate-850">৳{toBnNumber(record.paidAmount)}</td>
                              <td className="py-3 px-4 text-center">
                                <span className={`px-2.5 py-1 rounded-full text-[10px] font-black border ${
                                  record.status === 'paid'
                                    ? 'bg-emerald-50 border-emerald-100 text-emerald-700'
                                    : record.status === 'partial'
                                    ? 'bg-amber-50 border-amber-100 text-amber-700'
                                    : 'bg-rose-50 border-rose-100 text-rose-700'
                                }`}>
                                  {record.status === 'paid' ? 'পরিশোধিত' : record.status === 'partial' ? 'আংশিক' : 'বকেয়া'}
                                </span>
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex flex-col text-center">
                                  {record.date ? (
                                    <span className="text-[10px] text-slate-500 font-bold">{formatBengaliDate(record.date)}</span>
                                  ) : (
                                    <span className="text-[10px] text-slate-300 font-bold">—</span>
                                  )}
                                  {record.notes ? (
                                    <span className="text-[9px] text-indigo-500 italic font-bold">{record.notes}</span>
                                  ) : null}
                                </div>
                              </td>
                              <td className="py-3 px-4 text-center">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedAdmissionStudent(student);
                                    setAdmissionPaidAmountInput(record.paidAmount?.toString() || stdFee.toString());
                                    setAdmissionStatusInput(record.status || 'paid');
                                    setAdmissionNotesInput(record.notes || '');
                                    setAdmissionDateInput(record.date || new Date().toISOString().split('T')[0]);
                                  }}
                                  className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-black text-[10px] px-2.5 py-1.5 rounded-lg border border-indigo-150 transition cursor-pointer active:scale-95 flex items-center justify-center gap-1 mx-auto"
                                >
                                  💸 পেমেন্ট আপডেট
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Quick Record Modal overlay */}
            <AnimatePresence>
              {selectedAdmissionStudent && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-[300]">
                  <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.95, opacity: 0 }}
                    className="bg-white border border-slate-200 rounded-3xl p-6 max-w-md w-full shadow-2xl relative flex flex-col gap-5 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedAdmissionStudent(null)}
                      className="absolute top-4 right-4 p-1.5 hover:bg-slate-100 rounded-full transition text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>

                    <div>
                      <span className="bg-indigo-100 text-indigo-800 text-[9px] font-black px-2.5 py-0.5 rounded-full inline-block mb-1.5 uppercase">
                        💸 ভর্তি পেমেন্ট এন্ট্রি ফর্ম
                      </span>
                      <h3 className="text-base font-black text-slate-800">
                        {selectedAdmissionStudent.name} <span className="text-xs font-semibold text-slate-400">(রোল: {toBnNumber(selectedAdmissionStudent.roll)})</span>
                      </h3>
                      <p className="text-[10px] text-slate-400 font-bold mt-1">
                        নির্ধারিত শ্রেণি: {(() => {
                          const meta = CLASSES_METADATA.find(c => c.id === selectedAdmissionStudent.classId);
                          return meta ? meta.banglaName : 'অন্যান্য';
                        })()} | ফি হার: ৳{toBnNumber(admissionFees[selectedAdmissionStudent.classId || 'class1'] || 0)}
                      </p>
                    </div>

                    <div className="space-y-4">
                      {/* Amount Input */}
                      <div className="space-y-1.5">
                        <label className="font-extrabold text-slate-600">আদায়কৃত ভর্তি ফি পরিমাণ (৳)</label>
                        <input
                          type="number"
                          value={admissionPaidAmountInput}
                          onChange={(e) => setAdmissionPaidAmountInput(e.target.value.replace(/\D/g, ''))}
                          placeholder="যেমন: ১৫০০"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none font-bold text-base text-center font-mono"
                        />
                      </div>

                      {/* Payment Status Dropdown */}
                      <div className="space-y-1.5">
                        <label className="font-extrabold text-slate-600">পেমেন্ট অবস্থা (Status)</label>
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { value: 'paid', label: 'পরিশোধিত', color: 'border-emerald-500 text-emerald-700 bg-emerald-50/50' },
                            { value: 'partial', label: 'আংশিক', color: 'border-amber-500 text-amber-700 bg-amber-50/50' },
                            { value: 'unpaid', label: 'বকেয়া', color: 'border-rose-500 text-rose-700 bg-rose-50/50' }
                          ].map((opt) => {
                            const isSel = admissionStatusInput === opt.value;
                            return (
                              <button
                                type="button"
                                key={opt.value}
                                onClick={() => setAdmissionStatusInput(opt.value as any)}
                                className={`py-2 rounded-xl border text-center font-black cursor-pointer transition text-xs ${
                                  isSel ? opt.color + ' border-2' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Payment Date */}
                      <div className="space-y-1.5">
                        <label className="font-extrabold text-slate-600">পেমেন্ট করার তারিখ</label>
                        <input
                          type="date"
                          value={admissionDateInput}
                          onChange={(e) => setAdmissionDateInput(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none font-bold text-center text-xs"
                        />
                      </div>

                      {/* Notes / Comments */}
                      <div className="space-y-1.5">
                        <label className="font-extrabold text-slate-600">বিশেষ মন্তব্য / ছাড়ের কারণ (Notes)</label>
                        <input
                          type="text"
                          value={admissionNotesInput}
                          onChange={(e) => setAdmissionNotesInput(e.target.value)}
                          placeholder="যেমন: ৩০০ টাকা ছাড় দেওয়া হয়েছে"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none font-bold text-xs"
                        />
                      </div>

                      {/* Action Button */}
                      <button
                        type="button"
                        onClick={() => handleSaveAdmissionPayment(
                          selectedAdmissionStudent.id,
                          parseInt(admissionPaidAmountInput) || 0,
                          admissionStatusInput,
                          admissionNotesInput,
                          admissionDateInput
                        )}
                        className="w-full bg-gradient-to-r from-amber-600 to-amber-500 hover:opacity-95 text-white font-black text-xs py-3.5 rounded-xl cursor-pointer transition active:scale-95 shadow-md flex items-center justify-center gap-1.5 mt-2"
                      >
                        💾 পেমেন্ট তথ্য সংরক্ষণ করুন
                      </button>
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Quick SMS Overlay Modal */}
      <AnimatePresence>
        {smsOverlayStudent && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-[300]">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border border-slate-200 rounded-3xl p-6 max-w-md w-full shadow-2xl relative"
            >
              <button
                type="button"
                onClick={() => setSmsOverlayStudent(null)}
                className="absolute top-4 right-4 p-1.5 hover:bg-slate-100 rounded-full transition text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <h4 className="font-black text-slate-800 text-base flex items-center gap-1.5 mb-2">
                <Send className="w-5 h-5 text-indigo-500" />
                অভিভাবককে নোটিশ প্রেষণ
              </h4>
              <p className="text-xs text-slate-500 font-bold mb-4">
                শিক্ষার্থী: <span className="text-slate-800 font-extrabold">{smsOverlayStudent.name}</span> • ফোন: <span className="text-indigo-600 font-mono font-black">{toBnNumber(smsOverlayStudent.phone)}</span>
              </p>

              <div className="bg-slate-950 text-slate-100 p-4 rounded-2xl font-mono text-xs leading-relaxed mb-4 relative shadow-inner">
                <div className="absolute top-2 right-3 text-[8px] uppercase font-bold tracking-widest text-slate-500">
                  SMS Preview
                </div>
                <p className="font-semibold text-indigo-200 whitespace-pre-wrap mt-2 select-all leading-relaxed">
                  {smsTemplateText}
                </p>
              </div>

              {smsStatus === 'success' ? (
                <div className="py-4 text-center bg-emerald-50 border border-emerald-100 rounded-xl mb-2">
                  <span className="text-xs font-black text-emerald-600 flex items-center justify-center gap-1">
                    ✅ নোটিশ সফলভাবে পাঠানো হয়েছে!
                  </span>
                </div>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSmsOverlayStudent(null)}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs py-3 rounded-xl cursor-pointer transition active:scale-95"
                  >
                    বাতিল
                  </button>
                  <button
                    type="button"
                    onClick={handleSendDueSms}
                    disabled={smsStatus === 'sending'}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs py-3 rounded-xl cursor-pointer transition active:scale-95 shadow-md flex items-center justify-center gap-1.5"
                  >
                    {smsStatus === 'sending' ? (
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>প্রেষণ করুন</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Monthly Custom Payment Modal */}
      <AnimatePresence>
        {paymentModalStudent && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-[300]">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border border-slate-200 rounded-3xl p-6 max-w-md w-full shadow-2xl relative flex flex-col gap-4"
            >
              <button
                type="button"
                onClick={() => setPaymentModalStudent(null)}
                className="absolute top-4 right-4 p-1.5 hover:bg-slate-100 rounded-full transition text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <h4 className="font-black text-slate-800 text-base flex items-center gap-1.5 border-b border-slate-100 pb-2">
                💵 মাসিক বেতন সংগ্রহ প্যানেল
              </h4>

              <div className="bg-slate-50 border border-slate-200 p-3 rounded-2xl text-xs font-semibold text-slate-700 flex flex-col gap-1">
                <p>শিক্ষার্থী: <span className="font-extrabold text-slate-900">{paymentModalStudent.name}</span></p>
                <p>শ্রেণি: <span className="text-indigo-600 font-extrabold">{paymentModalStudent.classNameBn}</span> • রোল: <span className="text-slate-950 font-black">{toBnNumber(paymentModalStudent.roll)}</span></p>
                <p>নির্ধারিত মাসিক বেতন: <span className="text-emerald-600 font-black">৳{toBnNumber(paymentModalStudent.actualFee)}</span></p>
                <p>মাস: <span className="text-amber-600 font-black">{getMonthName(selectedMonth)} মাস</span></p>
              </div>

              {/* Payment Amount Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-slate-600">আদায়কৃত টাকার পরিমাণ (৳)</label>
                <input
                  type="number"
                  value={paymentAmountInput}
                  onChange={(e) => setPaymentAmountInput(parseInt(e.target.value) || 0)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none font-bold text-slate-800 text-sm"
                  required
                />
              </div>

              {/* Payment Date Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-slate-600">বেতন প্রদানের তারিখ</label>
                <input
                  type="date"
                  value={paymentDateInput}
                  onChange={(e) => setPaymentDateInput(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none font-bold text-slate-800 text-sm"
                  required
                />
              </div>

              {/* Remarks Notes */}
              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-slate-600">বিশেষ মন্তব্য / নোট (ঐচ্ছিক)</label>
                <input
                  type="text"
                  placeholder="যেমন: অভিভাবক নিজে এসে দিয়েছেন..."
                  value={paymentNotesInput}
                  onChange={(e) => setPaymentNotesInput(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none font-semibold text-slate-800 text-xs"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPaymentModalStudent(null)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs py-3 rounded-xl cursor-pointer transition active:scale-95"
                >
                  বাতিল
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveMonthlyPayment(
                    paymentModalStudent.id,
                    selectedMonth,
                    paymentAmountInput,
                    paymentDateInput,
                    paymentNotesInput
                  )}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-3 rounded-xl cursor-pointer transition active:scale-95 shadow-md flex items-center justify-center gap-1.5"
                >
                  💾 সংরক্ষণ করুন
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Printable Money Receipt / Voucher Modal */}
      <AnimatePresence>
        {receiptModalStudent && (
          <div id="print-receipt-modal-backdrop" className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-[300] overflow-y-auto">
            <style>{`
              @media print {
                /* Reset html and body overflow/height/background */
                html, body {
                  height: auto !important;
                  overflow: visible !important;
                  background: white !important;
                }
                /* Hide everything in the body by default */
                body * {
                  visibility: hidden !important;
                }
                /* Explicitly show the print-receipt-area and all of its descendants */
                #print-receipt-area, #print-receipt-area * {
                  visibility: visible !important;
                }
                /* Set the print-receipt-area to absolute top left with no page margins */
                #print-receipt-area {
                  position: absolute !important;
                  left: 0 !important;
                  top: 0 !important;
                  width: 100% !important;
                  margin: 0 !important;
                  padding: 10mm !important;
                  background: white !important;
                  color: black !important;
                  z-index: 9999999 !important;
                  overflow: visible !important;
                }
                /* Override and reset any scrollable/overflow wrappers in the parent hierarchy during printing to prevent clipping */
                div, section, main, [role="tabpanel"] {
                  overflow: visible !important;
                  max-height: none !important;
                  height: auto !important;
                  transform: none !important;
                }
                /* Ensure modal backdrop and containers are transparent and don't clip */
                #print-receipt-modal-backdrop {
                  position: absolute !important;
                  left: 0 !important;
                  top: 0 !important;
                  width: 100% !important;
                  height: auto !important;
                  overflow: visible !important;
                  background: transparent !important;
                  backdrop-filter: none !important;
                  padding: 0 !important;
                }
                #print-receipt-modal-container {
                  position: static !important;
                  background: transparent !important;
                  box-shadow: none !important;
                  border: none !important;
                  padding: 0 !important;
                  margin: 0 !important;
                  width: 100% !important;
                  max-width: 100% !important;
                  overflow: visible !important;
                  transform: none !important;
                }
                .no-print {
                  display: none !important;
                }
                @page {
                  margin: 0;
                  size: auto;
                }
              }
            `}</style>

            <motion.div
              id="print-receipt-modal-container"
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-100 border border-slate-200 rounded-3xl p-5 max-w-2xl w-full shadow-2xl relative my-8 animate-in fade-in zoom-in-95 duration-200"
            >
              <button
                type="button"
                onClick={() => setReceiptModalStudent(null)}
                className="absolute top-4 right-4 p-1.5 bg-white hover:bg-slate-100 rounded-full transition text-slate-400 hover:text-slate-600 cursor-pointer border border-slate-200/50 z-10 shadow-xs no-print"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-200 no-print">
                <div>
                  <h4 className="font-black text-slate-800 text-base flex items-center gap-1.5">
                    🧾 বেতন আদায় মানি রিসিট (Voucher)
                  </h4>
                  <p className="text-[10px] text-slate-500 font-extrabold">এখানে রশিদটি প্রিন্ট করতে পারবেন।</p>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs px-4 py-2 rounded-xl transition active:scale-95 shadow-md flex items-center gap-1.5 mr-10 cursor-pointer"
                >
                  🖨️ প্রিন্ট করুন (Print)
                </button>
              </div>

              {/* Visual Preview on screen */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-inner overflow-hidden max-h-[60vh] overflow-y-auto">
                <div id="print-receipt-area" className="flex flex-col gap-6 bg-white text-slate-800 p-2 font-sans">
                  
                  {/* TOP COPY: STUDENT COPY */}
                  <div className="border-2 border-slate-300 rounded-2xl p-4 relative overflow-hidden bg-white">
                    <div className="absolute top-0 right-0 bg-indigo-600 text-white font-extrabold text-[9px] uppercase tracking-wider px-3 py-1 rounded-bl-xl no-print">
                      গ্রাহক কপি (Student Copy)
                    </div>
                    
                    {/* Header */}
                    <div className="flex justify-between items-center border-b border-slate-200 pb-2.5 mb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-xs font-bold text-base">
                          🕌
                        </div>
                        <div>
                          <h3 className="text-sm font-black text-slate-800 leading-tight">{settings.schoolName || 'স্মার্ট মাদ্রাসা ও স্কুল'}</h3>
                          <p className="text-[9px] text-slate-500 font-extrabold uppercase tracking-wider">স্মার্ট বেতন আদায় রশিদ</p>
                        </div>
                      </div>
                      <div className="text-right text-[10px] font-bold text-slate-600 leading-normal">
                        <p>রশিদ নং: <span className="font-mono text-indigo-600 font-black">MR-{toBnNumber(selectedMonth)}-{toBnNumber(receiptModalStudent.roll)}-{toBnNumber(new Date(receiptModalStudent.monthsStatus?.find((m: any) => m.monthId === selectedMonth)?.lastPaidDate || '').getDate() || '১') || '১'}</span></p>
                        <p className="text-[9px] text-slate-400">তারিখ: {formatBengaliDate(receiptModalStudent.monthsStatus?.find((m: any) => m.monthId === selectedMonth)?.lastPaidDate || new Date().toISOString().split('T')[0])}</p>
                      </div>
                    </div>

                    {/* Profile */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 border border-slate-200/60 p-2 rounded-xl mb-3 text-[11px] font-bold text-slate-700">
                      <div>
                        <span className="block text-[8px] text-slate-400 uppercase">শিক্ষার্থীর নাম</span>
                        <span className="text-slate-800 font-extrabold">{receiptModalStudent.name}</span>
                      </div>
                      <div>
                        <span className="block text-[8px] text-slate-400 uppercase">আইডি</span>
                        <span className="text-slate-800 font-mono text-[10px]">{toBnNumber(receiptModalStudent.id)}</span>
                      </div>
                      <div>
                        <span className="block text-[8px] text-slate-400 uppercase">শ্রেণি</span>
                        <span className="text-slate-800">{receiptModalStudent.classNameBn}</span>
                      </div>
                      <div>
                        <span className="block text-[8px] text-slate-400 uppercase">রোল</span>
                        <span className="text-slate-800">{toBnNumber(receiptModalStudent.roll)}</span>
                      </div>
                    </div>

                    {/* Table */}
                    <table className="w-full text-left text-[11px] border-collapse border border-slate-200 rounded-xl overflow-hidden mb-3">
                      <thead>
                        <tr className="bg-slate-100 text-slate-600 font-black text-[9px] uppercase border-b border-slate-200">
                          <th className="py-1.5 px-2.5">ক্রমিক</th>
                          <th className="py-1.5 px-2.5">ফি বিবরণ</th>
                          <th className="py-1.5 px-2.5 text-right">নির্ধারিত ফি</th>
                          <th className="py-1.5 px-2.5 text-right">আদায়কৃত টাকা</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-bold text-slate-700">
                        <tr>
                          <td className="py-2 px-2.5 text-slate-400">০১</td>
                          <td className="py-2 px-2.5">মাসিক বেতন - {getMonthName(selectedMonth)} মাস</td>
                          <td className="py-2 px-2.5 text-right">৳{toBnNumber(receiptModalStudent.actualFee)}</td>
                          <td className="py-2 px-2.5 text-right text-emerald-600 font-black">৳{toBnNumber(receiptModalStudent.monthsStatus?.find((m: any) => m.monthId === selectedMonth)?.paidAmount || receiptModalStudent.actualFee)}</td>
                        </tr>
                        <tr className="bg-slate-50/80 font-extrabold border-t border-slate-200">
                          <td colSpan={3} className="py-1.5 px-2.5 text-right text-slate-500 text-[9px] uppercase">সর্বমোট আদায়কৃত টাকা</td>
                          <td className="py-1.5 px-2.5 text-right text-slate-900 font-black text-[12px]">৳{toBnNumber(receiptModalStudent.monthsStatus?.find((m: any) => m.monthId === selectedMonth)?.paidAmount || receiptModalStudent.actualFee)}</td>
                        </tr>
                      </tbody>
                    </table>

                    {/* Footer */}
                    <div className="flex justify-between items-end mt-4 text-[10px]">
                      <div>
                        <p className="font-bold text-slate-600"><span className="text-slate-400 font-semibold">কথায়:</span> {getBengaliWords(receiptModalStudent.monthsStatus?.find((m: any) => m.monthId === selectedMonth)?.paidAmount || receiptModalStudent.actualFee)}</p>
                      </div>
                      <div className="text-center w-28">
                        <div className="border-t border-slate-300 pt-0.5 font-black text-slate-700 text-[8px] uppercase tracking-wider">
                          প্রধান শিক্ষকের স্বাক্ষর
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Perforation Divider */}
                  <div className="border-t-2 border-dashed border-slate-300 relative flex justify-center my-3 pt-3">
                    <span className="absolute -top-3 bg-white px-3 text-slate-400 text-[10px] font-black flex items-center gap-1 no-print">
                      ✂️ এখান থেকে কাটুন (Perforation Line)
                    </span>
                  </div>

                  {/* BOTTOM COPY: OFFICE COPY */}
                  <div className="border-2 border-slate-300 rounded-2xl p-4 relative overflow-hidden bg-white">
                    <div className="absolute top-0 right-0 bg-slate-700 text-white font-extrabold text-[9px] uppercase tracking-wider px-3 py-1 rounded-bl-xl no-print">
                      অফিস কপি (Office Copy)
                    </div>
                    
                    {/* Header */}
                    <div className="flex justify-between items-center border-b border-slate-200 pb-2.5 mb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-slate-700 flex items-center justify-center text-white shadow-xs font-bold text-base">
                          🕌
                        </div>
                        <div>
                          <h3 className="text-sm font-black text-slate-800 leading-tight">{settings.schoolName || 'স্মার্ট মাদ্রাসা ও স্কুল'}</h3>
                          <p className="text-[9px] text-slate-500 font-extrabold uppercase tracking-wider">স্মার্ট বেতন আদায় রশিদ</p>
                        </div>
                      </div>
                      <div className="text-right text-[10px] font-bold text-slate-600 leading-normal">
                        <p>রশিদ নং: <span className="font-mono text-slate-700 font-black">MR-{toBnNumber(selectedMonth)}-{toBnNumber(receiptModalStudent.roll)}-{toBnNumber(new Date(receiptModalStudent.monthsStatus?.find((m: any) => m.monthId === selectedMonth)?.lastPaidDate || '').getDate() || '১') || '১'}</span></p>
                        <p className="text-[9px] text-slate-400">তারিখ: {formatBengaliDate(receiptModalStudent.monthsStatus?.find((m: any) => m.monthId === selectedMonth)?.lastPaidDate || new Date().toISOString().split('T')[0])}</p>
                      </div>
                    </div>

                    {/* Profile */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 border border-slate-200/60 p-2 rounded-xl mb-3 text-[11px] font-bold text-slate-700">
                      <div>
                        <span className="block text-[8px] text-slate-400 uppercase">শিক্ষার্থীর নাম</span>
                        <span className="text-slate-800 font-extrabold">{receiptModalStudent.name}</span>
                      </div>
                      <div>
                        <span className="block text-[8px] text-slate-400 uppercase">আইডি</span>
                        <span className="text-slate-800 font-mono text-[10px]">{toBnNumber(receiptModalStudent.id)}</span>
                      </div>
                      <div>
                        <span className="block text-[8px] text-slate-400 uppercase">শ্রেণি</span>
                        <span className="text-slate-800">{receiptModalStudent.classNameBn}</span>
                      </div>
                      <div>
                        <span className="block text-[8px] text-slate-400 uppercase">রোল</span>
                        <span className="text-slate-800">{toBnNumber(receiptModalStudent.roll)}</span>
                      </div>
                    </div>

                    {/* Table */}
                    <table className="w-full text-left text-[11px] border-collapse border border-slate-200 rounded-xl overflow-hidden mb-3">
                      <thead>
                        <tr className="bg-slate-100 text-slate-600 font-black text-[9px] uppercase border-b border-slate-200">
                          <th className="py-1.5 px-2.5">ক্রমিক</th>
                          <th className="py-1.5 px-2.5">ফি বিবরণ</th>
                          <th className="py-1.5 px-2.5 text-right">নির্ধারিত ফি</th>
                          <th className="py-1.5 px-2.5 text-right">আদায়কৃত টাকা</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-bold text-slate-700">
                        <tr>
                          <td className="py-2 px-2.5 text-slate-400">০১</td>
                          <td className="py-2 px-2.5">মাসিক বেতন - {getMonthName(selectedMonth)} মাস</td>
                          <td className="py-2 px-2.5 text-right">৳{toBnNumber(receiptModalStudent.actualFee)}</td>
                          <td className="py-2 px-2.5 text-right text-emerald-600 font-black">৳{toBnNumber(receiptModalStudent.monthsStatus?.find((m: any) => m.monthId === selectedMonth)?.paidAmount || receiptModalStudent.actualFee)}</td>
                        </tr>
                        <tr className="bg-slate-50/80 font-extrabold border-t border-slate-200">
                          <td colSpan={3} className="py-1.5 px-2.5 text-right text-slate-500 text-[9px] uppercase">সর্বমোট আদায়কৃত টাকা</td>
                          <td className="py-1.5 px-2.5 text-right text-slate-900 font-black text-[12px]">৳{toBnNumber(receiptModalStudent.monthsStatus?.find((m: any) => m.monthId === selectedMonth)?.paidAmount || receiptModalStudent.actualFee)}</td>
                        </tr>
                      </tbody>
                    </table>

                    {/* Footer */}
                    <div className="flex justify-between items-end mt-4 text-[10px]">
                      <div>
                        <p className="font-bold text-slate-600"><span className="text-slate-400 font-semibold">কথায়:</span> {getBengaliWords(receiptModalStudent.monthsStatus?.find((m: any) => m.monthId === selectedMonth)?.paidAmount || receiptModalStudent.actualFee)}</p>
                      </div>
                      <div className="text-center w-28">
                        <div className="border-t border-slate-300 pt-0.5 font-black text-slate-700 text-[8px] uppercase tracking-wider">
                          গ্রহীতার স্বাক্ষর
                        </div>
                      </div>
                    </div>
                  </div>

                </div>
              </div>

              {/* Close Button at bottom */}
              <button
                type="button"
                onClick={() => setReceiptModalStudent(null)}
                className="w-full mt-4 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs py-3 rounded-xl cursor-pointer transition active:scale-95"
              >
                বন্ধ করুন
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
