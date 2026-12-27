// Import React, axios gọi API, hook đọc query params/Link và CSS module của trang đặt lại mật khẩu
import React, { useState } from 'react';
import axios from 'axios';
import { useSearchParams, Link } from 'react-router-dom';
import styles from './ResetPassword.module.css';

const ResetPassword: React.FC = () => {
  // State lưu mật khẩu mới, xác nhận mật khẩu, thông báo kết quả và trạng thái hoàn tất
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  // Đọc token đặt lại mật khẩu từ query string (?token=...) trên URL
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  // Xử lý submit form đặt lại mật khẩu và gửi yêu cầu tới backend
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Kiểm tra hai trường mật khẩu có khớp nhau không trước khi gọi API
    if (newPassword !== confirmPassword) {
      setMessage('Mật khẩu không khớp. Vui lòng kiểm tra lại.');
      return;
    }

    try {
      // Gọi API POST /auth/reset-password với query params gồm token và newPassword
      const response = await axios.post('http://localhost:8080/auth/reset-password', null, {
        params: { token, newPassword }
      });
      // Kiểm tra nội dung phản hồi từ backend để cập nhật trạng thái thành công hoặc hiển thị thông báo
      if (response.data === "Đặt lại mật khẩu thành công.") {
        setIsSubmitted(true);
        setMessage(response.data);
      } else {
        setMessage(response.data);
      }
    } catch (error) {
      console.error('Error resetting password', error);
      setMessage('Có lỗi xảy ra, vui lòng thử lại sau.');
    }
  };

  // Render giao diện thông báo thành công hoặc form nhập mật khẩu mới
  return (
    <div className={styles.resetContainer}>
      <h2 className={styles.title}>Đặt Lại Mật Khẩu</h2>
      {isSubmitted ? (
        <>
          <p className={styles.message}>Đổi mật khẩu thành công</p>
          <div className={styles.backToLogin}>
            <Link to="/login">Quay lại đăng nhập</Link>
          </div>
        </>
      ) : (
        <>
          <form onSubmit={handleSubmit} className={styles.form}>
            <input type="hidden" name="token" value={token} />
            <div className={styles.inputWrapper}>
              <label htmlFor="newPassword" className={styles.label}>Mật khẩu mới:</label>
              <input
                type="password"
                id="newPassword"
                name="newPassword"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                className={styles.input}
              />
            </div>
            <div className={styles.inputWrapper}>
              <label htmlFor="confirmPassword" className={styles.label}>Xác nhận mật khẩu mới:</label>
              <input
                type="password"
                id="confirmPassword"
                name="confirmPassword"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className={styles.input}
              />
            </div>
            <button type="submit" className={styles.button}>Đổi mật khẩu</button>
          </form>
          {message && <p className={styles.message}>{message}</p>}
        </>
      )}
    </div>
  );
};

export default ResetPassword;
