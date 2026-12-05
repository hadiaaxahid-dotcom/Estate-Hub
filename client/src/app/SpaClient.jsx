'use client';

import App from '../App';
import { ThemeProvider } from '../context/ThemeContext';

export default function SpaClient() {
  return (
    <ThemeProvider>
      <App />
    </ThemeProvider>
  );
}
