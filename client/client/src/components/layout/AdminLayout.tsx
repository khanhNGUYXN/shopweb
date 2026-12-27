// AdminLayout.tsx
// Import React, Outlet và trang giao diện quản trị AdminPage
import React from 'react';
import { Outlet } from 'react-router-dom';
import AdminPage from '../../admin/AdminPage';

const AdminLayout: React.FC = () => {
  // Render layout bao ngoài khu vực quản trị viên (/admin)
  return (
    <>
      <AdminPage />
      
    </>
  );
};

export default AdminLayout;
