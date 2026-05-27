const fs = require('fs');
const path = require('path');
const { notarize } = require('electron-notarize');
const { build } = require('../package.json');

exports.default = async function afterPack(context) {
  const { electronPlatformName, appOutDir } = context;
  const appName = context.packager.appInfo.productFilename;
  
  // Only run on macOS
  if (electronPlatformName === 'darwin') {
    const appPath = path.join(appOutDir, `${appName}.app`);
    
    // Ensure the app bundle exists
    if (!fs.existsSync(appPath)) {
      throw new Error(`Cannot find application at: ${appPath}`);
    }

    console.log(`AfterPack: Preparing ${appName} for notarization`);
    
    // Only notarize the app if we're building for production and have the required environment variables
    if (process.env.CSC_IDENTITY_AUTO_DISCOVERY === 'false') {
      console.log('Skipping notarization: CSC_IDENTITY_AUTO_DISCOVERY is set to false');
      return;
    }

    if (!process.env.APPLE_ID || !process.env.APPLE_ID_PASSWORD) {
      console.warn('APPLE_ID and APPLE_ID_PASSWORD environment variables are required for notarization');
      return;
    }

    console.log(`AfterPack: Notarizing ${appName}`);
    
    try {
      await notarize({
        appBundleId: build.appId,
        appPath: appPath,
        appleId: process.env.APPLE_ID,
        appleIdPassword: process.env.APPLE_ID_PASSWORD,
        // Required for 2FA accounts
        ascProvider: process.env.APPLE_TEAM_ID
      });
      
      console.log(`AfterPack: ${appName} notarized successfully`);
    } catch (error) {
      console.error('AfterPack: Notarization failed:', error);
      throw error;
    }
  }
  
  // Windows specific post-packaging tasks
  if (electronPlatformName === 'win32') {
    console.log('AfterPack: Running Windows-specific post-packaging tasks');
    // Add any Windows-specific post-packaging code here
  }
  
  // Linux specific post-packaging tasks
  if (electronPlatformName === 'linux') {
    console.log('AfterPack: Running Linux-specific post-packaging tasks');
    // Add any Linux-specific post-packaging code here
  }
};
