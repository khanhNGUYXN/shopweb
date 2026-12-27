// Import React hooks, router navigation, axios gọi API backend và thư viện render Markdown
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import './ChatbotAssistant.css';
import ReactMarkdown from 'react-markdown';
import mess from '../asset/image/messenger.png';

// ================================================================
// QUAN TRỌNG: API key KHÔNG được đặt ở đây nữa!
// Tất cả request đi qua backend /api/v1/chatbot/chat
// Backend mới gọi Gemini API với key được bảo mật trong .properties
// ================================================================

// URL gốc của backend Spring Boot (ưu tiên biến môi trường REACT_APP_API_URL)
const BACKEND_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080';

// Interface mô tả sản phẩm gợi ý trả về từ API chatbot
interface SuggestedProduct {
    id: number;
    name: string;
    price: number;
    thumbnail: string;
    categoryName?: string;
}

// Interface mô tả cấu trúc một tin nhắn trong khung chat
interface Message {
    text: string;
    sender: 'user' | 'ai';
    error?: boolean;
    imagePreview?: string;
    products?: SuggestedProduct[];
}

/** Lấy thông tin user đang login từ localStorage (JWT decode) */
function getCurrentUser(): { userId: number | null; username: string | null } {
    try {
        const token = localStorage.getItem('token');
        if (!token) return { userId: null, username: null };

        // Decode JWT payload (phần thứ 2 của JWT, base64)
        const payload = JSON.parse(atob(token.split('.')[1]));
        return {
            userId: payload.sub ? parseInt(payload.sub) : null,
            username: payload.username || payload.email || null,
        };
    } catch {
        return { userId: null, username: null };
    }
}

/** Lấy hoặc tạo sessionId cho phiên chat hiện tại (lưu trong sessionStorage) */
function getOrCreateSessionId(): string {
    let sessionId = sessionStorage.getItem('chatSessionId');
    if (!sessionId) {
        sessionId = crypto.randomUUID();
        sessionStorage.setItem('chatSessionId', sessionId);
    }
    return sessionId;
}

/** Nhận diện yêu cầu tìm kiếm cơ bản (không cần gọi Gemini API) */
function extractSearchKeyword(text: string): string | null {
    const trimmed = text.trim();
    const match = trimmed.match(
        /^(?:tìm\s*kiếm|tìm\s*giúp\s*(?:mình|tôi|em)|tìm\s*cho\s*(?:mình|tôi|em)|tìm|kiếm|search|find)\s+(.+)/i
    );
    if (!match) return null;
    const cleaned = match[1]
        .replace(/\s+(?:giúp\s*(?:mình|tôi|em)|cho\s*(?:mình|tôi|em)|nhé|nha|ạ|đi|với)$/i, '')
        .replace(/[.?!]+$/, '')
        .trim();
    return cleaned.length >= 2 ? cleaned : null;
}

function ChatbotAssistant() {
    // Hooks điều hướng, đọc URL hiện tại và quản lý state giao diện chat
    const location = useLocation();
    const navigate = useNavigate();
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([]);
    const [inputText, setInputText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [selectedImage, setSelectedImage] = useState<{ base64: string; mimeType: string; preview: string } | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const chatContainerRef = useRef<HTMLDivElement>(null);
    const sessionId = useRef<string>(getOrCreateSessionId());

    // Lấy productId nếu user đang ở trang chi tiết sản phẩm /product/:id
    const productMatch = location.pathname.match(/^\/product\/(\d+)/);
    const viewingProductId = productMatch ? Number(productMatch[1]) : null;

    /** Tin nhắn chào mừng khi mở chat lần đầu */
    useEffect(() => {
        if (isOpen && messages.length === 0) {
            const { username } = getCurrentUser();
            const greeting = username
                ? `Xin chào **${username}**! 👋 Tôi là trợ lý AI của Kenta Men Clothes. Hệ thống hiện có 2 cơ sở tại **164 Lê Thanh Nghị (Hai Bà Trưng)** và **KĐT Đặng Xá (Gia Lâm)**. Tôi có thể giúp gì cho bạn hôm nay?`
                : '👋 Xin chào! Tôi là trợ lý AI của Kenta Men Clothes. Cửa hàng hiện có 2 cơ sở tại **164 Lê Thanh Nghị** và **KĐT Đặng Xá (Gia Lâm)**. Bạn cần tìm cửa hàng gần mình, chọn size hay tư vấn sản phẩm nào không?';

            setMessages([{ text: greeting, sender: 'ai' }]);
        }
    }, [isOpen]);

    /** Đóng session khi user logout: gọi POST /api/v1/chatbot/close-session để dọn phiên trên backend */
    const closeSession = useCallback(async () => {
        const sid = sessionStorage.getItem('chatSessionId');
        if (!sid) return;
        try {
            await axios.post(`${BACKEND_URL}/api/v1/chatbot/close-session`, { sessionId: sid });
            sessionStorage.removeItem('chatSessionId');
        } catch {
            // Bỏ qua lỗi khi logout
        }
    }, []);

    /** Lắng nghe sự kiện logout để đóng session */
    useEffect(() => {
        const handleLogout = () => closeSession();
        window.addEventListener('user-logout', handleLogout);
        return () => window.removeEventListener('user-logout', handleLogout);
    }, [closeSession]);

    // Handler bật/tắt cửa sổ chatbot
    const toggleChat = () => setIsOpen(!isOpen);

    // Handler cập nhật nội dung ô nhập tin nhắn
    const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setInputText(event.target.value);
    };

    // Handler đọc file ảnh chọn từ máy thành chuỗi base64 để phục vụ Visual Search
    const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            const dataUrl = reader.result as string;
            const [header, base64] = dataUrl.split(',');
            const mimeMatch = header.match(/data:(.*);base64/);
            const mimeType = mimeMatch ? mimeMatch[1] : (file.type || 'image/jpeg');
            setSelectedImage({ base64, mimeType, preview: dataUrl });
        };
        reader.readAsDataURL(file);
        event.target.value = '';
    };

    // Hàm gửi tin nhắn (và ảnh tùy chọn) tới backend POST /api/v1/chatbot/chat rồi cập nhật danh sách tin nhắn
    const sendToChatbotApi = async (
        promptText: string,
        displayText?: string,
        image?: { base64: string; mimeType: string; preview: string } | null
    ) => {
        const userMessage: Message = {
            text: displayText || promptText,
            sender: 'user',
            imagePreview: image?.preview,
        };
        setMessages((prev) => [...prev, userMessage]);
        setIsLoading(true);

        try {
            const { userId, username } = getCurrentUser();

            // Gọi API chatbot backend kèm sessionId, nội dung chat, thông tin user và dữ liệu ảnh base64
            const response = await axios.post(`${BACKEND_URL}/api/v1/chatbot/chat`, {
                sessionId: sessionId.current,
                message: promptText,
                userId: userId,
                username: username,
                imageBase64: image?.base64 || null,
                imageMimeType: image?.mimeType || null,
            });

            // Lấy câu trả lời Markdown và danh sách sản phẩm gợi ý từ response.data
            const aiText = response.data?.reply || 'Xin lỗi, tôi không nhận được phản hồi.';
            const products: SuggestedProduct[] = response.data?.products || [];
            setMessages((prev) => [...prev, { text: aiText, sender: 'ai', products }]);

        } catch (error) {
            console.error('Lỗi gọi chatbot API:', error);
            setMessages((prev) => [
                ...prev,
                {
                    text: '❌ Đã có lỗi xảy ra. Vui lòng thử lại hoặc liên hệ hotline!',
                    sender: 'ai',
                    error: true,
                },
            ]);
        } finally {
            setIsLoading(false);
        }
    };

    // Handler xử lý khi người dùng bấm Gửi hoặc nhấn Enter
    const handleSendMessage = async () => {
        if ((!inputText.trim() && !selectedImage) || isLoading) return;

        const currentInput = inputText.trim() || (selectedImage ? 'Tìm sản phẩm tương tự ảnh này giúp mình' : '');
        const currentImage = selectedImage;
        setInputText('');
        setSelectedImage(null);

        // Xử lý tìm kiếm cơ bản không cần gọi Gemini API (khi không đính kèm ảnh)
        if (!currentImage) {
            const keyword = extractSearchKeyword(currentInput);
            if (keyword) {
                setMessages((prev) => [
                    ...prev,
                    { text: currentInput, sender: 'user' },
                    {
                        text: `🔎 Đang tìm kiếm sản phẩm với từ khóa **"${keyword}"** và chuyển bạn đến trang kết quả...`,
                        sender: 'ai',
                    },
                ]);
                navigate(`/search?q=${encodeURIComponent(keyword)}`);
                return;
            }
        }

        await sendToChatbotApi(currentInput, currentInput, currentImage);
    };

    /** Gợi ý phối đồ với sản phẩm đang xem ở trang /product/:id (gọi GET /products/:id lấy tên & danh mục) */
    const handleStyleCurrentProduct = async () => {
        if (!viewingProductId || isLoading) return;

        let productDesc = `sản phẩm ID #${viewingProductId}`;
        try {
            // Lấy chi tiết sản phẩm từ backend để đưa ngữ cảnh chính xác vào prompt gửi AI
            const res = await axios.get(`${BACKEND_URL}/products/${viewingProductId}`);
            const p = res.data?.data || res.data;
            if (p?.name) {
                const cat = p.category?.name ? ` (danh mục: ${p.category.name})` : '';
                productDesc = `**${p.name}**${cat}`;
            }
        } catch {
            // Fallback dùng productId nếu không lấy được thông tin chi tiết
        }

        const promptText = `Hãy gợi ý cách phối đồ (outfit) đẹp và phù hợp với sản phẩm tôi đang xem: ${productDesc}. Đề xuất thêm các sản phẩm phối kèm có trong cửa hàng.`;
        await sendToChatbotApi(promptText, `👗 Phối đồ với sản phẩm tôi đang xem (${productDesc.replace(/\*\*/g, '')})`);
    };

    // Auto scroll xuống cuối khi có tin nhắn mới
    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [messages, isLoading]);

    // Render nút nổi mở chat và cửa sổ hộp thoại chatbot
    return (
        <div className="chatbot-container">
            {/* Nút tròn nổi góc màn hình để bật/tắt khung chat */}
            <button className="chatbot-button" onClick={toggleChat} title="Chat với trợ lý AI">
                <img className="chatbot-img" src={mess} alt="Chatbot" />
            </button>

            {isOpen && (
                <div className="chatbot-window">
                    {/* Phần đầu cửa sổ chat hiển thị tên trợ lý và nút đóng */}
                    <div className="chatbot-header">
                        <div className="chatbot-header-info">
                            <span className="chatbot-status-dot" />
                            <div>
                                <div className="chatbot-title">🛍️ Trợ lý Kenta Men Clothes</div>
                                <div className="chatbot-subtitle">2 cơ sở tại Hà Nội • Sẵn sàng hỗ trợ</div>
                            </div>
                        </div>
                        <button className="chatbot-close-button" onClick={toggleChat}>&times;</button>
                    </div>

                    {/* Danh sách tin nhắn hội thoại và thẻ sản phẩm gợi ý từ AI */}
                    <div className="chatbot-messages" ref={chatContainerRef}>
                        {messages.map((msg, index) => (
                            <div key={index} className={`message ${msg.sender} ${msg.error ? 'error' : ''}`}>
                                {msg.imagePreview && (
                                    <img src={msg.imagePreview} alt="Uploaded" className="chat-msg-image" />
                                )}
                                {msg.sender === 'ai'
                                    ? <ReactMarkdown>{msg.text}</ReactMarkdown>
                                    : msg.text}
                                {msg.sender === 'ai' && msg.products && msg.products.length > 0 && (
                                    <div className="chatbot-product-cards">
                                        {msg.products.map((p) => (
                                            <Link
                                                key={p.id}
                                                to={`/product/${p.id}`}
                                                className="chatbot-product-card"
                                            >
                                                <img
                                                    src={p.thumbnail?.startsWith('http') ? p.thumbnail : `${BACKEND_URL}${p.thumbnail}`}
                                                    alt={p.name}
                                                />
                                                <div className="chatbot-product-card-info">
                                                    <span className="chatbot-product-card-name">{p.name}</span>
                                                    <span className="chatbot-product-card-price">
                                                        {p.price.toLocaleString('vi-VN')}₫
                                                    </span>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}

                        {isLoading && (
                            <div className="message ai loading">
                                <span className="typing-dot" />
                                <span className="typing-dot" />
                                <span className="typing-dot" />
                            </div>
                        )}
                    </div>

                    {/* Nút phối đồ nhanh khi đang xem trang chi tiết sản phẩm */}
                    {viewingProductId && !isLoading && (
                        <div className="chatbot-context-bar">
                            <button
                                type="button"
                                className="chatbot-style-btn"
                                onClick={handleStyleCurrentProduct}
                            >
                                👗 Phối đồ với sản phẩm tôi đang xem
                            </button>
                        </div>
                    )}

                    {/* Quick suggestions */}
                    {messages.length <= 1 && !isLoading && (
                        <div className="chatbot-suggestions">
                            {['Địa chỉ 2 cơ sở', 'Tìm áo thun', 'Chọn size', 'Chính sách đổi trả', 'Gợi ý phối đồ'].map((s) => (
                                <button key={s} className="suggestion-chip"
                                    onClick={() => { setInputText(s); }}>
                                    {s}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Khung xem trước ảnh đã chọn trước khi gửi Visual Search */}
                    {selectedImage && (
                        <div className="chatbot-image-preview">
                            <img src={selectedImage.preview} alt="Preview" />
                            <span>Ảnh tìm kiếm (Visual Search)</span>
                            <button
                                type="button"
                                className="chatbot-remove-img"
                                onClick={() => setSelectedImage(null)}
                                title="Xóa ảnh"
                            >
                                &times;
                            </button>
                        </div>
                    )}

                    {/* Thanh nhập câu hỏi, nút tải ảnh và nút gửi tin nhắn */}
                    <div className="chatbot-input">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            style={{ display: 'none' }}
                            onChange={handleImageSelect}
                        />
                        <button
                            type="button"
                            className="chatbot-upload-btn"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isLoading}
                            title="Tìm sản phẩm bằng hình ảnh (Visual Search)"
                        >
                            📷
                        </button>
                        <input
                            type="text"
                            value={inputText}
                            onChange={handleInputChange}
                            placeholder={selectedImage ? 'Mô tả thêm (tuỳ chọn)...' : 'Nhập câu hỏi của bạn...'}
                            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                            disabled={isLoading}
                        />
                        <button onClick={handleSendMessage} disabled={isLoading || (!inputText.trim() && !selectedImage)}>
                            Gửi
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default ChatbotAssistant;
