// Import axios để gọi trực tiếp Google Gemini Generative Language API
import axios from 'axios';

// Interface kết quả kiểm tra tính hợp lệ của địa chỉ giao hàng
export interface AddressValidationResult {
  isValid: boolean;
  reason: string;
  suggestedAddress?: string;
  source: 'ai' | 'rule';
}

// Danh sách từ khóa tên tỉnh/thành phố chung chung bị từ chối nếu người dùng không nhập địa chỉ cụ thể
const GENERIC_KEYWORDS = [
  'hà nội', 'ha noi', 'hn',
  'hồ chí minh', 'ho chi minh', 'tp hcm', 'tp.hcm', 'tphcm', 'hcm', 'sài gòn', 'sai gon',
  'đà nẵng', 'da nang', 'danang',
  'hải phòng', 'hai phong',
  'cần thơ', 'can tho',
  'việt nam', 'viet nam', 'vietnam',
  'nha trang', 'huế', 'hue', 'quảng ninh', 'quang ninh',
  'bình dương', 'binh duong', 'đồng nai', 'dong nai',
  'vũng tàu', 'vung tau', 'bắc ninh', 'bac ninh',
  'thanh hóa', 'thanh hoa', 'nghệ an', 'nghe an'
];

/**
 * Kiểm tra địa chỉ bằng bộ quy tắc nhanh (Rule-based & Blacklist)
 */
// Kiểm tra độ dài, ký tự và từ khóa chung chung trước khi gửi sang AI
export const checkAddressRuleBased = (address: string): { isValid: boolean; reason: string } => {
  if (!address || !address.trim()) {
    return {
      isValid: false,
      reason: 'Địa chỉ giao hàng không được để trống.',
    };
  }

  // Chuẩn hóa khoảng trắng và chữ thường để so khớp
  const normalized = address.trim().toLowerCase().replace(/\s+/g, ' ');

  if (normalized.length < 10) {
    return {
      isValid: false,
      reason: 'Địa chỉ giao hàng quá ngắn và sơ sài (dưới 10 ký tự). Vui lòng nhập chi tiết số nhà, tên đường, phường/xã!',
    };
  }

  if (GENERIC_KEYWORDS.includes(normalized)) {
    return {
      isValid: false,
      reason: 'Địa chỉ quá chung chung (chỉ ghi tên tỉnh/thành phố). Vui lòng nhập chi tiết số nhà, tên đường, quận/huyện!',
    };
  }

  const stripped = normalized
    .replace('thành phố', '')
    .replace('thanh pho', '')
    .replace('tp.', '')
    .replace('tp', '')
    .replace('tỉnh', '')
    .replace('tinh', '')
    .trim();

  if (GENERIC_KEYWORDS.includes(stripped) || stripped.length < 4) {
    return {
      isValid: false,
      reason: 'Địa chỉ chỉ có tên tỉnh/thành phố. Vui lòng bổ sung chi tiết số nhà, tên đường, phường/xã!',
    };
  }

  // Kiểm tra số từ: Nếu chỉ có 1-2 từ (vd: "Cầu Giấy", "Hà Đông") thì quá sơ sài
  const words = normalized.split(/\s+/).filter(Boolean);
  if (words.length <= 2) {
    return {
      isValid: false,
      reason: 'Địa chỉ quá sơ sài. Vui lòng bổ sung đầy đủ số nhà, tên đường, phường/xã!',
    };
  }

  return {
    isValid: true,
    reason: 'Địa chỉ hợp lệ.',
  };
};

/**
 * Kết hợp Gemini AI để phân tích ngữ nghĩa địa chỉ & gợi ý chuẩn hóa thông minh
 */
export const validateAddressWithGemini = async (
  address: string,
  customApiKey?: string
): Promise<AddressValidationResult> => {
  // 1. Kiểm tra nhanh qua Rule-based trước (Fast Fail)
  const ruleCheck = checkAddressRuleBased(address);
  if (!ruleCheck.isValid) {
    return {
      isValid: false,
      reason: ruleCheck.reason,
      source: 'rule',
    };
  }

  // 2. Lấy API key (từ param hoặc localStorage hoặc biến môi trường)
  const apiKey =
    customApiKey ||
    localStorage.getItem('geminiApiKey') ||
    (process.env as any).REACT_APP_GEMINI_API_KEY ||
    '';

  if (!apiKey) {
    // Không có API key -> Fallback an toàn về rule-based thành công
    return {
      isValid: true,
      reason: 'Địa chỉ hợp lệ theo kiểm tra quy ước.',
      source: 'rule',
    };
  }

  try {
    // Gọi API POST tới Google Gemini 2.0 Flash kèm API key qua query param và prompt yêu cầu trả về JSON
    const geminiApiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

    const promptText = `
Bạn là trợ lý xác thực địa chỉ giao hàng chuyên nghiệp tại Việt Nam.
Hãy phân tích địa chỉ sau: "${address}"
Yêu cầu kiểm tra:
1. Địa chỉ có đủ cụ thể để nhân viên giao hàng tìm đến tận nơi không? (Cần tối thiểu số nhà/ngõ/tên đường + phường/xã hoặc quận/huyện + tỉnh/thành phố).
2. Nếu người dùng chỉ ghi chung chung (ví dụ "đâu đó ở Hà Nội", "nhà gần bến xe", không có số nhà tên đường) thì coi là KHÔNG hợp lệ.
3. Nếu hợp lệ hoặc thiếu ít thông tin, hãy gợi ý định dạng chuẩn hóa (sửa lỗi chính tả nếu có).

Trả về DUY NHẤT một chuỗi JSON thuần túy (không kèm markdown \`\`\`json):
{
  "isValid": true hoặc false,
  "reason": "Lý do ngắn gọn bằng tiếng Việt",
  "suggestedAddress": "Địa chỉ chuẩn hóa hoặc gợi ý hoàn thiện hơn"
}
`;

    const response = await axios.post(
      geminiApiUrl,
      {
        contents: [
          {
            parts: [{ text: promptText }],
          },
        ],
      },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: 8000,
      }
    );

    // Phân tích phản hồi JSON từ Gemini để trả về trạng thái hợp lệ, lý do và địa chỉ gợi ý
    const rawReply =
      response.data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';

    // Làm sạch chuỗi JSON nếu có markdown code block
    const cleaned = rawReply.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(cleaned);

    return {
      isValid: Boolean(parsed.isValid),
      reason: parsed.reason || (parsed.isValid ? 'Địa chỉ đầy đủ và rõ ràng.' : 'Địa chỉ chưa đủ cụ thể.'),
      suggestedAddress: parsed.suggestedAddress || undefined,
      source: 'ai',
    };
  } catch (error) {
    console.warn('Lỗi khi gọi Gemini AI Address Validation, chuyển sang chế độ Rule-based:', error);
    // Graceful degradation: Không làm gián đoạn người dùng nếu AI lỗi
    return {
      isValid: true,
      reason: 'Địa chỉ hợp lệ theo kiểm tra hệ thống.',
      source: 'rule',
    };
  }
};
