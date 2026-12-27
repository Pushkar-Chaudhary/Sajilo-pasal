import React from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import App, { CrashPage } from './App.jsx';
import './styles/fonts.css';
import './styles/base.css';
import './styles/store.css';

// A data router (with every route still declared in App) enables view transitions between pages.
const router = createBrowserRouter([{ path: '*', element: <App />, errorElement: <CrashPage /> }]);

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
);
