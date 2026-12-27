// Import React, hook useState, điều hướng từ react-router-dom và file CSS của form đổi mật khẩu
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./ChangePassword.css"

// Định nghĩa props truyền vào component ChangePasswordForm
interface ChangePasswordFormProps {
  userId: number;
  onCancel: () => void;
}

const ChangePasswordForm: React.FC<ChangePasswordFormProps> = ({ userId, onCancel }) => {
  // Hook điều hướng và các state lưu mật khẩu cũ, mật khẩu mới, xác nhận mật khẩu
  const navigate = useNavigate();
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Xử lý submit form đổi mật khẩu và gọi API backend
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // Kiểm tra mật khẩu mới có khớp không
    if (newPassword !== confirmPassword) {
      alert("Mật khẩu mới không khớp!");
      return;
    }

    // Lấy token để gửi API
    const token = localStorage.getItem('accessToken');
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      // Gọi API PUT /users/{userId}/password kèm Bearer token và payload mật khẩu (oldPassword, newPassword, confirmPassword)
      const response = await fetch(`http://localhost:8080/users/${userId}/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ oldPassword, newPassword, confirmPassword }),
      });

      // Xử lý phản hồi lỗi từ backend nếu HTTP status không thành công
      if (!response.ok) {
        const errorData = await response.json();
        // Nếu thông báo lỗi chứa "Mật khẩu cũ không đúng" thì alert thông báo đó
        if (errorData.message && errorData.message.includes("Mật khẩu cũ không đúng")) {
          throw new Error("Mật khẩu cũ không đúng");
        }
        // Nếu không, hiển thị thông báo lỗi mặc định
        throw new Error(errorData.message || "Đổi mật khẩu thất bại");
      }

      alert("Đổi mật khẩu thành công!");
      onCancel();
    } catch (error: any) {
        console.error("Lỗi khi đổi mật khẩu:", error);
        alert(error.message);
    }
  };

  // Render giao diện form đổi mật khẩu
  return (
    <div className="change-password-form">
      <h3>Đổi mật khẩu</h3>
      <form onSubmit={handleSubmit}>
        {/* Trường nhập mật khẩu cũ */}
        <div>
          <label>Mật khẩu cũ:</label>
          <input
            type="password"
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
          />
        </div>
        {/* Trường nhập mật khẩu mới */}
        <div>
          <label>Mật khẩu mới:</label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </div>
        {/* Trường xác nhận mật khẩu mới */}
        <div>
          <label>Xác nhận mật khẩu mới:</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </div>
        {/* Nhóm nút xác nhận đổi mật khẩu hoặc hủy bỏ */}
        <div className="change-password-buttons">
          <button type="submit">Đổi mật khẩu</button>
          <button type="button" onClick={onCancel}>Hủy</button>
        </div>
      </form>
    </div>
  );
};

export default ChangePasswordForm;
