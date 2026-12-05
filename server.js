const express = require('express');
const multer = require('multer');
const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');

const app = express();
const upload = multer({ dest: 'uploads/' });

app.use(express.static('public'));

// Persistent Android /data directory & mapped /sdcard/Download directory
const storageDir = path.join(__dirname, 'android_data');
const downloadsDir = path.join(storageDir, 'media', '0', 'Download');

if (!fs.existsSync(storageDir)) fs.mkdirSync(storageDir, { recursive: true });
if (!fs.existsSync(downloadsDir)) fs.mkdirSync(downloadsDir, { recursive: true });

function connectAdb(callback) {
  exec('adb connect localhost:5555', (err, stdout, stderr) => {
    callback(err, stdout || stderr);
  });
}

// 1. Upload & Install APK (e.g., VidMate)
app.post('/api/install-apk', upload.single('apk'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No APK file uploaded.' });
  }

  const apkPath = path.resolve(req.file.path);

  connectAdb(() => {
    exec(`adb -s localhost:5555 install -r "${apkPath}"`, (error, stdout, stderr) => {
      fs.unlinkSync(apkPath);

      if (error || stdout.includes('Failure')) {
        return res.status(500).json({
          error: 'Failed to install APK',
          details: stderr || stdout
        });
      }

      res.json({
        message: 'APK installed! Launch it on the Android screen.',
        output: stdout.trim()
      });
    });
  });
});

// 2. List files saved in Android's /sdcard/Download (recursive to catch VidMate subfolders)
function scanFiles(dir, baseDir = dir) {
  if (!fs.existsSync(dir)) return [];
  let results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(scanFiles(fullPath, baseDir));
    } else {
      const stats = fs.statSync(fullPath);
      results.push({
        name: entry.name,
        relativePath: path.relative(baseDir, fullPath).replace(/\\/g, '/'),
        sizeMB: (stats.size / (1024 * 1024)).toFixed(2),
        modified: stats.mtime
      });
    }
  }
  return results.sort((a, b) => new Date(b.modified) - new Date(a.modified));
}

app.get('/api/downloads', (req, res) => {
  try {
    const files = scanFiles(downloadsDir);
    res.json({ files });
  } catch (err) {
    res.status(500).json({ error: 'Could not read internal storage directory.' });
  }
});

// 3. Download a saved video/file from Android internal storage to the user's browser
app.get('/api/downloads/file', (req, res) => {
  const relPath = req.query.path;
  if (!relPath) return res.status(400).json({ error: 'Missing file path.' });

  const resolvedPath = path.resolve(downloadsDir, relPath);
  // Prevent directory traversal outside downloadsDir
  if (!resolvedPath.startsWith(path.resolve(downloadsDir))) {
    return res.status(403).json({ error: 'Access denied.' });
  }

  if (!fs.existsSync(resolvedPath)) {
    return res.status(404).json({ error: 'File not found.' });
  }

  res.download(resolvedPath);
});

// 4. Delete a file from Android internal storage to free space
app.delete('/api/downloads/file', (req, res) => {
  const relPath = req.query.path;
  if (!relPath) return res.status(400).json({ error: 'Missing file path.' });

  const resolvedPath = path.resolve(downloadsDir, relPath);
  if (!resolvedPath.startsWith(path.resolve(downloadsDir))) {
    return res.status(403).json({ error: 'Access denied.' });
  }

  if (fs.existsSync(resolvedPath)) {
    fs.unlinkSync(resolvedPath);
  }
  res.json({ message: 'File deleted.' });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Web Android Emulator running at http://localhost:${PORT}`);
});
