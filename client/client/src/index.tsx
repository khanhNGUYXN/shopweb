// Import React, ReactDOM, BrowserRouter để hỗ trợ định tuyến và component gốc App
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';

// Khởi tạo root DOM và render toàn bộ ứng dụng được bọc trong BrowserRouter
const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);
root.render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);

// Đo lường hiệu năng Web Vitals của ứng dụng
reportWebVitals();
