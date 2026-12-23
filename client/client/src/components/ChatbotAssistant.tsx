import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import './ChatbotAssistant.css';
import ReactMarkdown from 'react-markdown';
import mess from '../asset/image/messenger.png';

// ================================================================
// QUAN TRỌNG: API key KHÔNG được đặt ở đây nữa!
// Tất cả request đi qua backend /api/v1/chatbot/chat
// Backend mới gọi Gemini API với key được bảo mật trong .properties
// ================================================================

const BACKEND_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080';

interface Message {
    text: string;
    sender: 'user' | 'ai';
    error?: boolean;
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

function ChatbotAssistant() {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([]);
    const [inputText, setInputText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const chatContainerRef = useRef<HTMLDivElement>(null);
    const sessionId = useRef<string>(getOrCreateSessionId());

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

    /** Đóng session khi user logout */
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

    const toggleChat = () => setIsOpen(!isOpen);

    const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setInputText(event.target.value);
    };

    const handleSendMessage = async () => {
        if (!inputText.trim() || isLoading) return;

        const userMessage: Message = { text: inputText, sender: 'user' };
        setMessages((prev) => [...prev, userMessage]);
        const currentInput = inputText;
        setInputText('');
        setIsLoading(true);

        try {
            const { userId, username } = getCurrentUser();

            const response = await axios.post(`${BACKEND_URL}/api/v1/chatbot/chat`, {
                sessionId: sessionId.current,
                message: currentInput,
                userId: userId,
                username: username,
            });

            const aiText = response.data?.reply || 'Xin lỗi, tôi không nhận được phản hồi.';
            setMessages((prev) => [...prev, { text: aiText, sender: 'ai' }]);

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

    // Auto scroll xuống cuối khi có tin nhắn mới
    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [messages, isLoading]);

    return (
        <div className="chatbot-container">
            <button className="chatbot-button" onClick={toggleChat} title="Chat với trợ lý AI">
                <img className="chatbot-img" src={mess} alt="Chatbot" />
            </button>

            {isOpen && (
                <div className="chatbot-window">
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

                    <div className="chatbot-messages" ref={chatContainerRef}>
                        {messages.map((msg, index) => (
                            <div key={index} className={`message ${msg.sender} ${msg.error ? 'error' : ''}`}>
                                {msg.sender === 'ai'
                                    ? <ReactMarkdown>{msg.text}</ReactMarkdown>
                                    : msg.text}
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

                    {/* Quick suggestions */}
                    {messages.length <= 1 && !isLoading && (
                        <div className="chatbot-suggestions">
                            {['Địa chỉ 2 cơ sở', 'Tìm cửa hàng gần tôi', 'Chọn size', 'Chính sách đổi trả', 'Gợi ý phối đồ'].map((s) => (
                                <button key={s} className="suggestion-chip"
                                    onClick={() => { setInputText(s); }}>
                                    {s}
                                </button>
                            ))}
                        </div>
                    )}

                    <div className="chatbot-input">
                        <input
                            type="text"
                            value={inputText}
                            onChange={handleInputChange}
                            placeholder="Nhập câu hỏi của bạn..."
                            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                            disabled={isLoading}
                        />
                        <button onClick={handleSendMessage} disabled={isLoading || !inputText.trim()}>
                            Gửi
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default ChatbotAssistant;
