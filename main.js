const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const isDev = require('electron-is-dev');
const { spawn } = require('child_process');

let mainWindow;
let backendProcess;

// Function to start backend silently
function startBackend() {
  if (isDev) return; // In dev, we'll start the backend separately

  const backendPath = path.join(__dirname, 'backend', 'server.js');
  
  // Platform-specific spawn options
  const spawnOptions = {
    env: { ...process.env, NODE_ENV: 'production' },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true
  };

  // Windows-specific options to hide the terminal window
  if (process.platform === 'win32') {
    spawnOptions.windowsHide = true;
    spawnOptions.detached = false;
    spawnOptions.creationFlags = 0x08000000; // CREATE_NO_WINDOW
  } else {
    spawnOptions.detached = true;
  }

  try {
    backendProcess = spawn('node', [backendPath], spawnOptions);

    // Log backend output to main process console
    backendProcess.stdout.on('data', (data) => {
      console.log(`[Backend] ${data}`);
    });

    backendProcess.stderr.on('data', (data) => {
      console.error(`[Backend Error] ${data}`);
    });

    backendProcess.on('error', (err) => {
      console.error('Failed to start backend process:', err);
    });

    backendProcess.on('close', (code, signal) => {
      if (code !== null) {
        console.log(`Backend process exited with code ${code}`);
      } else {
        console.log(`Backend process was killed with signal ${signal}`);
      }
      
      // If the app is still running, try to restart the backend
      if (!app.isQuitting) {
        console.log('Attempting to restart backend...');
        setTimeout(startBackend, 1000);
      }
    });

    // Handle process exit
    process.on('exit', cleanupBackend);
    
  } catch (error) {
    console.error('Error starting backend process:', error);
  }
}

// Cleanup function to ensure backend process is terminated
function cleanupBackend() {
  if (backendProcess) {
    console.log('Cleaning up backend process...');
    if (process.platform === 'win32') {
      // On Windows, we need to kill the process tree
      const { exec } = require('child_process');
      exec(`taskkill /F /T /PID ${backendProcess.pid}`, (err) => {
        if (err) console.error('Failed to kill backend process:', err);
      });
    } else {
      // On Unix-like systems
      process.kill(-backendProcess.pid, 'SIGKILL');
    }
    backendProcess = null;
  }
}

// Create the main application window
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 1000,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      webSecurity: !isDev
    },
    icon: path.join(__dirname, 'assets/icon.png'),
    show: false // Don't show until ready-to-show
  });

  // Load the frontend
  const startUrl = isDev 
    ? 'http://localhost:3000' 
    : `file://${path.join(__dirname, 'frontend/build/index.html')}`;
  
  mainWindow.loadURL(startUrl);

  // Show window when content is loaded
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    if (isDev) {
      mainWindow.webContents.openDevTools({ mode: 'detach' });
    }
  });

  // Handle window closed
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Handle window close event
  mainWindow.on('close', (e) => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}

// App event handlers
app.whenReady().then(() => {
  // Start the backend in production
  if (!isDev) {
    startBackend();
  }
  
  createWindow();

  // Recreate window on macOS when dock icon is clicked
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Quit when all windows are closed, except on macOS
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Handle before quitting
app.on('before-quit', () => {
  app.isQuitting = true;
  cleanupBackend();
});

// Handle any uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
});

// Handle any unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});
