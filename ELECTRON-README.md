# Micro Investment Simulator - Desktop Application

This is the desktop version of the Micro Investment Simulator, built with Electron.

## Development

### Prerequisites
- Node.js (v14 or higher)
- npm (v6 or higher)
- MongoDB (for the backend)

### Setup

1. **Install dependencies**
   ```bash
   # Install root dependencies
   npm install
   
   # Install frontend dependencies
   cd frontend
   npm install
   
   # Install backend dependencies
   cd ../backend
   npm install
   ```

2. **Environment Variables**
   - Create a `.env` file in the `backend` directory with the required environment variables
   - For development, the backend will run on `http://localhost:5000`

3. **Running in Development**
   ```bash
   # From the root directory
   npm run dev
   ```
   This will start:
   - The backend server on port 5000
   - The React development server on port 3000
   - The Electron app connected to the React dev server

## Building for Production

### Prerequisites
- All development prerequisites
- `electron-builder` (installed automatically as a dev dependency)

### Building

1. **Build the React App**
   ```bash
   # From the frontend directory
   npm run build
   ```

2. **Package the Application**
   ```bash
   # From the root directory
   npm run build
   ```
   This will create platform-specific installers in the `dist` directory.

### Build Options

- **Windows**: Creates an NSIS installer
- **macOS**: Creates a DMG file
- **Linux**: Creates AppImage and DEB packages

## Project Structure

- `/frontend` - React frontend application
- `/backend` - Node.js/Express backend server
- `main.js` - Main Electron process
- `preload.js` - Preload script for secure context isolation
- `package.json` - Root package configuration

## Security Considerations

- The application uses context isolation to protect against XSS attacks
- All Node.js integration is disabled in the renderer process
- Sensitive operations are performed in the main process

## License

[Your License Here]
