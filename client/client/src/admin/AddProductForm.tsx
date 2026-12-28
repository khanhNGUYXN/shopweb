// Import React hooks, axios gọi API backend và CSS Module
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import styles from './AddProductForm.module.css';

// Interface mô tả Danh mục và Chi nhánh/Kho hàng
interface Category {
  id: number;
  name: string;
}

interface Branch {
  id: number;
  name: string;
  phoneNumber?: string;
  address?: string;
}

const AddProductForm: React.FC = () => {
  // State lưu thông tin sản phẩm, biến thể size/color, danh sách ảnh và thông báo
  const [product, setProduct] = useState({
    name: '',
    description: '',
    price: '',
    quantity: 0,
    categories: [] as Category[]
  });
  // Chuyển phần sizes và colors sang bên phải
  const [sizes, setSizes] = useState<string[]>([]);
  const [colors, setColors] = useState<string[]>([]);
  
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [message, setMessage] = useState<string>('');

  // States quản lý kho và chi nhánh
  const [branches, setBranches] = useState<Branch[]>([]);
  const [warehouseChoice, setWarehouseChoice] = useState<string>('all');
  const [branchStocks, setBranchStocks] = useState<{ [branchId: number]: number }>({});
  const [singleBranchQty, setSingleBranchQty] = useState<number>(0);

  // Lấy accessToken từ localStorage để xác thực header khi gọi API admin
  const getToken = () => localStorage.getItem('accessToken') || '';

  // Khởi tạo dữ liệu: gọi GET /categories/all (kèm header accesstoken) và GET /branches/all
  useEffect(() => {
    axios
      .get('http://localhost:8080/categories/all', {
        headers: {
          accesstoken: getToken()
        }
      })
      .then(response => {
        const data = response.data;
        const categoriesArray = Array.isArray(data) ? data : (data.data ? data.data : []);
        setCategories(categoriesArray);
      })
      .catch(error => {
        console.error('Lỗi khi lấy danh sách categories:', error);
      });

    // Lấy danh sách chi nhánh / kho
    axios
      .get('http://localhost:8080/branches/all')
      .then(response => {
        const branchList = response.data?.data || [];
        setBranches(branchList);
        const initialStocks: { [id: number]: number } = {};
        branchList.forEach((b: Branch) => {
          initialStocks[b.id] = 0;
        });
        setBranchStocks(initialStocks);
      })
      .catch(error => {
        console.error('Lỗi khi lấy danh sách chi nhánh:', error);
      });
  }, []);

  // Xử lý thay đổi giá trị các trường input văn bản của sản phẩm
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setProduct(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Tính tổng số lượng tồn kho toàn chuỗi
  const calculateTotalStock = (): number => {
    if (warehouseChoice === 'all') {
      return Object.values(branchStocks).reduce((sum, qty) => sum + (Number(qty) || 0), 0);
    }
    return Number(singleBranchQty) || 0;
  };

  // Cập nhật số lượng tồn kho cho từng chi nhánh hoặc chọn phương thức nhập kho
  const handleBranchStockChange = (branchId: number, val: number) => {
    setBranchStocks(prev => ({
      ...prev,
      [branchId]: Math.max(0, val)
    }));
  };

  const handleWarehouseChoiceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setWarehouseChoice(e.target.value);
  };

  // Xử lý thay đổi kích thước
  const handleAddSize = () => {
    setSizes(prev => [...prev, '']);
  };

  const handleSizeChange = (index: number, value: string) => {
    const updatedSizes = [...sizes];
    updatedSizes[index] = value;
    setSizes(updatedSizes);
  };

  // Xử lý thay đổi màu sắc
  const handleAddColor = () => {
    setColors(prev => [...prev, '']);
  };

  const handleColorChange = (index: number, value: string) => {
    const updatedColors = [...colors];
    updatedColors[index] = value;
    setColors(updatedColors);
  };

  // Chọn danh mục sản phẩm và lưu các file ảnh được chọn để preview/upload
  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedCategoryId = parseInt(e.target.value);
    const selectedCategory = categories.find(c => c.id === selectedCategoryId);
    if (selectedCategory) {
      setProduct(prev => ({
        ...prev,
        categories: [selectedCategory]
      }));
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      if (files.length > 5) {
        alert('Tối đa chỉ được chọn 5 ảnh cho mỗi sản phẩm.');
        setSelectedImages(files.slice(0, 5));
        return;
      }
      setSelectedImages(files);
    }
  };

  // Xử lý submit form: tạo sản phẩm qua POST /products/add rồi upload ảnh qua POST /api/v1/images/upload/{id}
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedImages.length < 1 || selectedImages.length > 5) {
      alert('Vui lòng chọn từ 1 đến 5 ảnh cho mỗi sản phẩm.');
      return;
    }

    const totalStock = calculateTotalStock();

    // Chuẩn bị phân bổ tồn kho theo từng kho / chi nhánh
    let finalBranchStocks: { [branchId: number]: number } = {};
    if (warehouseChoice === 'all') {
      finalBranchStocks = { ...branchStocks };
    } else {
      const chosenBranchId = Number(warehouseChoice);
      branches.forEach(b => {
        finalBranchStocks[b.id] = b.id === chosenBranchId ? (Number(singleBranchQty) || 0) : 0;
      });
    }

    // Tạo payload theo định dạng JSON yêu cầu
    const payload = {
      name: product.name,
      price: Number(product.price),
      description: product.description,
      stockQuantity: totalStock,
      branchId: warehouseChoice !== 'all' ? Number(warehouseChoice) : null,
      branchStocks: finalBranchStocks,
      category_id: product.categories.length > 0 ? { name: product.categories[0].name } : null,
      sizes: sizes.map(size => ({ name: size })),
      colors: colors.map(color => ({ name: color }))
    };

    try {
      // Gửi JSON thông tin sản phẩm và phân bổ tồn kho lên backend kèm header accesstoken
      const response = await axios.post('http://localhost:8080/products/add', payload, {
        headers: {
          'Content-Type': 'application/json',
          accesstoken: getToken()
        }
      });
      const createdProduct = response.data.data;
      console.log('Sản phẩm đã được thêm:', createdProduct);
      alert('Sản phẩm đã được thêm thành công!');
      // Upload ảnh nếu có
      if (selectedImages.length > 0) {
        const formData = new FormData();
        selectedImages.forEach(image => {
          formData.append('files', image);
        });
        const uploadUrl = `http://localhost:8080/api/v1/images/upload/${createdProduct.id}`;
        await axios.post(uploadUrl, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
            accesstoken: getToken()
          }
        });
      }
      // Reset form
      setProduct({
        name: '',
        description: '',
        price: '',
        quantity: 0,
        categories: []
      });
      const initialStocks: { [id: number]: number } = {};
      branches.forEach(b => {
        initialStocks[b.id] = 0;
      });
      setBranchStocks(initialStocks);
      setSingleBranchQty(0);
      setWarehouseChoice('all');
      setSizes([]);
      setColors([]);
      setSelectedImages([]);
      setMessage('Sản phẩm đã được thêm thành công!');
    } catch (error: any) {
      console.error('Lỗi khi thêm sản phẩm hoặc upload ảnh:', error.response || error.message);
      alert('Có lỗi xảy ra khi thêm sản phẩm hoặc upload ảnh.');
    }
  };

  const selectedBranchObj = branches.find(b => b.id === Number(warehouseChoice));

  // Render giao diện form thêm sản phẩm gồm cột trái (thông tin, kho) và cột phải (size, màu, ảnh)
  return (
    <div className={styles.container}>
      <h2 className={styles.title}>Thêm Sản Phẩm Mới</h2>
      <form onSubmit={handleSubmit} className={styles.form}>
        <div className={styles.formContainer}>
          {/* Cột bên trái: Các thông tin chung */}
          <div className={styles.leftSide}>
            <div className={styles.formGroup}>
              <label htmlFor="name">Tên Sản Phẩm:</label>
              <input
                type="text"
                id="name"
                name="name"
                value={product.name}
                onChange={handleInputChange}
                required
              />
            </div>
            <div className={styles.formGroup}>
              <label htmlFor="description">Mô Tả:</label>
              <textarea
                id="description"
                name="description"
                value={product.description}
                onChange={handleInputChange}
                required
              />
            </div>
            <div className={styles.formGroup}>
              <label htmlFor="price">Giá:</label>
              <input
                type="text"
                id="price"
                name="price"
                value={product.price}
                onChange={handleInputChange}
                required
              />
            </div>

            {/* Chọn Kho Thêm Sản Phẩm & Phân Bổ Tồn Kho */}
            <div className={styles.formGroup}>
              <label htmlFor="warehouseChoice">Chọn Kho Nhập Hàng:</label>
              <select
                id="warehouseChoice"
                value={warehouseChoice}
                onChange={handleWarehouseChoiceChange}
                className={styles.warehouseSelect}
              >
                <option value="all">Phân bổ tồn kho theo từng kho / chi nhánh</option>
                {branches.map(b => (
                  <option key={b.id} value={b.id}>
                    Kho: {b.name}
                  </option>
                ))}
              </select>

              <div className={styles.warehouseAllocationBox}>
                {warehouseChoice === 'all' ? (
                  <>
                    <p className={styles.warehouseBoxNotice}>
                      Nhập số lượng tồn kho tương ứng cho từng kho chi nhánh:
                    </p>
                    {branches.length === 0 ? (
                      <p className={styles.emptyBranchNotice}>Đang tải danh sách kho...</p>
                    ) : (
                      branches.map(b => (
                        <div key={b.id} className={styles.branchStockRow}>
                          <label htmlFor={`branch-stock-${b.id}`}>{b.name}:</label>
                          <input
                            type="number"
                            id={`branch-stock-${b.id}`}
                            min="0"
                            value={branchStocks[b.id] !== undefined ? branchStocks[b.id] : 0}
                            onChange={(e) => handleBranchStockChange(b.id, parseInt(e.target.value) || 0)}
                            className={styles.stockInputPerBranch}
                          />
                        </div>
                      ))
                    )}
                    <div className={styles.totalStockDisplay}>
                      Tổng tồn kho toàn chuỗi: <strong>{calculateTotalStock()} chiếc</strong>
                    </div>
                  </>
                ) : (
                  <>
                    <div className={styles.branchStockRow}>
                      <label htmlFor="singleBranchQty">
                        Số lượng nhập vào kho "{selectedBranchObj?.name || 'kho đã chọn'}":
                      </label>
                      <input
                        type="number"
                        id="singleBranchQty"
                        min="0"
                        value={singleBranchQty}
                        onChange={(e) => setSingleBranchQty(Math.max(0, parseInt(e.target.value) || 0))}
                        className={styles.stockInputPerBranch}
                        required
                      />
                    </div>
                    <p className={styles.singleBranchNotice}>
                      Sản phẩm sẽ được lưu <strong>{singleBranchQty} chiếc</strong> tại {selectedBranchObj?.name}. Tồn kho ở các kho còn lại sẽ là 0 chiếc.
                    </p>
                    <div className={styles.totalStockDisplay}>
                      Tổng tồn kho sản phẩm: <strong>{singleBranchQty} chiếc</strong>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="category">Chọn Category:</label>
              <select className={styles.selectedCategory} onChange={handleCategoryChange} required value={product.categories.length > 0 ? product.categories[0].id : ''}>
                <option value="">Chọn một category</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>
          {/* Cột bên phải: Kích thước, màu sắc, category, và ảnh */}
          <div className={styles.rightSide}>
            <div className={styles.formGroup}>
              <label htmlFor="sizes">Kích Thước:</label>
              {sizes.map((size, index) => (
                <input
                  key={index}
                  type="text"
                  value={size}
                  onChange={(e) => handleSizeChange(index, e.target.value)}
                  placeholder="Nhập kích thước"
                  className={styles.inputktm}
                />
              ))}
              <button type="button" onClick={handleAddSize} className={styles.addButton}>Thêm Kích Thước</button>
            </div>
            <div className={styles.formGroup}>
              <label htmlFor="colors">Màu Sắc:</label>
              {colors.map((color, index) => (
                <input
                  key={index}
                  type="text"
                  value={color}
                  onChange={(e) => handleColorChange(index, e.target.value)}
                  placeholder="Nhập màu sắc"
                  className={styles.inputktm}
                />
              ))}
              <button type="button" onClick={handleAddColor} className={styles.addButton}>Thêm Màu Sắc</button>
            </div>
            
            <div className={styles.formGroup}>
              <label htmlFor="images">Hình Ảnh:</label>
              <input
                className={styles.inputImages}
                type="file"
                id="images"
                name="images"
                multiple
                onChange={handleImageChange}
                required
              />
              {/* Hiển thị preview các ảnh đã chọn */}
              {selectedImages.length > 0 && (
                <div className={styles.imagePreviewContainer}>
                  {selectedImages.map((file, index) => (
                    <img
                      key={index}
                      src={URL.createObjectURL(file)}
                      alt={`preview ${index}`}
                      className={styles.imagePreview}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className={styles.centerButton}>
          <button type="submit" className={styles.submitButton}>Thêm Sản Phẩm</button>
        </div>
      </form>
      {message && <p className={styles.message}>{message}</p>}
    </div>
  );
};

export default AddProductForm;
