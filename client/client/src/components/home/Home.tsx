// src/pages/Home.tsx
import React from 'react';
import Banner from '../banner/Banner';
import NewProducts from '../product/NewProducts';
import RecommendedProducts from '../product/RecommendedProducts';
import About from '../about/About';

const Home: React.FC = () => {
  return (
    <>
      <Banner />
      {/* Sản phẩm mới ngay dưới banner */}
      <NewProducts />
      {/* Gợi ý sản phẩm cá nhân hóa (lịch sử mua hàng / lịch sử xem / phổ biến) */}
      <RecommendedProducts limit={8} />
      <About />
    </>
  );
};

export default Home;
