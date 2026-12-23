// ProtectedRoute.tsx
import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRoles?: string[];
}

interface DecodedToken {
  roles?: string[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, requiredRoles }) => {
  const [isValid, setIsValid] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');

    if (!token) {
      setIsLoading(false);
      setIsValid(false);
      return;
    }

    fetch('http://localhost:8080/auth/introspect', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ token }),
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error('Token invalid');
        }
        return response.json();
      })
      .then((data) => {
        if (data && data.valid) {
          // Lấy roles từ server response hoặc decode từ token
          const serverRoles: string[] = data.roles || [];
          if (requiredRoles && requiredRoles.length > 0) {
            try {
              let tokenRoles = serverRoles;
              if (!tokenRoles.length) {
                const decoded: DecodedToken = jwtDecode(token);
                tokenRoles = decoded.roles || [];
              }
              const hasRequired = requiredRoles.some(role => tokenRoles.includes(role));
              setIsValid(hasRequired);
              if (!hasRequired) {
                // Không có quyền phù hợp -> xóa token để tránh loop
                localStorage.removeItem('accessToken');
                localStorage.removeItem('refreshToken');
              }
            } catch (error) {
              console.error('Error decoding token:', error);
              localStorage.removeItem('accessToken');
              localStorage.removeItem('refreshToken');
              setIsValid(false);
            }
          } else {
            setIsValid(true);
          }
        } else {
          // Token không còn hợp lệ trên server (server restart / expired) -> xóa cache token
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          setIsValid(false);
        }
        setIsLoading(false);
      })
      .catch((error) => {
        console.error('Error validating token:', error);
        // Lỗi kết nối hoặc server restart -> xóa cache token
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        setIsValid(false);
        setIsLoading(false);
      });
  }, [requiredRoles]);

  if (isLoading) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Đang xác thực thông tin...</div>;
  }

  if (!isValid) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
