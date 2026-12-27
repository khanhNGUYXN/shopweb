// Import React và hook useParams để đọc tham số danh mục từ URL
import React from 'react';
import { useParams } from 'react-router-dom';

// Bảng ánh xạ slug danh mục trên URL sang tên tiếng Việt có dấu để hiển thị
const categoryMap: Record<string, string> = {
  aokhoac: 'Áo Khoác',
  aothun: 'Áo Thun',
  somi: 'Sơ Mi',
  // ... thêm các danh mục khác
};

const CategoryBreadcrumb: React.FC = () => {
  // Lấy tham số 'category' từ URL
  const { category } = useParams();

  // Map sang tên hiển thị đẹp, nếu không có thì trả về category gốc
  const categoryName = categoryMap[category || ''] || category;

  // Render thanh điều hướng breadcrumb hiển thị danh mục hiện tại
  return (
    <div className="breadcrumb">
      Trang chủ / Danh mục / <strong>{categoryName}</strong>
    </div>
  );
};

export default CategoryBreadcrumb;
