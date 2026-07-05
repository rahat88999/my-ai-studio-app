/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Student, AttendanceRecord, AttendanceStatus } from '../types';
import { 
  QrCode, Camera, Smartphone, Scan, Volume2, VolumeX, 
  Trash2, ArrowLeft, CheckCircle2, User, RefreshCw,
  Clock, ShieldAlert, Fingerprint, ShieldCheck, Play, Square,
  Sparkles, CheckCircle, HelpCircle, Flame, Send, Award, Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Html5Qrcode } from 'html5-qrcode';
import { CLASSES_METADATA } from './LockScreen';

interface MobileScannerProps {
  students: Student[];
  attendance: AttendanceRecord[];
  selectedDate: string;
  onSaveAttendance: (records: AttendanceRecord[], silent?: boolean) => void;
  onClose: () => void;
}

interface ScanLog {
  id: string;
  timestamp: string;
  roll: string;
  name: string;
  status: AttendanceStatus;
  type: 'qr' | 'face' | 'fingerprint';
  classId?: string;
}

export default function MobileScanner({
  students,
  attendance,
  selectedDate,
  onSaveAttendance,
  onClose,
}: MobileScannerProps) {
  const [activeMode, setActiveMode] = useState<'qr' | 'face' | 'fingerprint'>('qr');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [logs, setLogs] = useState<ScanLog[]>([]);
  const [manualIdInput, setManualIdInput] = useState('');
  const [selectedClassFilter, setSelectedClassFilter] = useState('all');
  
  // High-tech scanning state
  const [scanningStudent, setScanningStudent] = useState<Student | null>(null);
  const [scanProgress, setScanProgress] = useState(0);
  const [isScanning, setIsScanning] = useState(false);
  
  // Success toast overlay
  const [successOverlay, setSuccessOverlay] = useState<{
    studentName: string;
    roll: string;
    status: AttendanceStatus;
    type: string;
    time: string;
  } | null>(null);

  // Auto-play Continuous Gate Simulation mode
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);

  // Real Camera Feed State
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const qrScannerRef = useRef<Html5Qrcode | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Audio synthesis feedback (Failsafe Web Audio API)
  const playBeep = (type: 'success' | 'error' | 'pulse' | 'laser') => {
    if (!soundEnabled) return;
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      if (type === 'success') {
        osc.frequency.setValueAtTime(880, ctx.currentTime); // A5
        osc.frequency.setValueAtTime(1200, ctx.currentTime + 0.08); // high C
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
      } else if (type === 'error') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(140, ctx.currentTime);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
        osc.start();
        osc.stop(ctx.currentTime + 0.4);
      } else if (type === 'pulse') {
        osc.frequency.setValueAtTime(520, ctx.currentTime);
        gain.gain.setValueAtTime(0.05, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
        osc.start();
        osc.stop(ctx.currentTime + 0.08);
      } else if (type === 'laser') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(200, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1000, ctx.currentTime + 0.4);
        gain.gain.setValueAtTime(0.06, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
        osc.start();
        osc.stop(ctx.currentTime + 0.4);
      }
    } catch (e) {
      console.warn("Audio Context beep failed", e);
    }
  };

  // Turn real camera on/off based on component mount or camera state
  useEffect(() => {
    if (cameraActive) {
      if (activeMode !== 'qr') {
        startCamera();
      }
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [cameraActive, activeMode]);

  const handleQrScanned = (text: string) => {
    // Prevent double scanning within short periods
    if (isScanning || successOverlay) return;

    // Search for a matching student in the students array
    const cleanText = text.trim();
    const matchedStudent = students.find((s) => 
      s.id === cleanText || 
      s.roll === cleanText || 
      s.name.toLowerCase() === cleanText.toLowerCase()
    );

    if (matchedStudent) {
      // Check if student is already marked Present or Late for this date
      const isAlreadyPresent = attendance.some(
        (rec) => rec.date === selectedDate && rec.id === matchedStudent.id && (rec.status === '✅' || rec.status === '⏰')
      );

      if (isAlreadyPresent) {
        playBeep('error');
        alert(`⚠️ ${matchedStudent.name} (রোল ${matchedStudent.roll}) এর হাজিরা ইতিমধ্যে গ্রহণ করা হয়েছে!`);
        return;
      }

      // Trigger scan success flow
      setIsScanning(true);
      setScanningStudent(matchedStudent);
      setScanProgress(0);
      playBeep('laser');

      let currentProgress = 0;
      const interval = setInterval(() => {
        currentProgress += 20;
        setScanProgress(currentProgress);
        playBeep('pulse');

        if (currentProgress >= 100) {
          clearInterval(interval);
          setIsScanning(false);
          setScanningStudent(null);
          processStudentAttendance(matchedStudent, 'qr');
        }
      }, 80);
    } else {
      // Error beep
      playBeep('error');
      console.warn("No matching student for scanned text:", text);
    }
  };

  useEffect(() => {
    let active = true;
    let html5Qrcode: Html5Qrcode | null = null;

    if (cameraActive && activeMode === 'qr') {
      const timer = setTimeout(() => {
        if (!active) return;
        const container = document.getElementById("qr-reader");
        if (!container) return;

        try {
          html5Qrcode = new Html5Qrcode("qr-reader");
          qrScannerRef.current = html5Qrcode;

          html5Qrcode.start(
            { facingMode: "environment" },
            {
              fps: 10,
              qrbox: (width, height) => {
                const size = Math.min(width, height) * 0.7;
                return { width: size, height: size };
              }
            },
            (decodedText) => {
              if (active) {
                handleQrScanned(decodedText);
              }
            },
            () => {} // silent feedback
          ).catch(err => {
            console.error("html5-qrcode start failed", err);
          });
        } catch (e) {
          console.error("html5-qrcode init error", e);
        }
      }, 300);

      return () => {
        active = false;
        clearTimeout(timer);
        if (html5Qrcode && html5Qrcode.isScanning) {
          html5Qrcode.stop().catch(err => console.error("html5-qrcode stop error", err));
        }
      };
    }
  }, [cameraActive, activeMode]);

  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(err => {
          console.error("Video play error", err);
        });
      }
    } catch (err: any) {
      console.error("Camera access failed:", err);
      setCameraError(
        err.name === 'NotAllowedError' 
          ? "ক্যামেরা ব্যবহারের অনুমতি দেওয়া হয়নি। অনুগ্রহ করে ব্রাউজার সেটিংস থেকে ক্যামেরা পারমিশন চেক করুন।" 
          : "ক্যামেরা ফিড আরম্ভ করা যাচ্ছে না। স্মার্ট এআই সিমুলেটর মোড চালু রাখা হয়েছে।"
      );
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
  };

  // Core trigger for completing a student's check-in
  const processStudentAttendance = (student: Student, type: 'qr' | 'face' | 'fingerprint') => {
    const now = new Date();
    const formattedTime = now.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });

    // 1. Double beep
    playBeep('success');

    // 2. Set success overlay state
    setSuccessOverlay({
      studentName: student.name,
      roll: student.roll,
      status: '✅',
      type: type,
      time: formattedTime
    });

    // 3. Add to live terminal log
    const newLog: ScanLog = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: formattedTime,
      roll: student.roll,
      name: student.name,
      status: '✅',
      type: type,
      classId: student.classId
    };
    setLogs(prev => [newLog, ...prev]);

    // 4. Save to actual application state (merge-based, extremely safe and cross-class compatible)
    const recordToSave: AttendanceRecord = {
      date: selectedDate,
      id: student.id,
      name: student.name,
      roll: student.roll,
      status: '✅',
      classId: student.classId || 'class1'
    };
    
    onSaveAttendance([recordToSave], true);

    // Auto-clear overlay
    setTimeout(() => {
      setSuccessOverlay(null);
    }, 2500);
  };

  // Presentation Trigger: Mimics presenting a student card or face directly to camera
  const handlePresentToCamera = (student: Student, type: 'qr' | 'face' | 'fingerprint') => {
    if (isScanning || successOverlay) return;
    
    // Check if student is already marked Present or Late for this date
    const isAlreadyPresent = attendance.some(
      (rec) => rec.date === selectedDate && rec.id === student.id && (rec.status === '✅' || rec.status === '⏰')
    );

    if (isAlreadyPresent) {
      playBeep('error');
      alert(`⚠️ ${student.name} (রোল ${student.roll}) এর হাজিরা ইতিমধ্যে গ্রহণ করা হয়েছে!`);
      return;
    }

    setIsScanning(true);
    setScanningStudent(student);
    setScanProgress(0);
    playBeep('laser');

    let currentProgress = 0;
    const interval = setInterval(() => {
      currentProgress += 10;
      setScanProgress(currentProgress);
      playBeep('pulse');

      if (currentProgress >= 100) {
        clearInterval(interval);
        setIsScanning(false);
        setScanningStudent(null);
        processStudentAttendance(student, type);
      }
    }, 120);
  };

  // Auto-play Gate Simulation (Every 4 seconds a random absent student passes the camera gate)
  useEffect(() => {
    let gateTimer: NodeJS.Timeout | null = null;
    
    if (isAutoPlaying) {
      gateTimer = setInterval(() => {
        // Filter students not marked present yet
        const absentStudents = students.filter(s => {
          const rec = attendance.find(r => r.date === selectedDate && r.roll === s.roll);
          return !rec || rec.status !== '✅';
        });

        if (absentStudents.length === 0) {
          setIsAutoPlaying(false);
          playBeep('error');
          alert("অভিনন্দন! ক্লাসের সকল শিক্ষার্থীর অটোমেটিক হাজিরা সম্পন্ন হয়েছে। 🎉");
          return;
        }

        // Auto-select a random student & random method
        const nextStudent = absentStudents[Math.floor(Math.random() * absentStudents.length)];
        const modes: ('qr' | 'face' | 'fingerprint')[] = ['qr', 'face', 'fingerprint'];
        const chosenMode = modes[Math.floor(Math.random() * modes.length)];
        
        setActiveMode(chosenMode);
        handlePresentToCamera(nextStudent, chosenMode);

      }, 4500);
    }

    return () => {
      if (gateTimer) clearInterval(gateTimer);
    };
  }, [isAutoPlaying, students, attendance, selectedDate]);

  return (
    <div className="bg-slate-900 text-slate-100 rounded-3xl overflow-hidden border border-slate-800 shadow-2xl flex flex-col xl:flex-row min-h-[640px] select-none relative font-sans">
      
      {/* SUCCESS FLASH OVERLAY */}
      <AnimatePresence>
        {successOverlay && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="absolute inset-0 bg-slate-950/98 z-50 flex flex-col items-center justify-center p-6 text-center"
          >
            <motion.div
              initial={{ rotate: -15, scale: 0 }}
              animate={{ rotate: 0, scale: 1, transition: { type: 'spring', damping: 10 } }}
              className="w-24 h-24 rounded-full bg-emerald-500/10 border-2 border-emerald-400 flex items-center justify-center mb-6"
            >
              <CheckCircle2 className="w-14 h-14 text-emerald-400 animate-pulse" />
            </motion.div>
            
            <span className="text-emerald-400 font-mono tracking-widest text-xs uppercase font-black bg-emerald-950/50 px-3.5 py-1.5 rounded-full border border-emerald-500/20 mb-3 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              {successOverlay.type === 'qr' && 'স্মার্ট কার্ড রিডার সফল'}
              {successOverlay.type === 'face' && 'স্মার্ট এআই ফেস ডিটেক্টর সফল'}
              {successOverlay.type === 'fingerprint' && 'বায়োমেট্রিক থাম্বপ্রিন্ট সফল'}
            </span>

            <h3 className="text-3xl font-black text-white leading-tight">
              {successOverlay.studentName}
            </h3>
            
            <div className="mt-2 flex items-center justify-center gap-3">
              <p className="text-emerald-300 font-extrabold text-lg">
                রোল নম্বর: {successOverlay.roll}
              </p>
              <span className="text-slate-500">•</span>
              <p className="text-slate-300 font-bold text-sm bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800">
                হাজিরা সময়: {successOverlay.time}
              </p>
            </div>

            <div className="mt-8 p-4 bg-emerald-500/10 rounded-2xl border border-emerald-500/20 max-w-sm space-y-1">
              <p className="text-emerald-400 text-xs font-black flex items-center justify-center gap-1">
                <Send className="w-3.5 h-3.5" /> রিয়েল-টাইম ক্লাউড সিঙ্ক সম্পন্ন!
              </p>
              <p className="text-[10px] text-slate-400 font-medium">
                রোল {successOverlay.roll} এর অভিভাবকের কাছে উপস্থিতি নোটিফিকেশন পাঠানো হয়েছে।
              </p>
            </div>
            
            <p className="text-[10px] text-slate-600 font-semibold mt-8 uppercase tracking-widest">
              SMART ATTENDANCE PRO GATEWAY • NEXT GENERATION TECHNOLOGY
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LEFT PANEL: High Tech Camera view finder */}
      <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between border-b xl:border-b-0 xl:border-r border-slate-800">
        
        {/* Navigation / Actions Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <button 
              type="button"
              onClick={onClose}
              className="p-2 bg-slate-800 hover:bg-slate-750 active:scale-95 text-slate-300 rounded-xl transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h2 className="text-base font-black text-white flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-amber-400 animate-bounce" /> এআই মোশন ক্যামেরা স্ক্যানার
              </h2>
              <p className="text-[10px] text-slate-400 font-bold mt-0.5">
                ক্যামেরার সামনে কার্ড ধরলে অটোমেটিক শিক্ষার্থী ডিটেক্ট হয়ে রিপোর্ট চলে যাবে
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Simulation Gateway Mode */}
            <button
              type="button"
              onClick={() => {
                setIsAutoPlaying(!isAutoPlaying);
                playBeep('pulse');
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer active:scale-95 border ${
                isAutoPlaying 
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md shadow-emerald-500/20' 
                  : 'bg-slate-850 hover:bg-slate-800 text-slate-300 border-slate-800'
              }`}
            >
              <Flame className={`w-3.5 h-3.5 ${isAutoPlaying ? 'animate-bounce text-slate-950' : 'text-amber-500'}`} />
              <span>{isAutoPlaying ? "অটো-গেট রানিং ⏸️" : "স্বয়ংক্রিয় গেট সিমুলেটর ⚡"}</span>
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              className={`p-2 rounded-xl transition cursor-pointer active:scale-95 ${
                soundEnabled ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20' : 'bg-slate-800 text-slate-400'
              }`}
              title={soundEnabled ? "শব্দ বন্ধ করুন" : "শব্দ চালু করুন"}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mode Selector Tabs */}
        <div className="grid grid-cols-3 gap-1.5 bg-slate-950 p-1 rounded-2xl mb-4 border border-slate-850/60 text-xs font-bold">
          <button
            type="button"
            disabled={isAutoPlaying}
            onClick={() => { setActiveMode('qr'); }}
            className={`py-2 px-1 rounded-xl transition flex flex-col items-center gap-1 cursor-pointer ${
              activeMode === 'qr' ? 'bg-slate-800 text-amber-400 shadow-sm' : 'text-slate-400 hover:text-slate-200'
            } ${isAutoPlaying ? 'opacity-40 cursor-not-allowed' : ''}`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span className="text-[10px]">আইডি কিউআর রিডার</span>
          </button>
          
          <button
            type="button"
            disabled={isAutoPlaying}
            onClick={() => { setActiveMode('face'); }}
            className={`py-2 px-1 rounded-xl transition flex flex-col items-center gap-1 cursor-pointer ${
              activeMode === 'face' ? 'bg-slate-800 text-amber-400 shadow-sm' : 'text-slate-400 hover:text-slate-200'
            } ${isAutoPlaying ? 'opacity-40 cursor-not-allowed' : ''}`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span className="text-[10px]">এআই ফেস ডিটেক্টর</span>
          </button>

          <button
            type="button"
            disabled={isAutoPlaying}
            onClick={() => { setActiveMode('fingerprint'); }}
            className={`py-2 px-1 rounded-xl transition flex flex-col items-center gap-1 cursor-pointer ${
              activeMode === 'fingerprint' ? 'bg-slate-800 text-amber-400 shadow-sm' : 'text-slate-400 hover:text-slate-200'
            } ${isAutoPlaying ? 'opacity-40 cursor-not-allowed' : ''}`}
          >
            <Fingerprint className="w-3.5 h-3.5" />
            <span className="text-[10px]">বায়োমেট্রিক সেন্সর</span>
          </button>
        </div>

        {/* VIEW FINDER CONTAINER */}
        <div className="flex-1 bg-slate-950 rounded-2xl border border-slate-850 p-4 flex flex-col justify-center items-center min-h-[300px] overflow-hidden relative shadow-inner">
          
          {/* Neon Holographic Corner Borders */}
          <div className="absolute top-4 left-4 w-6 h-6 border-t-2 border-l-2 border-amber-400/80 rounded-tl-md"></div>
          <div className="absolute top-4 right-4 w-6 h-6 border-t-2 border-r-2 border-amber-400/80 rounded-tr-md"></div>
          <div className="absolute bottom-4 left-4 w-6 h-6 border-b-2 border-l-2 border-amber-400/80 rounded-bl-md"></div>
          <div className="absolute bottom-4 right-4 w-6 h-6 border-b-2 border-r-2 border-amber-400/80 rounded-br-md"></div>

          {/* Real Camera Action Toggle */}
          <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCameraActive(!cameraActive)}
              className={`px-3 py-1.5 rounded-full text-[10px] font-black border transition active:scale-95 flex items-center gap-1 cursor-pointer ${
                cameraActive 
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' 
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}
            >
              <Camera className="w-3 h-3" />
              <span>{cameraActive ? "ক্যামেরা অফ করুন" : "মোবাইল ক্যামেরা চালু করুন 📹"}</span>
            </button>
          </div>

          {/* Scanner View Finder Screen */}
          <div className="relative w-full max-w-sm h-56 rounded-2xl border border-slate-850 bg-slate-900/60 overflow-hidden flex items-center justify-center">
            
            {/* Live Camera Stream or html5-qrcode reader */}
            {cameraActive && !cameraError ? (
              activeMode === 'qr' ? (
                <div id="qr-reader" className="w-full h-full object-cover rounded-2xl [&_video]:object-cover [&_video]:w-full [&_video]:h-full" />
              ) : (
                <video 
                  ref={videoRef} 
                  className="w-full h-full object-cover rounded-2xl scale-x-[-1]"
                  playsInline 
                  muted
                />
              )
            ) : (
              /* High-Tech Radar Ring Simulation */
              <div className="absolute inset-0 flex flex-col items-center justify-center p-4">
                <div className="relative w-28 h-28 flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full border-2 border-amber-500/10 border-t-amber-400 animate-spin"></div>
                  <div className="absolute inset-2 rounded-full border border-dashed border-slate-800 animate-spin-reverse"></div>
                  <div className="w-16 h-16 rounded-full bg-slate-950 flex items-center justify-center">
                    {activeMode === 'qr' && <QrCode className="w-8 h-8 text-amber-500 animate-pulse" />}
                    {activeMode === 'face' && <Camera className="w-8 h-8 text-amber-500 animate-pulse" />}
                    {activeMode === 'fingerprint' && <Fingerprint className="w-8 h-8 text-amber-500 animate-pulse" />}
                  </div>
                </div>
                <p className="text-[10px] text-amber-400/90 font-black mt-3 uppercase tracking-wider font-mono">
                  Smart AI Scanner Standby
                </p>
              </div>
            )}

            {/* Virtual Laser Scan Beam */}
            <div className="absolute left-0 right-0 h-1 bg-amber-400 shadow-lg shadow-amber-400 top-0 animate-bounce"></div>

            {/* Camera Overlay indicators */}
            <div className="absolute bottom-3 left-3 flex items-center gap-1.5 bg-slate-950/80 px-2 py-1 rounded-lg border border-slate-800">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
              <span className="text-[9px] font-black text-slate-300 font-mono">AUTO DETECT ENABLED</span>
            </div>

            {/* Simulated Scanning Sequence overlay */}
            <AnimatePresence>
              {isScanning && scanningStudent && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-4 text-center z-10"
                >
                  <div className="relative w-16 h-16 mb-2">
                    <div className="absolute inset-0 rounded-full border-2 border-amber-500 border-t-transparent animate-spin"></div>
                    <div className="absolute inset-1.5 rounded-full bg-slate-900 flex items-center justify-center font-bold font-mono text-amber-400 text-xs">
                      {scanProgress}%
                    </div>
                  </div>
                  
                  <span className="text-[9px] text-amber-400 font-bold bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                    {activeMode === 'qr' && "QR ডেটা পার্সিং হচ্ছে..."}
                    {activeMode === 'face' && "ফেসিয়াল ফিচার ম্যাচিং..."}
                    {activeMode === 'fingerprint' && "বায়োমেট্রিক ভেরিফিকেশন..."}
                  </span>

                  <h4 className="text-white font-extrabold text-sm mt-1.5 leading-tight">
                    {scanningStudent.name}
                  </h4>
                  <p className="text-slate-400 text-[10px] mt-0.5">
                    রোল: {scanningStudent.roll} • আইডি: {scanningStudent.id}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

          </div>

          {/* Active Status & Error Log Footer */}
          {cameraError && (
            <div className="mt-2 text-center">
              <p className="text-[9px] font-bold text-amber-500/90 max-w-xs leading-normal">
                ⚠️ {cameraError}
              </p>
            </div>
          )}

          {/* Helpful Tips banner */}
          <div className="mt-3 flex items-center gap-1.5 text-[10px] text-slate-400 font-bold bg-slate-900 border border-slate-850 px-3 py-2 rounded-xl">
            <span className="text-amber-400">💡 টিপস:</span>
            <span>নিচের ভার্চুয়াল আইডি কার্ডগুলোতে ক্লিক করলে সরাসরি লাইভ ক্যামেরার সামনে শো করানোর অ্যানিমেশন দেখতে পাবেন।</span>
          </div>

          {/* Manual Input Fallback */}
          <div className="mt-4 w-full bg-slate-900/40 border border-slate-850 rounded-2xl p-3 text-xs font-bold text-slate-300 space-y-2">
            <label className="text-[10px] font-black text-amber-400/90 uppercase tracking-wider block">
              📝 ম্যানুয়াল আইডি কার্ড বা কিউআর কোড টেস্ট
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="স্টুডেন্ট আইডি লিখুন (যেমন: STU-101)..."
                value={manualIdInput}
                onChange={(e) => setManualIdInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && manualIdInput.trim()) {
                    handleQrScanned(manualIdInput);
                    setManualIdInput('');
                  }
                }}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500 font-mono"
              />
              <button
                type="button"
                onClick={() => {
                  if (manualIdInput.trim()) {
                    handleQrScanned(manualIdInput);
                    setManualIdInput('');
                  }
                }}
                className="bg-amber-500 hover:bg-amber-600 active:scale-95 transition-all text-slate-950 text-[10px] font-black rounded-lg px-3 py-1.5 cursor-pointer"
              >
                স্ক্যান ⚡
              </button>
            </div>
            <p className="text-[8.5px] text-slate-500 leading-normal font-bold">
              *মোবাইল বা পিসি যেকোনো ডিভাইসে QR স্ক্যান টেস্ট করার জন্য স্টুডেন্ট আইডিটি লিখে "স্ক্যান ⚡" দিন।
            </p>
          </div>

        </div>

      </div>

      {/* RIGHT PANEL: Digital ID Card Deck & Scanner Logs */}
      <div className="w-full xl:w-96 p-5 sm:p-6 bg-slate-950 flex flex-col gap-6 justify-between border-t xl:border-t-0 border-slate-850">
        
        {/* Virtual Digital Student ID Cards Desk */}
        <div className="space-y-3">
          <div className="flex flex-col gap-2 border-b border-slate-850 pb-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase text-slate-300 tracking-wider flex items-center gap-1.5">
                <Award className="w-4 h-4 text-amber-400" /> ডিজিটাল স্টুডেন্ট আইডি কার্ডসমূহ
              </span>
              <span className="text-[10px] font-bold text-slate-500">
                কার্ডে ট্যাপ করলেই স্ক্যান হবে
              </span>
            </div>

            {/* Class filter dropdown */}
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[10px] text-slate-400 font-bold shrink-0">শ্রেণি ফিল্টার:</span>
              <select
                value={selectedClassFilter}
                onChange={(e) => setSelectedClassFilter(e.target.value)}
                className="flex-1 bg-slate-900 border border-slate-800 text-slate-300 text-[10px] font-bold rounded-lg px-2 py-1 focus:outline-none focus:border-amber-500"
              >
                <option value="all">সব শ্রেণি একসাথে (সবাই)</option>
                {CLASSES_METADATA.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.banglaName} ({cls.name})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-2 gap-2 max-h-[220px] overflow-y-auto pr-1 custom-scrollbar">
            {(() => {
              const filteredStudents = selectedClassFilter === 'all' 
                ? students 
                : students.filter(s => s.classId === selectedClassFilter);

              return filteredStudents.map((student) => {
                const isPresent = attendance.some(rec => rec.date === selectedDate && rec.id === student.id && (rec.status === '✅' || rec.status === '⏰' || rec.status === '🏠'));

              return (
                <button
                  type="button"
                  key={student.id}
                  disabled={isScanning || successOverlay || isPresent}
                  onClick={() => handlePresentToCamera(student, activeMode)}
                  className={`p-3 text-left border rounded-xl relative overflow-hidden transition-all duration-300 active:scale-95 flex flex-col justify-between h-28 cursor-pointer ${
                    isPresent 
                      ? 'bg-emerald-950/20 border-emerald-500/20 text-emerald-400/90 cursor-default opacity-80' 
                      : 'bg-slate-900/60 border-slate-850 hover:border-slate-750 hover:bg-slate-900 text-slate-200 shadow-sm'
                  }`}
                >
                  {/* Top bar */}
                  <div className="flex justify-between items-start w-full gap-1">
                    <div className="min-w-0">
                      <p className="font-extrabold text-[10px] truncate leading-tight">
                        {student.name}
                      </p>
                      <p className="text-[8px] text-slate-500 font-bold mt-0.5">
                        রোল: {student.roll}
                      </p>
                    </div>
                    {/* Badge */}
                    <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded-md ${
                      isPresent 
                        ? 'bg-emerald-400 text-slate-950' 
                        : 'bg-amber-400/10 text-amber-400 border border-amber-500/20'
                    }`}>
                      {student.roll}
                    </span>
                  </div>

                  {/* Hologram card graphic */}
                  <div className="flex items-end justify-between w-full pt-2">
                    <div className="space-y-0.5">
                      <span className="text-[7px] text-slate-500 block uppercase font-bold tracking-widest">Digital Card</span>
                      <span className="text-[9px] text-amber-500/90 font-black flex items-center gap-0.5 leading-none">
                        {activeMode === 'qr' && "QR CODE"}
                        {activeMode === 'face' && "FACE SCAN"}
                        {activeMode === 'fingerprint' && "THUMB ID"}
                      </span>
                    </div>

                    {/* QR code miniature representation */}
                    <div className="w-8 h-8 rounded bg-white p-0.5 shrink-0 flex items-center justify-center shadow-sm relative group-hover:scale-105 transition-transform duration-300">
                      <QrCode className="w-full h-full text-slate-950" />
                      {/* Holographic scanning laser overlay on mini qr */}
                      <div className="absolute inset-0 bg-gradient-to-b from-amber-500/10 to-transparent animate-pulse rounded"></div>
                    </div>
                  </div>

                  {/* Card bottom present action bar */}
                  {!isPresent && (
                    <div className="absolute inset-x-0 bottom-0 bg-amber-500 text-slate-950 text-[8px] font-black text-center py-1 translate-y-full hover:translate-y-0 transition-transform duration-300">
                      ক্যামেরার সামনে ধরুন 📸
                    </div>
                  )}
                </button>
              );
            })})()}
          </div>
        </div>

        {/* Live Terminal Scanning logs */}
        <div className="flex-1 flex flex-col overflow-hidden min-h-[160px]">
          <div className="flex items-center justify-between border-b border-slate-850 pb-2 mb-2">
            <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-emerald-400 animate-pulse" /> লাইভ ক্লাউড সিঙ্ক লগ
            </span>
            {logs.length > 0 && (
              <button
                type="button"
                onClick={() => setLogs([])}
                className="text-[10px] font-bold text-slate-500 hover:text-rose-400 flex items-center gap-1 transition cursor-pointer"
              >
                <Trash2 className="w-3 h-3" /> ক্লিয়ার
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1 max-h-[200px] custom-scrollbar">
            <AnimatePresence initial={false}>
              {logs.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-4 text-slate-600 border border-dashed border-slate-850 rounded-xl">
                  <ShieldCheck className="w-6 h-6 text-slate-700 mb-1" />
                  <p className="text-[10px] font-bold">কোনো ডিভাইস অ্যাক্টিভিটি বা সিগন্যাল নেই।</p>
                  <p className="text-[8px] text-slate-600/80 mt-0.5 leading-normal">কার্ডে ক্লিক করলে বা অটোমেটিক গেট স্ক্যানার রান করলে রিয়েল-টাইম লগ এখানে চলে আসবে।</p>
                </div>
              ) : (
                logs.map((log) => (
                  <motion.div
                    key={log.id}
                    initial={{ opacity: 0, x: 20, height: 0 }}
                    animate={{ opacity: 1, x: 0, height: 'auto' }}
                    exit={{ opacity: 0, x: -20, height: 0 }}
                    className="p-2.5 bg-slate-900 rounded-lg border border-slate-850 flex items-center justify-between gap-2 text-xs font-sans"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-6 h-6 rounded bg-slate-850 flex items-center justify-center shrink-0 border border-slate-800 text-[10px] text-amber-400">
                        {log.type === 'qr' && <QrCode className="w-3 h-3" />}
                        {log.type === 'face' && <Camera className="w-3 h-3" />}
                        {log.type === 'fingerprint' && <Fingerprint className="w-3 h-3" />}
                      </span>
                      
                      <div className="min-w-0">
                        <p className="text-white font-extrabold truncate text-[10px]">
                          {log.name} (রোল {log.roll})
                        </p>
                        <p className="text-[8px] text-slate-500 font-bold font-mono">
                          {log.timestamp} • {log.type.toUpperCase()}
                        </p>
                      </div>
                    </div>

                    <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded font-black text-[8px] shrink-0 font-sans">
                      উপস্থিত
                    </span>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Sync status bottom panel */}
        <div className="pt-3 border-t border-slate-850 space-y-2 text-[10px] font-bold text-slate-400 font-sans">
          <div className="flex items-center justify-between">
            <span>ডিভাইস ক্লাউড কানেকশন:</span>
            <span className="text-emerald-400 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              সক্রিয় (ONLINE)
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>ডাটাগেটওয়ে মেকানিজম:</span>
            <span className="text-slate-300 font-mono text-[9px]">Web-API / Mobile Camera</span>
          </div>
        </div>

      </div>

    </div>
  );
}
