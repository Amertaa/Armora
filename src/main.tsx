import React from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import App from './App';
import { preloadWhenIdle, routes } from './routes';
import '@fontsource-variable/manrope';
import './styles/tokens.css';
import './styles/global.css';
import './styles/shop.css';

const router = createBrowserRouter(routes);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App router={router} />
  </React.StrictMode>,
);

preloadWhenIdle();
