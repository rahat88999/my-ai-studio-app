/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Increase payload parsing limits for larger student exports/database structures
  app.use(express.json({ limit: '20mb' }));
  app.use(express.urlencoded({ limit: '20mb', extended: true }));

  const DB_FILE = path.join(process.cwd(), 'school_db.json');

  // Load database from file with automatic multi-tenant migration
  const loadDatabase = () => {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        let parsed = JSON.parse(raw);
        if (parsed && !parsed.tenants) {
          console.log('🔄 Migrating school_db.json to multi-tenant structure...');
          parsed = {
            superAdminPassword: 'admin',
            tenants: {
              'default': {
                id: 'default',
                schoolName: parsed.settings?.schoolName || 'স্মার্ট স্কুল',
                students: parsed.students || [],
                attendance: parsed.attendance || [],
                diary: parsed.diary || [],
                marks: parsed.marks || [],
                leaves: parsed.leaves || [],
                lessons: parsed.lessons || [],
                settings: parsed.settings || {},
                lastModified: parsed.lastModified || 0
              }
            }
          };
          fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2), 'utf-8');
          console.log('✅ Migration complete!');
        }
        return parsed;
      }
    } catch (e) {
      console.error('Error reading school_db.json, falling back:', e);
    }
    return {
      superAdminPassword: 'admin',
      tenants: {
        'default': {
          id: 'default',
          schoolName: 'স্মার্ট স্কুল',
          students: [],
          attendance: [],
          diary: [],
          marks: [],
          leaves: [],
          lessons: [],
          settings: {},
          lastModified: 0
        }
      }
    };
  };

  // Save database reference to file with automatic rollbacks and historical backups
  const saveDatabase = (data: any) => {
    try {
      // Create local historical backup directory if it does not exist
      const backupsDir = path.join(process.cwd(), 'backups');
      if (!fs.existsSync(backupsDir)) {
        fs.mkdirSync(backupsDir, { recursive: true });
      }

      // If old DB exists, make a backup before overwriting to prevent split-brain overwrites
      if (fs.existsSync(DB_FILE)) {
        const oldRaw = fs.readFileSync(DB_FILE, 'utf-8');
        try {
          // Only backup if the file is not empty or corrupted
          if (oldRaw && oldRaw.length > 10) {
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const backupFile = path.join(backupsDir, `school_db.bak.${timestamp}.json`);
            fs.writeFileSync(backupFile, oldRaw, 'utf-8');
            console.log(`Automated state backup archived at: ${backupFile}`);
          }
        } catch (e) {
          console.error('Unable to parse old DB file for backing up:', e);
        }
      }

      fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
      return true;
    } catch (e) {
      console.error('Error writing school_db.json:', e);
      return false;
    }
  };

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

    // Last-Write-Wins (LWW) state merging ensures we accurately retain modifications and deletions across clients
    if (lastModLocal >= lastModServer) {
      return {
        students: local.students || [],
        attendance: local.attendance || [],
        diary: local.diary || [],
        marks: local.marks || [],
        leaves: local.leaves || [],
        lessons: local.lessons || [],
        settings: mergedSettings,
        lastModified: lastModLocal
      };
    } else {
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
  };

  // REST endpoints for multi-tenant cross-device state synchronization
  app.get('/api/sync', (req, res) => {
    const tenantId = (req.query.tenantId as string) || 'default';
    const db = loadDatabase();
    if (!db.tenants[tenantId]) {
      return res.status(404).json({ success: false, error: 'স্কুল অ্যাকাউন্টটি খুঁজে পাওয়া যায়নি।' });
    }
    res.json({ success: true, data: db.tenants[tenantId] });
  });

  // Public list of all registered schools for the LockScreen selector
  app.get('/api/tenant/list', (req, res) => {
    try {
      const db = loadDatabase();
      const list = Object.keys(db.tenants).map(tid => ({
        id: tid,
        schoolName: db.tenants[tid].schoolName || db.tenants[tid].settings?.schoolName || tid
      }));
      res.json({ success: true, list });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  // Register a brand new school/tenant automatically cloned with playground classes & students
  app.post('/api/tenant/register', (req, res) => {
    const { schoolName, adminName, phone, password } = req.body;
    if (!schoolName || !adminName || !phone || !password) {
      return res.status(400).json({ success: false, error: 'সবগুলো ইনপুট ফিল্ড পূরণ করা আবশ্যক।' });
    }

    try {
      const db = loadDatabase();

      // Create a unique clean ID slug from the school name
      let slug = schoolName.trim().toLowerCase()
        .replace(/[\s_]+/g, '-')
        .replace(/[^a-z0-9-]/g, ''); // strip non-alphanumeric for a clean slug

      if (!slug || slug.length < 2) {
        slug = 'school';
      }

      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const tenantId = `${slug}-${randomSuffix}`;

      if (db.tenants[tenantId]) {
        return res.status(400).json({ success: false, error: 'এই স্কুল আইডিটি ইতিমধ্যে ব্যবহৃত হয়েছে, অনুগ্রহ করে আবার চেষ্টা করুন।' });
      }

      // Clone students and tuition fees from 'default' to give them a working playground immediately
      const baseTenant = db.tenants['default'] || {};
      const defaultStudents = JSON.parse(JSON.stringify(baseTenant.students || []));
      const defaultTuitionFees = JSON.parse(JSON.stringify(baseTenant.settings?.tuitionFees || {
        play: 500, nursery: 600, class1: 700, class2: 800, class3: 900,
        class4: 1000, class5: 1100, qaida: 450, ampara: 500, quran: 600
      }));

      // Initialize the new tenant
      db.tenants[tenantId] = {
        id: tenantId,
        schoolName: schoolName,
        adminName: adminName,
        phone: phone,
        students: defaultStudents,
        attendance: [],
        diary: [],
        marks: [],
        leaves: [],
        lessons: [],
        settings: {
          schoolName: schoolName,
          rewardMsg: 'মাসে ১ দিনও যে অনুপস্থিত থাকবে না তাকে পুরস্কৃত করা হবে।',
          redAlertMsg: 'আপনার সন্তান অত্র বিদ্যালয়ে টানা ২ দিন বা তার বেশি অনুপস্থিত। দয়া করে অফিসে এসে বা মোবাইল ফোনে যোগাযোগ করুন।',
          themeColor: '#10b981',
          fontSize: 16,
          isPasswordProtected: true,
          appPassword: password, // registered school-specific password
          schoolLogo: '',
          smsProvider: 'manual',
          smsApiKey: '',
          smsSenderId: '',
          tuitionFees: defaultTuitionFees,
          principalNotices: [
            {
              id: 'N-1',
              date: new Date().toISOString().split('T')[0],
              title: `স্বাগতম নোটিশ - ${schoolName}`,
              content: `আমাদের নতুন স্মার্ট স্কুল পোর্টাল সিস্টেমে আপনাকে স্বাগতম। এখন থেকে এই পোর্টালের মাধ্যমে ডিজিটাল হাজিরা, ডায়েরি ও সার্বিক কাজ পরিচালনা করা হবে।`,
              author: adminName || 'প্রধান শিক্ষক'
            }
          ],
          payments: {}
        },
        lastModified: Date.now()
      };

      saveDatabase(db);
      console.log(`🎉 New school registered: ${schoolName} (ID: ${tenantId})`);

      res.json({
        success: true,
        tenantId,
        schoolName,
        message: 'সফলভাবে আপনার প্রতিষ্ঠানের অ্যাকাউন্ট তৈরি হয়েছে।'
      });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  // Verify school PIN login
  app.post('/api/tenant/login', (req, res) => {
    const { tenantId, password } = req.body;
    if (!tenantId || !password) {
      return res.status(400).json({ success: false, error: 'স্কুল আইডি এবং পিন কোড প্রদান করুন।' });
    }

    const db = loadDatabase();
    const tenant = db.tenants[tenantId];
    if (!tenant) {
      return res.status(404).json({ success: false, error: 'এই স্কুল অ্যাকাউন্টটি পাওয়া যায়নি।' });
    }

    const correctPass = tenant.settings?.appPassword || '1234';
    if (correctPass !== password) {
      return res.status(401).json({ success: false, error: 'ভুল পিন কোড! সঠিক পিন ব্যবহার করুন।' });
    }

    res.json({
      success: true,
      tenantId,
      schoolName: tenant.schoolName || tenant.settings?.schoolName || tenantId
    });
  });

  // Verify Super Admin Password
  app.post('/api/admin/login', (req, res) => {
    const { password } = req.body;
    const db = loadDatabase();
    const correctPass = db.superAdminPassword || 'admin';
    if (correctPass !== password) {
      return res.status(401).json({ success: false, error: 'ভুল সুপার এডমিন পাসওয়ার্ড!' });
    }
    res.json({ success: true });
  });

  // Get Super Admin overview of all schools
  app.post('/api/admin/overview', (req, res) => {
    const { password } = req.body;
    const db = loadDatabase();
    const correctPass = db.superAdminPassword || 'admin';
    if (correctPass !== password) {
      return res.status(401).json({ success: false, error: 'অননুমোদিত অ্যাক্সেস।' });
    }

    const tenantsList = Object.keys(db.tenants).map(tid => {
      const tenant = db.tenants[tid];
      return {
        id: tid,
        schoolName: tenant.schoolName || tenant.settings?.schoolName || tid,
        adminName: tenant.adminName || 'প্রধান শিক্ষক',
        phone: tenant.phone || 'N/A',
        password: tenant.settings?.appPassword || 'N/A',
        studentsCount: (tenant.students || []).length,
        attendanceCount: (tenant.attendance || []).length,
        diaryCount: (tenant.diary || []).length,
        lastModified: tenant.lastModified || 0
      };
    });

    res.json({ success: true, tenants: tenantsList });
  });

  // Delete a school tenant from Super Admin Panel
  app.post('/api/admin/delete-tenant', (req, res) => {
    const { password, tenantId } = req.body;
    const db = loadDatabase();
    const correctPass = db.superAdminPassword || 'admin';
    if (correctPass !== password) {
      return res.status(401).json({ success: false, error: 'অননুমোদিত অ্যাক্সেস।' });
    }

    if (tenantId === 'default') {
      return res.status(400).json({ success: false, error: 'মূল ডেমো স্কুলটি মুছে ফেলা সম্ভব নয়।' });
    }

    if (!db.tenants[tenantId]) {
      return res.status(404).json({ success: false, error: 'টার্গেট স্কুলটি খুঁজে পাওয়া যায়নি।' });
    }

    delete db.tenants[tenantId];
    saveDatabase(db);
    console.log(`🗑️ School deleted by Super Admin: ${tenantId}`);
    res.json({ success: true });
  });

  // Reset/Update a school's password from Super Admin Panel
  app.post('/api/admin/update-tenant-password', (req, res) => {
    const { password, tenantId, newPassword } = req.body;
    const db = loadDatabase();
    const correctPass = db.superAdminPassword || 'admin';
    if (correctPass !== password) {
      return res.status(401).json({ success: false, error: 'অননুমোদিত অ্যাক্সেস।' });
    }

    if (!db.tenants[tenantId]) {
      return res.status(404).json({ success: false, error: 'টার্গেট স্কুলটি খুঁজে পাওয়া যায়নি।' });
    }

    if (!newPassword || newPassword.length < 4) {
      return res.status(400).json({ success: false, error: 'পাসওয়ার্ড সর্বনিম্ন ৪ ডিজিটের হতে হবে।' });
    }

    db.tenants[tenantId].settings.appPassword = newPassword;
    db.tenants[tenantId].lastModified = Date.now();
    saveDatabase(db);
    console.log(`🔑 School ${tenantId} password updated by Super Admin to: ${newPassword}`);
    res.json({ success: true });
  });

  // Proxy endpoint to fetch QR Code from api.qrserver.com and return with CORS headers to allow direct download in iframe
  app.get('/api/qr-proxy', async (req, res) => {
    const { data } = req.query;
    if (!data) {
      return res.status(400).json({ success: false, error: 'Missing data query parameter' });
    }
    try {
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(data as string)}`;
      const response = await fetch(qrUrl);
      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Content-Disposition', `attachment; filename=qr_${data}.png`);
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.send(buffer);
    } catch (e: any) {
      console.error('QR Proxy failed:', e);
      res.status(500).json({ success: false, error: e.message });
    }
  });

  app.post('/api/sync', (req, res) => {
    const { data: incomingData, tenantId: bodyTenantId } = req.body;
    const tenantId = bodyTenantId || (req.query.tenantId as string) || 'default';
    if (!incomingData) {
      return res.status(400).json({ success: false, error: 'Empty or missing database payload.' });
    }
    const db = loadDatabase();
    if (!db.tenants[tenantId]) {
      return res.status(404).json({ success: false, error: 'টার্গেট স্কুল অ্যাকাউন্টটি পাওয়া যায়নি।' });
    }
    const currentTenantDB = db.tenants[tenantId];
    const mergedTenantDB = mergeDatabaseStates(incomingData, currentTenantDB);
    
    db.tenants[tenantId] = {
      ...mergedTenantDB,
      id: tenantId,
      schoolName: mergedTenantDB.settings?.schoolName || currentTenantDB.schoolName
    };
    
    const result = saveDatabase(db);
    res.json({ success: result });
  });

  // REST endpoints for server-side historical backups and recovery
  app.get('/api/backups', (req, res) => {
    try {
      const backupsDir = path.join(process.cwd(), 'backups');
      if (!fs.existsSync(backupsDir)) {
        return res.json({ success: true, backups: [] });
      }
      const files = fs.readdirSync(backupsDir)
        .filter(f => f.startsWith('school_db.bak.') && f.endsWith('.json'))
        .map(f => {
          const fullPath = path.join(backupsDir, f);
          const stat = fs.statSync(fullPath);
          return {
            filename: f,
            createdAt: stat.birthtime || stat.mtime,
            size: stat.size
          };
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      res.json({ success: true, backups: files });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  app.post('/api/restore-backup', (req, res) => {
    const { filename } = req.body;
    if (!filename) {
      return res.status(400).json({ success: false, error: 'Filename was not specified.' });
    }
    try {
      const backupFile = path.join(process.cwd(), 'backups', filename);
      if (!fs.existsSync(backupFile)) {
        return res.status(404).json({ success: false, error: 'Target backup file does not exist.' });
      }
      const raw = fs.readFileSync(backupFile, 'utf-8');
      fs.writeFileSync(DB_FILE, raw, 'utf-8');
      console.log(`Manual recovery triggered. Restored: ${filename}`);
      res.json({ success: true, data: JSON.parse(raw) });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  app.post('/api/delete-backup', (req, res) => {
    const { filename } = req.body;
    if (!filename) {
      return res.status(400).json({ success: false, error: 'Filename was not specified.' });
    }
    try {
      const backupFile = path.join(process.cwd(), 'backups', filename);
      if (!fs.existsSync(backupFile) || !filename.startsWith('school_db.bak.') || !filename.endsWith('.json')) {
        return res.status(400).json({ success: false, error: 'Invalid or missing file.' });
      }
      fs.unlinkSync(backupFile);
      console.log(`Backup deleted: ${filename}`);
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  // Enable hot integrations and fallback static paths depending on execution environment
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('Initiated development server with Vite hot middleware integration.');
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log('Serving production build optimized assets from static context folder.');
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart Attendance Server running on port ${PORT}`);
  });
}

startServer();
