import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';


const container = document.getElementById('root');
if (!container) {
// Helpful readable error instead of cryptic crash
console.error('Could not find #root element in DOM. Make sure public/index.html exists and has <div id="root"></div>');
} else {
const root = createRoot(container);
root.render(
<React.StrictMode>
<App />
</React.StrictMode>
);
}