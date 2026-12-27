// Import React, hooks (useState, useEffect), điều hướng và stylesheet của trang chỉnh sửa hồ sơ
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./EditProfilePage.css";

// Định nghĩa props nhận thông tin user ban đầu và callback khi hủy chỉnh sửa
interface EditProfileProps {
  user: {
    id?: number;
    full_name: string | null;
    address: string | null;
    phone_number: string | null;
    email: string;
    dateOfBirth: string | null;
    username: string;
  };
  onCancel: () => void;
}

const EditProfilePage: React.FC<EditProfileProps> = ({ user: initialUser, onCancel }) => {
  // State lưu thông tin user đang chỉnh sửa, trạng thái loading, accessToken và hook điều hướng
  const [user, setUser] = useState(initialUser);
  const [loading, setLoading] = useState(true);
  const token = localStorage.getItem("accessToken");
  const navigate = useNavigate();

  // Gọi API lấy user.id từ backend theo username khi component mount hoặc token thay đổi
  useEffect(() => {
    if (!token) {
      console.error("Không tìm thấy token! Người dùng chưa đăng nhập.");
      return;
    }

    const fetchUserId = async () => {
      try {
        // Gửi GET /users/username/{username} kèm Authorization Bearer token để lấy thông tin id
        const response = await fetch(`http://localhost:8080/users/username/${initialUser.username}`, {
          headers: {
            "Authorization": `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          setUser((prevUser) => ({ ...prevUser, id: data.id }));
        } else {
          console.error("Không tìm thấy ID");
        }
      } catch (error) {
        console.error("Lỗi khi lấy ID:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserId();
  }, [initialUser.username, token]);

  // Cập nhật state user khi thay đổi giá trị các ô input (chuyển dateOfBirth sang định dạng ISO)
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setUser((prevState) => ({
      ...prevState,
      [name]: name === "dateOfBirth" ? new Date(value).toISOString() : value,
    }));
  };

  // Xử lý submit form: gọi API cập nhật thông tin cá nhân lên backend
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user.id) {
      alert("Không tìm thấy ID người dùng!");
      return;
    }

    if (!token) {
      alert("Bạn chưa đăng nhập. Vui lòng đăng nhập lại!");
      return;
    }

    try {
      // Gọi API PUT /users/{userId}/info kèm Bearer token và dữ liệu user JSON
      const response = await fetch(`http://localhost:8080/users/${user.id}/info`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify(user),
      });

      // Xử lý kết quả trả về: tải lại trang nếu thành công hoặc hiển thị thông báo lỗi
      if (response.ok) {
        alert("Cập nhật thành công!");
        navigate(0); // Reset lại trang useraccount
      } else {
        const errorData = await response.json();
        alert(`Cập nhật thất bại! Lỗi: ${errorData.message}`);
      }
    } catch (error) {
      console.error("Lỗi khi cập nhật thông tin:", error);
      alert("Đã xảy ra lỗi!");
    }
  };

  // Xử lý khi bấm nút Hủy: làm mới lại trang tài khoản
  const handleCancel = () => {
    navigate(0); // Reset lại trang useraccount
  };

  // Hiển thị trạng thái đang tải trong lúc chờ API lấy id
  if (loading) return <p>Đang tải dữ liệu...</p>;

  // Render form chỉnh sửa thông tin cá nhân
  return (
    <div className="edit-profile-container">
      <h2>Chỉnh sửa thông tin cá nhân</h2>
      <form className="edit-profile-form" onSubmit={handleSubmit}>
        {/* Nhập họ tên */}
        <div className="form-group">
          <span className="icon"><i className="fa fa-user" /></span>
          <input type="text" name="full_name" value={user.full_name || ""} onChange={handleChange} placeholder="Họ tên" />
        </div>
        {/* Nhập địa chỉ */}
        <div className="form-group">
          <span className="icon"><i className="fa fa-map-marker-alt" /></span>
          <input type="text" name="address" value={user.address || ""} onChange={handleChange} placeholder="Địa chỉ" />
        </div>
        {/* Nhập số điện thoại */}
        <div className="form-group">
          <span className="icon"><i className="fa fa-phone" /></span>
          <input type="text" name="phone_number" value={user.phone_number || ""} onChange={handleChange} placeholder="Số điện thoại" />
        </div>
        {/* Nhập email */}
        <div className="form-group">
          <span className="icon"><i className="fa fa-envelope" /></span>
          <input type="text" name="email" value={user.email} onChange={handleChange} placeholder="Email" />
        </div>
        {/* Chọn ngày sinh */}
        <div className="form-group">
            <span className="icon"><i className="fa fa-calendar-alt" /></span>
            <input 
                type="date" 
                name="dateOfBirth"
                value={user.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split("T")[0] : ""}
                onChange={handleChange}
                placeholder="Ngày sinh"
            />
        </div>
        {/* Các nút lưu thay đổi hoặc hủy */}
        <div className="form-group form-actions">
          <button type="submit">Lưu thay đổi</button>
          <button type="button" onClick={handleCancel}>Hủy</button>
        </div>
      </form>
    </div>
  );
};

export default EditProfilePage;
