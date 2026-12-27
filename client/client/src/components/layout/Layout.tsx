// Import React, Outlet hiển thị route con và các thành phần khung chung (Header, Footer, Chatbot)
import React from 'react';
import { Outlet } from 'react-router-dom';
import Header from '../header/Header';
import Footer from '../footer/Footer';
import ChatbotAssistant from '../ChatbotAssistant';

const Layout: React.FC = () => {
  // Render bố cục chung cho toàn bộ trang khách hàng gồm Header, nội dung trang con, Footer và Chatbot nổi
  return (
    <>
      <Header />
      <main>
        <Outlet /> {/* Nơi chứa nội dung của các trang con */}
      </main>
      <Footer />
        <ChatbotAssistant />
    </>
  );
};

export default Layout;
