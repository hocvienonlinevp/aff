import React, { useState, useEffect } from 'react';
import { Camera, Users, Utensils, Zap, Copy, Check, Globe, Clock, Flame, ChevronUp, ChevronDown, MonitorPlay, Droplets, Wind, Star, Search, PlusCircle, Coffee, EyeOff, Shirt, Sparkles, Link, ShoppingBag, Key, Download, RefreshCw, LogOut, X } from 'lucide-react';
import { executeAiWithFallback } from './aiService';

const loadSavedState = () => {
  try {
    const saved = localStorage.getItem('affiliateAppState') || localStorage.getItem('mukbangAppState');
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.error("Lỗi parse saved state:", e);
  }
  return {};
};

const VALID_USERS: Record<string, string> = {
  "0981028794": "6789",
  "0395080698": "123456",
  "0389467268": "123456",
  "0342596096": "123456",
  "0386434509": "123456",
  "0917269889": "123456",
  "HV6": "123456",
  "HV7": "123456",
  "HV8": "123456",
  "HV9": "123456",
  "HV10": "123456"
};

const App = () => {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    try {
      const isAuth = localStorage.getItem('isAuth') === 'true';
      return isAuth;
    } catch {
      return false;
    }
  });
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [timeLeftStr, setTimeLeftStr] = useState<string>('');
  const [showPromoModal, setShowPromoModal] = useState(false);

  useEffect(() => {
    // Keep user logged in indefinitely
  }, [isLoggedIn]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (VALID_USERS[username] && VALID_USERS[username] === password) {
      setIsLoggedIn(true);
      setShowPromoModal(false);
      try {
        localStorage.setItem('isAuth', 'true');
        localStorage.setItem('loginTimestamp', Date.now().toString());
      } catch (e) {}
      setLoginError('');
    } else {
      setLoginError('Tên đăng nhập hoặc mật khẩu không đúng!');
    }
  };

  const savedState = loadSavedState();
  const [numCharacters, setNumCharacters] = useState<number>(savedState.numCharacters ?? 1);
  const [outfitMode, setOutfitMode] = useState<string>(savedState.outfitMode ?? 'Cameo'); 
  const [customOutfit, setCustomOutfit] = useState<string>(savedState.customOutfit ?? '');
  const [settingMode, setSettingMode] = useState<string>(savedState.settingMode ?? 'Cameo'); 
  const [customSetting, setCustomSetting] = useState<string>(savedState.customSetting ?? '');
  const charNamesList = ["NAM", "NGỌC", "THƯ"];
  const [duration, setDuration] = useState<number>(savedState.duration ?? 12);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatedPrompts, setGeneratedPrompts] = useState<{ id: string, index: number, vi: string, en: string, zh: string }[] | null>(savedState.generatedPrompts ?? null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [productActionDescription, setProductActionDescription] = useState<string>(savedState.productActionDescription ?? '');
  const [cameraStyle, setCameraStyle] = useState<string>(savedState.cameraStyle ?? 'Hero');
  const [interactionStyle, setInteractionStyle] = useState<string>(savedState.interactionStyle ?? 'Professional');
  const [syncingPromptId, setSyncingPromptId] = useState<string | null>(null);

  const [productCategory, setProductCategory] = useState<string>(savedState.productCategory ?? 'Food');
  const [colorGrading, setColorGrading] = useState<string>(savedState.colorGrading ?? 'Raw');

  useEffect(() => {
    const stateObj = {
      numCharacters, outfitMode, customOutfit, settingMode, customSetting, duration, productActionDescription, cameraStyle, interactionStyle, generatedPrompts,
      productCategory, colorGrading
    };
    localStorage.setItem('affiliateAppState', JSON.stringify(stateObj));
  }, [numCharacters, outfitMode, customOutfit, settingMode, customSetting, duration, productActionDescription, cameraStyle, interactionStyle, generatedPrompts, productCategory, colorGrading]);

  const cleanJson = (str: string) => {
    // Remove markdown code blocks if present
    let cleaned = str.replace(/```json/g, '').replace(/```/g, '').trim();
    
    try {
      return JSON.parse(cleaned);
    } catch (e) {
      console.warn("Initial JSON parse failed, attempting to fix control characters...", e);
      // Fix: Replace literal control characters (like raw newlines, tabs) inside string values
      // This regex matches control characters (range 0-31) and escapes them
      const fixed = cleaned.replace(/[\x00-\x1f\x7f-\x9f]/g, (c) => {
        switch (c) {
          case '\n': return '\\n';
          case '\r': return '\\r';
          case '\t': return '\\t';
          default: return '\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4);
        }
      });
      
      try {
        return JSON.parse(fixed);
      } catch (e2) {
        console.error("Fixed JSON parse failed as well:", e2);
        throw e2;
      }
    }
  };

  const handleSyncPrompt = async (promptId: string) => {
    const prompt = generatedPrompts?.find(p => p.id === promptId);
    if (!prompt) return;

    setSyncingPromptId(promptId);
    try {
      const responseStr = await executeAiWithFallback(apiKeys, activeApiKeyIndex, setActiveApiKeyIndex, async (genAI) => {
        const response = await genAI.models.generateContent({
          model: "gemini-3.5-flash",
          contents: "You are a professional translator. Translate the text directly and return a valid JSON object matching this schema: {\"en\": \"English translation\", \"zh\": \"Chinese translation\"}. IMPORTANT: Output MUST be a valid JSON string. Escape all newlines as \\n. DO NOT translate or change character names: NAM, NGỌC, THƯ. Keep them exactly as they are in all languages.\n\nVietnamese text:\n" + prompt.vi
        });
        return response.text;
      });

      const parsed = cleanJson(responseStr);

      if (parsed.en && parsed.zh) {
        setGeneratedPrompts(prev => prev?.map(p => 
          p.id === promptId ? { ...p, en: parsed.en, zh: parsed.zh } : p
        ) || null);
      }
    } catch (e) {
      console.error("Lỗi đồng bộ:", e);
      alert("Đồng bộ thất bại, vui lòng kiểm tra API key v\u00e0 thử lại.");
    } finally {
      setSyncingPromptId(null);
    }
  };



  // API Key State
  const [apiKeys, setApiKeys] = useState<string[]>([]);
  const [showApiKeyModal, setShowApiKeyModal] = useState<boolean>(true);
  const [tempApiKeysInput, setTempApiKeysInput] = useState<string>('');
  const [activeApiKeyIndex, setActiveApiKeyIndex] = useState<number>(0);

  useEffect(() => {
    const storedKeys = localStorage.getItem('geminiApiKeys');
    if (storedKeys) {
      try {
        const parsed = JSON.parse(storedKeys);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setApiKeys(parsed);
          setTempApiKeysInput(parsed.join('\n'));
          setShowApiKeyModal(false);
        }
      } catch (e) {
        console.error("Lỗi parse API Keys:", e);
      }
    }
  }, []);

  const handleSaveApiKeys = () => {
    const keys = tempApiKeysInput.split('\n').map(k => k.trim()).filter(k => k.length > 0);
    if (keys.length > 0) {
      setApiKeys(keys);
      localStorage.setItem('geminiApiKeys', JSON.stringify(keys));
      setShowApiKeyModal(false);
      setActiveApiKeyIndex(0);
    } else {
      alert("Vui lòng nhập ít nhất 1 API key.");
    }
  };

  

  const cameraStyles = [
    { 
      id: 'Hero', 
      name: 'Góc Hero Shot', 
      icon: '✨', 
      transitionName: 'Xuyên thấu (Match Cut)',
      transitionKeyword: 'lens cover transition',
      descriptions: { 
        vi: 'Góc quay TVC chuyên nghiệp, nâng tầm sản phẩm. Phù hợp chuyển cảnh Xuyên thấu (Match Cut) che ống kính mở ra.', 
        en: 'Professional TVC Hero shot. Ideal for Match Cut lens cover transition.', 
        zh: '专业 TVC 英雄镜头。最适合 Match Cut 镜头遮挡过渡。' 
      } 
    },
    { 
      id: 'Panning', 
      name: 'Lia máy (Panning)', 
      icon: '↔️', 
      transitionName: 'Chuyển cảnh roi (Whip Pan)',
      transitionKeyword: 'fast whip pan transition',
      descriptions: { 
        vi: 'Lia máy mượt mà khám phá góc mới. Phù hợp chuyển cảnh Whip Pan quay máy cực nhanh.', 
        en: 'Smooth panning exploring angles. Ideal for fast whip pan transition.', 
        zh: '平滑电影般平移。最适合快速 Whip Pan 镜头过渡。' 
      } 
    },
    { 
      id: 'Macro', 
      name: 'Cận cảnh chi tiết', 
      icon: '🔍', 
      transitionName: 'Xuyên thấu (Match Cut)',
      transitionKeyword: 'lens cover transition',
      descriptions: { 
        vi: 'Góc quay soi rõ chất liệu bề mặt. Phù hợp chuyển cảnh Match Cut dí sát sản phẩm.', 
        en: 'Macro details and textures. Ideal for Match Cut zooming transitions.', 
        zh: '微距特写产品细节。最适合 Match Cut 镜头遮挡过渡。' 
      } 
    },
    { 
      id: 'TopDown', 
      name: 'Linh hoạt trên cao', 
      icon: '📐', 
      transitionName: 'Trượt mượt mà (Smooth Slide)',
      transitionKeyword: 'smooth linear slide transition',
      descriptions: { 
        vi: 'Flat lay bao quát sản phẩm và thao tác. Phù hợp chuyển cảnh Trượt mượt mà (Smooth Slide) từ trên xuống.', 
        en: 'Top-down view. Ideal for smooth linear slide transitions.', 
        zh: '俯视平面图。最适合平滑线性滑动过渡。' 
      } 
    },
    { 
      id: 'Dynamic', 
      name: 'Chuyển động linh hoạt', 
      icon: '🔄', 
      transitionName: 'Chuyển cảnh roi (Whip Pan)',
      transitionKeyword: 'fast whip pan transition',
      descriptions: { 
        vi: 'Máy quay di chuyển theo hành động nhân vật. Phù hợp chuyển cảnh Whip Pan kịch tính đón hướng tay.', 
        en: 'Camera tracks character action. Ideal for drama fast whip pan transition.', 
        zh: '摄影机追踪动作。最适合快速 Whip Pan 镜头过渡。' 
      } 
    },
    { 
      id: 'POV', 
      name: 'Góc nhìn Review (POV)', 
      icon: '👤', 
      transitionName: 'Cắt giật (Jump Cut)',
      transitionKeyword: 'fast rhythmic jump cuts',
      descriptions: { 
        vi: 'POV góc thứ nhất chân thật. Phù hợp chuyển cảnh Cắt giật (Jump Cut) đổi góc nhanh ngầu.', 
        en: 'First-person review. Ideal for fast rhythmic jump cuts.', 
        zh: '第一人称评论。最适合快速而有节奏的跳剪。' 
      } 
    },
    { 
      id: 'Orbit', 
      name: 'Xoay quanh sản phẩm', 
      icon: '🎡', 
      transitionName: 'Chuyển cảnh roi (Whip Pan)',
      transitionKeyword: 'fast whip pan transition',
      descriptions: { 
        vi: 'Quay 360 độ quanh sản phẩm. Phù hợp chuyển cảnh Whip Pan xoay tròn liền mạch.', 
        en: '360 degree orbit view. Ideal for spinning fast whip pan transition.', 
        zh: '360度旋转。最适合快速 Whip Pan 镜头过渡。' 
      } 
    },
    { 
      id: 'Fixed', 
      name: 'Cố định Studio', 
      icon: '🎥', 
      transitionName: 'Trượt mượt mà (Smooth Slide)',
      transitionKeyword: 'smooth linear slide transition',
      descriptions: { 
        vi: 'Góc máy Studio tĩnh rõ nét cao. Phù hợp chuyển cảnh Trượt mượt mà (Smooth Slide) đổi bối cảnh mượt.', 
        en: 'Fixed camera, professional studio lighting, clear and sharp.', 
        zh: '固定摄影机，专业影棚灯光，清晰明锐。' 
      } 
    },
    { 
      id: 'Tracking', 
      name: 'Bám sát chuyển động', 
      icon: '🎯', 
      transitionName: 'Cắt giật (Jump Cut)',
      transitionKeyword: 'fast rhythmic jump cuts',
      descriptions: { 
        vi: 'Bám theo từng thao tác tay của nhân vật. Phù hợp chuyển cảnh Cắt giật (Jump Cut) theo nhịp động tác.', 
        en: 'Tracking shot closely following character\'s hand movements using the product.', 
        zh: '追踪镜头，严密跟踪人物使用产品时的手部动作。' 
      } 
    },
    { 
      id: 'DollyZoom', 
      name: 'Cú máy Dolly Zoom', 
      icon: '🎬', 
      transitionName: 'Cắt giật (Jump Cut)',
      transitionKeyword: 'fast rhythmic jump cuts',
      descriptions: { 
        vi: 'Độ sâu bóp nghẹt không gian tạo điểm nhấn. Phù hợp chuyển cảnh Cắt giật (Jump Cut) giật mượt đầy năng lượng.', 
        en: 'Dolly Zoom effect creating high focus and strong visual impact.', 
        zh: '滑动变焦效果营造高度聚焦和强烈的视觉冲击。' 
      } 
    },
    { 
      id: 'LowAngle', 
      name: 'Góc thấp từ dưới lên', 
      icon: '⛰️', 
      transitionName: 'Trượt mượt mà (Smooth Slide)',
      transitionKeyword: 'smooth linear slide transition',
      descriptions: { 
        vi: 'Góc bệ vệ nâng cao tầm vóc bối cảnh. Phù hợp chuyển cảnh Trượt mượt mà (Smooth Slide) vuốt hướng đứng.', 
        en: 'Low-angle close-up shot emphasizing premium feelings of the product.', 
        zh: '低角度特写镜头，突显产品的高级感。' 
      } 
    }
  ];

  const interactionStyles = [
    { id: 'Professional', name: 'Chuyên gia Review', icon: '🎙️', descriptions: { vi: 'Thao tác am hiểu, chuyên nghiệp, tập trung vào điểm mạnh sản phẩm.', en: 'Expert handling, professional, focusing on product strengths.', zh: '专家操作，专业，专注于产品优势。' } },
    { id: 'HoldingProduct', name: 'Cầm/Khoe sản phẩm', icon: '🤲', descriptions: { vi: 'Cầm sản phẩm trên tay và khoe sản phẩm, giới thiệu sản phẩm súc tích.', en: 'Holding the product in hand, showcasing and introducing the product.', zh: '手持产品并秀出、介绍该产品。' } },
    { id: 'Lifestyle', name: 'Trải nghiệm đời thường', icon: '🏠', descriptions: { vi: 'Sử dụng sản phẩm tự nhiên trong không gian sống thực tế.', en: 'Using the product naturally in real living spaces.', zh: '在真实的生存空间中自然地使用产品。' } },
    { id: 'Excited', name: 'Hào hứng/Năng lượng', icon: '⚡', descriptions: { vi: 'Cảm xúc bùng nổ, vui vẻ khi khám phá tính năng nổi bật.', en: 'High energy, joyful exploration of key features.', zh: '高能量，对关键功能的快乐探索。' } },
    { id: 'Elegant', name: 'Tinh tế/Sang trọng', icon: '💎', descriptions: { vi: 'Thao tác nhẹ nhàng, tôn vinh vẻ đẹp của thiết kế.', en: 'Gentle handling, celebrating the beauty of design.', zh: '温柔操作，赞叹设计之美。' } },
    { id: 'Detail', name: 'Soi kỹ chi tiết', icon: '🧐', descriptions: { vi: 'Hành động kiểm tra kỹ lưỡng chất lượng và cấu tạo.', en: 'Careful inspection of quality and construction.', zh: '仔细检查质量和结构。' } },
    { id: 'Demonstrating', name: 'Thử nghiệm thực tế', icon: '🧪', descriptions: { vi: 'Trực tiếp thực hiện các bài test tính năng để chứng minh.', en: 'Directly performing feature tests to demonstrate results.', zh: '直接进行功能测试以展示结果。' } },
    { id: 'Unboxing', name: 'Mở hộp/Khám phá', icon: '📦', descriptions: { vi: 'Cảm giác bồi hồi, hào hứng khi lần đầu chạm tay sản phẩm.', en: 'Feeling of excitement when first touching the product.', zh: '初次接触产品时的兴奋感。' } },
    { id: 'ProblemSolving', name: 'Giải quyết vấn đề', icon: '🛠️', descriptions: { vi: 'Cho thấy cách sản phẩm giải quyết nỗi đau của khách hàng.', en: 'Showing how the product solves customer pain points.', zh: '展示产品如何解决客户痛点。' } },
    { id: 'ASMR', name: 'ASMR tương tác', icon: '🎧', descriptions: { vi: 'Hành động tập trung vào xúc giác và âm thanh sột soạt, gõ nhẹ, cọ xát sản phẩm.', en: 'Interactions focus on tactile senses, scratching, tapping and rubbing sounds.', zh: '互动侧重于触觉、搔抓、敲击和摩擦声音。' } },
    { id: 'Transformation', name: 'Trước & Sau (Before/After)', icon: '🔄', descriptions: { vi: 'Thể hiện rõ rệt sự biến hóa và kết quả kinh ngạc trước và sau khi sử dụng.', en: 'Clearly showing magic transformation and results before and after using.', zh: '清晰展示使用前后的神奇转变和效果。' } },
    { id: 'Humorous', name: 'Hài hước/Meme vui', icon: '🤪', descriptions: { vi: 'Tương tác dí dỏm, biểu cảm phóng đại đáng yêu tạo tiếng cười tự nhiên.', en: 'Witty interactions, adorable exaggerated expressions making laughter.', zh: '风趣幽默的互动，夸张可爱的表情引人发笑。' } },
  ];

  const productCategories = [
    {
      id: 'Food',
      name: '🍖 Thực phẩm & Mukbang',
      description: 'Tập trung kích thích vị giác và thính giác (Visual & Auditory triggers).',
      keywords: 'Độ tươi/Mọng nước: glistening sauce, juicy crunch, steaming hot, piping hot steam rising, freshly cooked.\nHành động đặc tả: dipping into thick chili sauce, cheese pull stretch, slow-motion bite, sauce dripping off, satisfying crunch sound.\nGóc máy/Ánh sáng: macro shot of food texture, extreme close-up (ECU), warm professional food styling lighting (CRI >95).'
    },
    {
      id: 'Tech',
      name: '⚡ Đồ công nghệ & Tiện ích',
      description: 'Tập trung vào sự cao cấp, tốc độ và tính năng thông minh.',
      keywords: 'Độ sắc nét/Chất liệu: matte finish aluminum, sleek carbon fiber texture, sharp edges, premium metallic reflection.\nHiệu năng/Tính năng: ultra-fast response, smooth scrolling animation, ergonomic grip showcase, seamless wireless connection.\nGóc máy/Ánh sáng: studio cinematic lighting, dark premium background with subtle neon accents, smooth motorized panning, dolly zoom on ports.'
    },
    {
      id: 'Beauty',
      name: '💄 Mỹ phẩm & Chăm sóc cá nhân',
      description: 'Tập trung vào kết cấu bề mặt và sự thay đổi kỳ diệu của làn da.',
      keywords: 'Kết cấu kem/Serum: creamy texture sliding, silky smooth serum droplet, translucent gel melting on skin, foamy rich lather.\nHiệu ứng trên da: glass skin glow, dewy radiant complexion, flawless skin texture, instant blurring effect.\nGóc máy/Ánh sáng: soft beauty ring-light setup, bright minimalist bathroom aesthetic, extreme close-up on skin pores closing.'
    },
    {
      id: 'Fashion',
      name: '👕 Thời trang & Phụ kiện',
      description: 'Tập trung vào phom dáng, chất liệu và sự tự tin khi chuyển động.',
      keywords: 'Chất liệu/Chi tiết: intricate stitching details, premium fabric drape, wrinkle-free texture, flowing silk movement.\nHành động/Phom dáng: cinematic slow-motion walk, spinning around to show fitting, zipping up jacket, confident strut toward camera.\nGóc máy/Ánh sáng: full body shot, low-angle hero shot, natural soft sunlight window shadow.'
    },
    {
      id: 'Home',
      name: '🏠 Đồ gia dụng & Đời sống',
      description: 'Tập trung vào sự gọn gàng, giải phóng sức lao động và sự ấm cúng.',
      keywords: 'Tính tiện lợi: one-click operation, space-saving folding mechanism, effortless cleaning transformation.\nKhông gian: neat and organized kitchen counter, cozy Scandinavian living room, warm and aesthetic home environment.\nGóc máy/Ánh sáng: wide establishing shot, before/after organizing split-screen, bright daytime natural lighting.'
    }
  ];

  const colorGradings = [
    { id: 'Raw', name: 'Cực thực tế (Hyper-realistic / Raw)', keyword: 'shot on iPhone, unedited raw footage, high realism' },
    { id: 'CinematicMoody', name: 'Điện ảnh sang trọng (Cinematic Moody)', keyword: 'cinematic color grading, dark moody tones, high contrast' },
    { id: 'BrightAiry', name: 'Trong trẻo/Hàn Quốc (Bright & Airy)', keyword: 'bright K-pop aesthetic, pastel color palette, soft warm tones' },
    { id: 'VibrantPop', name: 'Rực rỡ/Bắt mắt (Vibrant & Pop)', keyword: 'vibrant color saturation, eye-catching color pop' }
  ];

  const handleDurationChange = (type) => {
    if (type === 'plus') setDuration(prev => prev + 12);
    else setDuration(prev => Math.max(12, prev - 12));
  };

  const generatePrompts = async () => {
    if (apiKeys.length === 0) {
      alert("Vui lòng nhập API Key để sử dụng các tính năng AI của hệ thống.");
      setShowApiKeyModal(true);
      return;
    }

    setIsGenerating(true);
    setGeneratedPrompts(null);
    const sessionSeed = Math.floor(Math.random() * 1000000);
    const numPrompts = Math.floor(duration / 12);

    const interactionName = interactionStyles.find(es => es.id === interactionStyle)?.name;
    const cameraName = cameraStyles.find(c => c.id === cameraStyle)?.name;

    const selectedCategoryObj = productCategories.find(pc => pc.id === productCategory);
    const categoryInfoInstruction = selectedCategoryObj ? `\n- NHÓM SẢN PHẨM: ${selectedCategoryObj.name}
    - ĐẶC TRƯNG CHẤT LIỆU & HÀNH ĐỘNG CỦA NHÓM SẢN PHẨM:
      + Phân nhóm: ${selectedCategoryObj.description}
      + Từ khóa tối ưu & hành động mô tả mong muốn:\n      ${selectedCategoryObj.keywords}` : '';

    const selectedCameraStyleObj = cameraStyles.find(c => c.id === cameraStyle);
    const selectedColor = colorGradings.find(cg => cg.id === colorGrading);

    const affiliateCategoriesInstruction = `\n- CẤU HÌNH PHIM CHUYÊN NGHIỆP:
      + Đã tích hợp sẵn Hiệu ứng chuyển cảnh trong Góc quay "${selectedCameraStyleObj?.name}": "${selectedCameraStyleObj?.transitionName}" -> lồng ghép các từ khóa hoặc hiệu ứng chuyển cảnh: "${selectedCameraStyleObj?.transitionKeyword}".
      + 8. Tâm trạng & Tông màu (Color Grading): ${selectedColor?.name} -> lồng ghép: "${selectedColor?.keyword}".`;

    const commerceInstruction = `\n- TÍCH HỢP SẢN PHẨM & TÍNH NĂNG: Đây là một video TVC quảng cáo chuyên nghiệp.
    - THÔNG TIN NỔI BẬT: ${productActionDescription || "Sản phẩm chất lượng cao, thiết kế hiện đại"}.
    - YÊU CẦU HÀNH ĐỘNG: AI phải dựa vào thông tin sản phẩm và điểm nổi bật này để thiết kế các kịch bản tương tác chân thực.
    - QUY TẮC TÊN NHÂN VẬT: Tuyệt đối sử dụng tên nhân vật (${charNamesList.slice(0, numCharacters).join(', ')}). KHÔNG dùng các đại từ xưng hô như "anh", "cô", "anh ta", "cô ấy", "người đàn ông", "người phụ nữ".
    - QUY TẮC NỐI TIẾP: Cảnh cuối của prompt trước PHẢI LÀ cảnh đầu của prompt sau.`;

    const outfitInstruction = customOutfit ? `\n- TRANG PHỤC: Sử dụng trang phục sau cho nhân vật: "${customOutfit}".` : `\n- TRANG PHỤC: Hãy tự gợi ý trang phục thời trang phù hợp cho từng nhân vật.`;
    const settingInstruction = settingMode === 'Theme' 
      ? `\n- QUY TẮC BỐI CẢNH: ${customSetting ? `BẮT BUỘC sử dụng và mô tả chi tiết bối cảnh: "${customSetting}". Hãy làm cho không gian này trở nên sống động cho quay TVC.` : 'Hãy tự gợi ý bối cảnh quảng cáo chuyên nghiệp cho sản phẩm.'}` 
      : '';

    let aiParts: any[] = [];
    try {
      const responseStr = await executeAiWithFallback(apiKeys, activeApiKeyIndex, setActiveApiKeyIndex, async (genAI) => {
          const response = await genAI.models.generateContent({
             model: 'gemini-3.5-flash',
             contents: `Bạn là một đạo diễn video quảng cáo Affiliate chuyên nghiệp.
  Hãy tạo kịch bản kịch tính và thu hút cho ${numPrompts} phần liên tiếp của một video bán hàng.
  Mỗi phần tương ứng 1 prompt kéo dài 12s.
  
  QUY TẮC VÀNG VỀ LIỀN MẠCH (VIDEO DUY NHẤT):
  1. HÀNH ĐỘNG NỐI TIẾP (BẮT BUỘC): Hành động KẾT THÚC của Part N PHẢI LÀ hành động KHỞI ĐẦU của Part N+1. Từ Part 2 trở đi, tập trung cao độ vào việc kế thừa, kết nối liền mạch và trơn tru hành động ăn uống, sử dụng sản phẩm từ mốc thời gian cuối của part liền trước để tạo mạch phim mượt mà. Ví dụ: Part 1 kết thúc với cảnh NAM đang cầm cốc nước cho lên miệng chuẩn bị uống, thì Part 2 PHẢI BẮT ĐẦU bằng cảnh NAM bắt đầu uống cốc nước đó.
  2. DỰA TRÊN TÍNH NĂNG: Các hành động tương tác phải trực tiếp minh họa cho "Thông tin nổi bật" của sản phẩm.
  3. MÔ TẢ CHI TIẾT NHƯNG NGẮN GỌN (STYLE): Hãy mô tả các hành động trong từng phân đoạn cực kỳ ngắn gọn, súc tích, tinh giản từ ngữ nhưng vẫn đầy đủ thông tin để AI hiểu và tạo ra video chân thật tuyệt đối.
  4. QUY TẮC TÊN GỌI (BẮT BUỘC): Tuyệt đối KHÔNG dùng các đại từ xưng hô như "anh", "cô", "anh ấy", "cô ấy", "người đàn ông", "người phụ nữ"... trong mô tả. LUÔN LUÔN dùng tên nhân vật (${charNamesList.slice(0, numCharacters).join(', ')}) để mô tả mọi hành động.
  5. CẤU TRÚC BÁN HÀNG:
     - Part 1: HOOK - Tạo sự tò mò (Hook), mở màn ấn tượng cùng sản phẩm.
     - Part 2: FEATURES - Trình diễn sâu các tính năng/điểm nổi bật (Exploration).
     - Part 3: PROOF/BENEFIT - Biểu cảm cực kỳ hài lòng (Proof), cho thấy sự thuyết phục.
     - Part 4+: CTA - Thúc giục mua hàng (CTA), chỉ tay/mời gọi nhiệt tình.
  6. QUY TẮC CHI TIẾT MÓN ĂN ĐẶC BIỆT (TÔM, CÀNG CUA...): Để mô phỏng hành động chân thực của người thật nhất khi ăn hải sản:
     - Nếu món ăn là tôm, hãy luôn mô tả hành động bằng tay bóc bỏ vỏ tôm rồi mới ăn phần thịt tôm bên trong (Ví dụ: '[Tên nhân vật] khéo léo dùng tay bóc bỏ vỏ của con tôm luộc màu sắc tươi tắn, để lộ phần thịt tôm trắng muốt căng mọng, sau đó đưa phần thịt tôm vào miệng nhai chậm rãi ngon lành').
     - Nếu món ăn là càng cua, hãy mô tả hành động tách/bẻ vỏ càng cua để lấy phần thịt cua ăn (Ví dụ: '[Tên nhân vật] dùng tay tách đôi vỏ cứng của càng cua, để lộ khối thịt cua trắng ngần tươi rói bên trong, rồi vui vẻ đưa phần thịt cua thơm ngon vào miệng thưởng thức').
  7. CẤM TUYỆT ĐỐI: 
     - Không dùng các từ "Part", "Next scene", "To be continued", "Nối tiếp...", "Hành động kết thúc của prompt trước..." trong nội dung mô tả. Hãy mô tả thẳng hành động tự nhiên.
     - KHÔNG sử dụng tên thương hiệu hoặc tên sản phẩm cụ thể trong mô tả hành động (productAction). Hãy gọi chung là "sản phẩm" hoặc mô tả theo tính chất vật lý của nó (VD: "chiếc áo", "món ăn", "thiết bị"...).
  
  Thông số:
  - Thông tin nổi bật/Sản phẩm: ${productActionDescription || "Trải nghiệm xuất sắc"}
  - Số lượng nhân vật: ${numCharacters} người
  - Tên các nhân vật: ${charNamesList.slice(0, numCharacters).join(', ')}
  - Phong cách: ${interactionName}
  - Góc quay: ${cameraName}${commerceInstruction}${outfitInstruction}${settingInstruction}${categoryInfoInstruction}${affiliateCategoriesInstruction}
  
  YÊU CẦU OUTPUT:
  Trả về ĐÚNG MỘT MẢNG JSON, không có text dư thừa, không có thẻ markdown như \`\`\`json.
  Bao gồm ĐÚNG ${numPrompts} phần tử (tương ứng ${numPrompts} part), mỗi phần tử đại diện cho 12s tiếp theo của video. Timeline phải được cộng dồn thời gian (ví dụ Part 1: 0-12s, Part 2: 12-24s, Part 3: 24-36s,...).
  Cấu trúc mỗi phần tử:
  [
    {
      "suggestedOutfit": {
         "vi": "Mô tả thật ngắn gọn trang phục riêng biệt từng người (" + charNamesList.slice(0, numCharacters).join(', ') + ") cho video quảng cáo (VD: NAM: áo thun đỏ, NGỌC: váy trắng...). MÔ TẢ NGẮN GỌN.",
         "en": "Brief separate outfit descriptions for each character (" + charNamesList.slice(0, numCharacters).join(', ') + ").",
         "zh": "为每个角色 (" + charNamesList.slice(0, numCharacters).join(', ') + ") 提供简短独立的服装描述。"
      },
      "suggestedSetting": {
         "vi": "Mô tả bối cảnh phù hợp với thông tin sản phẩm và mô tả thật ngắn gọn súc tích.",
         "en": "Short description of setting matching the product info. IF there is a specific context requirement, describe it in detail.",
         "zh": "简短描述与产品信息匹配的背景。如果有特定的背景要求，请详细描述。"
      },
      "suggestedExpression": {
         "vi": "Mô tả ngắn gọn biểu cảm gương mặt, vi cảm xúc của nhân vật (" + charNamesList.slice(0, numCharacters).join(', ') + ") phù hợp với phong cách " + interactionName + ".",
         "en": "Describe facial expressions and micro-emotions based on the selected interaction style.",
         "zh": "根据交互风格描述面部表情和微表情。"
      },
      "productAction": {
         "vi": "Mô tả hành động ngắn gọn, súc tích trong từng phân đoạn 2s. Đặt mốc thời gian và mô tả hành động cùng 1 dòng. Mỗi phân đoạn mới bắt buộc xuống dòng (dùng ký tự \\n) để ngăn cách. ĐỊNH DẠNG BẮT BUỘC ví dụ:\\n0-2s: [Hành động ngắn của nhân vật]\\n2-4s: [Hành động ngắn của nhân vật]\\n4-6s: [Hành động ngắn của nhân vật]\\n6-8s: [Hành động ngắn của nhân vật]\\n8-10s: [Hành động ngắn của nhân vật]\\n10-12s: [Hành động ngắn của nhân vật]\\n(Lưu ý: từ Part 2 trở đi, thời gian cộng dồn ví dụ:\\n12-14s: [Hành động ngắn]\\n14-16s: [Hành động ngắn])",
         "en": "Describe concise action for each 2s segment. Place the timestamp and action on the same line, with each segment on a new line (using \\n): e.g.\\n0-2s: [Action description]\\n2-4s: [Action description]",
         "zh": "简要描述每2秒的动作。将时间戳与动作描述置于同一行，每个时间段另起一行，例如：\\n0-2s: [动作描述]\\n2-4s: [动作描述]"
      }
    }
  ]`
          });
          return response.text;
        });
  
        if (responseStr) {
           aiParts = JSON.parse(responseStr.replace(/\`json|\`/g, '').trim());
        }
      } catch (e: any) {
        console.error("AI Generation failed:", e);
        alert("Lỗi khi kết nối AI tạo kịch bản: " + e.message);
        setIsGenerating(false);
        return;
      }

    const promptList: any[] = [];

    for (let i = 0; i < numPrompts; i++) {
        const aiPart = aiParts[i] || aiParts[0];

        const createPromptForLang = (langKey: "vi" | "en" | "zh") => {
          const labels = {
            vi: ["Bối cảnh", "Thời gian", "Phong cách", "Trang phục", "Biểu cảm", "Góc quay/Điểm nhìn", "Ảnh sản phẩm", "Lưu ý"],
            en: ["Setting", "Time", "Style", "Outfit", "Expression", "Camera Angle/POV", "Ảnh sản phẩm", "Note"],
            zh: ["背景", "时间", "风格", "服装", "表情", "相机角度/视角", "Ảnh sản phẩm", "注意"]
          }[langKey] || [];

          const timeVal = {
            vi: "Ban ngày",
            en: "Daytime",
            zh: "白昼"
          }[langKey];

          const colorGradingTrans = {
            Raw: { vi: "Cực thực tế (shot on iPhone, unedited raw footage, high realism)", en: "shot on iPhone, unedited raw footage, high realism", zh: "iPhone拍摄，未编辑的原片，高度真实感" },
            CinematicMoody: { vi: "Điện ảnh sang trọng (cinematic color grading, dark moody tones, high contrast)", en: "cinematic color grading, dark moody tones, high contrast", zh: "电影色彩分级，阴郁暗调，高对比度" },
            BrightAiry: { vi: "Trong trẻo/Hàn Quốc (bright K-pop aesthetic, pastel color palette, soft warm tones)", en: "bright K-pop aesthetic, pastel color palette, soft warm tones", zh: "明亮的 K-pop 美学，粉彩色调，柔和暖色调" },
            VibrantPop: { vi: "Rực rỡ/Bắt mắt (vibrant color saturation, eye-catching color pop)", en: "vibrant color saturation, eye-catching color pop", zh: "鲜艳的色彩饱和度, 醒目的色彩Pop" }
          }[colorGrading]?.[langKey] || "";

          const camId = selectedCameraStyleObj?.id || 'Hero';
          const transitionTrans = {
            Hero: { vi: "Xuyên thấu (Match Cut)", en: "lens cover transition", zh: "Match Cut 镜头遮挡过渡" },
            Panning: { vi: "Chuyển cảnh roi (Whip Pan)", en: "fast whip pan transition", zh: "Whip Pan 快速鞭摇镜头过渡" },
            Macro: { vi: "Xuyên thấu (Match Cut)", en: "lens cover transition", zh: "Match Cut 镜头遮挡过渡" },
            TopDown: { vi: "Trượt mượt mà (Smooth Slide)", en: "smooth linear slide transition", zh: "Smooth Slide 平滑线性滑动过渡" },
            Dynamic: { vi: "Chuyển cảnh roi (Whip Pan)", en: "fast whip pan transition", zh: "Whip Pan 快速鞭摇镜头过渡" },
            POV: { vi: "Cắt giật (Jump Cut)", en: "fast rhythmic jump cuts", zh: "Jump Cut 快速跳剪过渡" },
            Orbit: { vi: "Chuyển cảnh roi (Whip Pan)", en: "fast whip pan transition", zh: "Whip Pan 快速鞭摇镜头过渡" },
            Fixed: { vi: "Trượt mượt mà (Smooth Slide)", en: "smooth linear slide transition", zh: "Smooth Slide 平滑线性滑动过渡" },
            Tracking: { vi: "Cắt giật (Jump Cut)", en: "fast rhythmic jump cuts", zh: "Jump Cut 快速跳剪过渡" },
            DollyZoom: { vi: "Cắt giật (Jump Cut)", en: "fast rhythmic jump cuts", zh: "Jump Cut 快速跳剪过渡" },
            LowAngle: { vi: "Trượt mượt mà (Smooth Slide)", en: "smooth linear slide transition", zh: "Smooth Slide 平滑线性滑动过渡" }
          }[camId]?.[langKey] || "";

          const baseStyleText = {
            vi: "Điện ảnh siêu chân thực 8K, cinematic video.",
            en: "Photorealistic 8K cinema, cinematic video.",
            zh: "8K 超真实电影，电影视频。"
          }[langKey];

          const styleVal = `${baseStyleText}${colorGradingTrans ? ` [Core Style]: ${colorGradingTrans}.` : ''}${transitionTrans ? ` [Transition Style]: ${transitionTrans} (${selectedCameraStyleObj?.transitionKeyword}).` : ''}`;

          const cameraVal = selectedCameraStyleObj?.descriptions[langKey] || "";

          const noTextNote = {
            vi: "Không chữ trên màn hình, Không thoại, Không nhạc nền.",
            en: "No text on screen, No speech, No background music.",
            zh: "屏幕上无文字，无语音，无背景音乐。"
          }[langKey];

          const outfitDesc = customOutfit
            ? {
                vi: customOutfit,
                en: aiPart?.suggestedOutfit?.en || customOutfit,
                zh: aiPart?.suggestedOutfit?.zh || customOutfit,
              }[langKey]
            : (aiPart?.suggestedOutfit?.[langKey] || {
                vi: "Trang phục phù hợp quảng cáo.",
                en: "Outfit matches the commercial.",
                zh: "服装与广告相符。"
              }[langKey]);

          let outfitStr = outfitDesc;

          const settingVal = settingMode === 'Cameo'
            ? {
                vi: "Giữ nguyên bối cảnh gốc, môi trường gốc, background gốc, không thay đổi không gian, sử dụng bối cảnh gốc từ cameo.",
                en: "Keep original setting, original environment, original background, do not change space, use original setting from cameo.",
                zh: "保持原始背景，原始环境，原始背景图片，不改变空间，使用客串的原始背景。"
              }[langKey]
            : (aiPart?.suggestedSetting?.[langKey] || {
                vi: "Phòng khách hiện đại, ánh sáng ấm cúng.",
                en: "Modern living room, cozy lighting.",
                zh: "现代客厅，温馨的灯光。"
              }[langKey]);

          const interactionObj = interactionStyles.find(i => i.id === interactionStyle);
          const interactionDesc = interactionObj?.descriptions[langKey] || "";

          const actionText = aiPart?.productAction?.[langKey] || {
            vi: "Tương tác và thể hiện rõ tính năng sản phẩm.",
            en: "Interact and clearly show product features.",
            zh: "互动并清楚显示 product 功能。"
          }[langKey];

          const expressionText = aiPart?.suggestedExpression?.[langKey] || {
            vi: "Biểu cảm tự nhiên, cuốn hút.",
            en: "Natural, attractive expression.",
            zh: "自然、迷人的表情。"
          }[langKey];

          const moodWithInteraction = {
            vi: `${interactionDesc} ${expressionText}`,
            en: `${interactionDesc} ${expressionText}`,
            zh: `${interactionDesc} ${expressionText}`
          }[langKey];

          const productVal = {
            vi: "Giữ nguyên ngoại hình sản phẩm. Giữ nguyên màu sắc sản phẩm. Giữ nguyên kích thước sản phẩm. Giữ nguyên logo sản phẩm. Không thay đổi thiết kế Không thay đổi cấu trúc sản phẩm. Tạo đúng theo ảnh sản phẩm tải lên.",
            en: "Keep product appearance. Keep product color. Keep product size. Keep product logo. Do not change design. Do not change product structure. Generate exactly according to the uploaded product image.",
            zh: "保持产品外观。保持产品颜色。保持产品尺寸。保持产品标识。不改变设计。不改变产品结构。严格按照上传的产品图片生成。"
          }[langKey];

          const actionLabel = {
            vi: "Hành động",
            en: "Action",
            zh: "动作"
          }[langKey];

          const timelineLabel = {
            vi: "Timeline chi tiết",
            en: "Detailed timeline",
            zh: "详细时间轴"
          }[langKey];

          let finalPrompt = '';

          if (i === 0) {
            finalPrompt += `${labels[0]}: ${settingVal}\n`;
            finalPrompt += `${labels[1]}: ${timeVal}\n`;
            finalPrompt += `${labels[2]}: ${styleVal}\n`;
            finalPrompt += `${labels[3]}: ${outfitStr}\n`;
            finalPrompt += `${labels[4]}: ${moodWithInteraction}\n`;
            finalPrompt += `${labels[5]}: ${cameraVal}\n`;
            finalPrompt += `${labels[6]}: ${productVal}`;

            finalPrompt += `\n\n${timelineLabel}\n${actionLabel}:\n${actionText}`;
          } else {
            const continuationText = {
              vi: "Mô tả: tiếp nối hành động cảnh trước đó\nGiữ nguyên trang phục ở cảnh trước. giữ nguyên vẹn toàn bộ phong cách ở cảnh trước\nGiữ nguyên ngoại hình sản phẩm. Giữ nguyên màu sắc sản phẩm. Giữ nguyên kích thước sản phẩm. Giữ nguyên logo sản phẩm. Không thay đổi thiết kế Không thay đổi cấu trúc sản phẩm. Tạo đúng theo ảnh sản phẩm trước đó\n",
              en: "Description: continuing the action of the previous scene\nKeep the same outfit as the previous scene. Keep the exact style/vibe from the previous scene\nKeep the product appearance unchanged. Keep the product color unchanged. Keep the product size unchanged. Keep the product logo unchanged. Do not change the design. Do not change the product structure. Create exactly according to the previous product image.\n",
              zh: "描述: 延续前一个场景的动作\n保留前一场景的角色服装。保持前一场景的整体风格不变。\n保持产品外观不变。保持产品颜色不变。保持产品尺寸不变。保持产品标志不变。不改变设计。不改变产品结构。完全按照之前的产品图片创建。\n"
            }[langKey];
            finalPrompt += `${continuationText}${timelineLabel}\n${actionLabel}:\n${actionText}`;
          }

          finalPrompt += `\n\n${labels[7]}: ${noTextNote}`;

          return finalPrompt;
        };

        promptList.push({
          id: sessionSeed + i,
          index: i + 1,
          vi: createPromptForLang('vi'),
          en: createPromptForLang('en'),
          zh: createPromptForLang('zh')
        });
    }

    setGeneratedPrompts(promptList);
    setIsGenerating(false);
  };

const copyToClipboard = (text: string, key: string) => {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    document.body.removeChild(textArea);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const downloadAllPrompts = () => {
    if (!generatedPrompts) return;
    
    let content = "=== CHUỖI PROMPT AFFILIATE ===\n\n";
    generatedPrompts.forEach((prompt, idx) => {
      content += `PART ${idx + 1}\n`;
      content += `--------------------------\n`;
      content += `[TIẾNG VIỆT]\n${prompt.vi}\n\n`;
      content += `[ENGLISH]\n${prompt.en}\n\n`;
      content += `[CHINESE]\n${prompt.zh}\n\n`;
      content += `==========================\n\n`;
    });

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `affiliate_prompts_${new Date().getTime()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center p-4 font-sans">
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-8 w-full max-w-sm shadow-2xl animate-in fade-in zoom-in duration-300">
          <div className="flex items-center justify-center mb-6">
            <div className="p-3 bg-blue-500/10 rounded-xl">
              <Key className="text-blue-500" size={32} />
            </div>
          </div>
          <h2 className="text-2xl font-black text-center text-white uppercase tracking-tight mb-2">Đăng Nhập</h2>
          <p className="text-center text-neutral-400 text-sm mb-6">Liên hệ Admin Nam <span className="text-red-500 font-bold">0981028794</span> để được cấp mật khẩu</p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-neutral-400 uppercase mb-2 block">Tên đăng nhập</label>
              <input 
                type="text" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-black border border-neutral-800 rounded-xl p-3 text-white focus:border-blue-600 focus:outline-none transition-colors"
                placeholder="Nhập tên đăng nhập"
                required
              />
            </div>
            <div>
              <label className="text-xs font-bold text-neutral-400 uppercase mb-2 block">Mật khẩu</label>
              <input 
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-black border border-neutral-800 rounded-xl p-3 text-white focus:border-blue-600 focus:outline-none transition-colors"
                placeholder="Nhập mật khẩu"
                required
              />
            </div>
            
            {loginError && <p className="text-red-500 text-sm text-center font-medium">{loginError}</p>}
            
            <button 
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl font-bold text-white hover:opacity-90 active:scale-95 transition-all shadow-lg shadow-blue-900/20 mt-4"
            >
              Vào ứng dụng
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-4 font-sans flex flex-col items-center pb-36">
      {/* API Key Modal */}
      {showApiKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 w-full max-w-lg shadow-2xl animate-in fade-in zoom-in duration-300">
            <div className="flex items-center gap-3 mb-4 text-blue-500">
              <Key size={24} />
              <h2 className="text-xl font-black uppercase tracking-tight">Cấu hình API Key (Affiliate)</h2>
            </div>
            <p className="text-sm text-neutral-400 mb-4 leading-relaxed">
              Vui lòng nhập API Key để tạo kịch bản video bán hàng chuyên nghiệp.
            </p>
            <textarea
              value={tempApiKeysInput}
              onChange={(e) => setTempApiKeysInput(e.target.value)}
              placeholder={`AIzaSy...`}
              className="w-full h-32 bg-black border border-neutral-800 rounded-xl p-4 text-xs font-mono text-neutral-300 mb-4 focus:outline-none focus:border-blue-600 transition-colors shadow-inner"
            ></textarea>
            <div className="flex flex-col gap-3">
              <button
                onClick={handleSaveApiKeys}
                className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl font-bold text-white hover:opacity-90 active:scale-95 transition-all shadow-lg shadow-blue-900/20"
              >
                Lưu Danh Sách API Key
              </button>
              <a 
                href="https://aistudio.google.com/api-keys" 
                target="_blank" 
                rel="noreferrer" 
                className="text-xs text-center text-blue-400 hover:text-blue-300 underline underline-offset-2 flex items-center justify-center gap-1"
              >
                <Link size={12} /> Hướng dẫn lấy API KEY MIỄN PHÍ
              </a>
              {apiKeys.length > 0 && (
                <button
                  onClick={() => setShowApiKeyModal(false)}
                  className="w-full py-2 mt-2 bg-neutral-800 rounded-xl font-semibold text-neutral-400 hover:text-white transition-colors"
                >
                  Đóng
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Promo Modal */}
      {showPromoModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 w-full max-w-lg shadow-2xl animate-in fade-in zoom-in duration-300 relative max-h-[90vh] overflow-y-auto overflow-x-hidden">
            <button 
              onClick={() => setShowPromoModal(false)}
              className="absolute top-4 right-4 p-2 bg-neutral-800/80 hover:bg-neutral-700 rounded-full text-neutral-400 hover:text-white transition-colors z-10"
            >
              <X size={20} />
            </button>
            <div className="text-center mb-6 pr-6">
              <h2 className="text-xl font-black text-center text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-red-500 uppercase tracking-tight leading-tight">
                🎁 Bạn đang được tặng<br/>APP TẠO CÂU LỆNH AI MIỄN PHÍ
              </h2>
              <p className="text-sm text-neutral-300 mt-2 font-medium">
                Ứng dụng AI giúp làm video phát triển kênh bán hàng, Affiliate
              </p>
            </div>
            
            <div className="bg-gradient-to-b from-neutral-800/50 to-transparent p-4 rounded-2xl mb-4 border border-neutral-800">
              <p className="text-sm font-semibold mb-3 text-white leading-relaxed">
                Nếu bạn muốn được kèm riêng 1:1 để phát triển kênh Facebook, TikTok, Shopee Affiliate và ứng dụng AI nhanh hơn, mạnh hơn.
              </p>
              <div className="bg-red-500/10 text-red-400 font-bold px-4 py-3 rounded-xl flex items-start gap-2 border border-red-500/20 mb-4">
                <span>📌</span> 
                <span>Kèm riêng 1:1 với học phí: 8.666.888đ/khóa</span>
              </div>
              
              <div className="space-y-4 text-sm text-neutral-300">
                <p className="font-bold text-white">Bạn sẽ nhận được:</p>
                <div>
                  <p className="font-semibold text-blue-400 mb-1">1️⃣ Hỗ trợ phát triển kênh</p>
                  <ul className="list-disc pl-5 space-y-1 text-neutral-400 text-xs">
                    <li>Facebook, TikTok, Shopee Affiliate</li>
                    <li>Định hướng nội dung đúng tệp</li>
                    <li>Tăng giữ chân & viral video</li>
                    <li>Xây dựng hệ thống nội dung đều</li>
                    <li>Tối ưu chuyển đổi bán hàng</li>
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-blue-400 mb-1">2️⃣ Nâng cấp & cập nhật AI</p>
                  <ul className="list-disc pl-5 space-y-1 text-neutral-400 text-xs">
                    <li>AI làm video, tạo hình ảnh</li>
                    <li>AI viết content, kịch bản</li>
                    <li>AI phục vụ bán hàng & Affiliate</li>
                    <li>Cập nhật xu hướng AI mới liên tục</li>
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-blue-400 mb-1">3️⃣ Tư vấn giải pháp Marketing</p>
                  <ul className="list-disc pl-5 space-y-1 text-neutral-400 text-xs">
                    <li>Chăm sóc khách hàng cũ & mới hiệu quả</li>
                    <li>Tối ưu tin nhắn, tăng chuyển đổi</li>
                    <li>Xây dựng quy trình bán hàng</li>
                    <li>Ứng dụng AI vào kinh doanh hằng ngày</li>
                  </ul>
                </div>
              </div>
            </div>
            
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
              <p className="font-bold text-blue-400 mb-2 text-sm">Phù hợp với:</p>
              <ul className="list-disc pl-5 space-y-1 text-neutral-300 text-xs">
                <li>Người mới bắt đầu kiếm tiền online</li>
                <li>Chủ shop đang bán hàng online</li>
                <li>Người làm Affiliate</li>
                <li>Người muốn phát triển thương hiệu cá nhân bằng video AI</li>
              </ul>
            </div>
            
          </div>
        </div>
      )}

      <div className="w-full flex justify-end max-w-2xl px-2">
        <div className="flex items-center flex-wrap justify-end gap-3 w-full">
          {timeLeftStr && (
            <span className="text-xs font-bold text-neutral-400 flex items-center gap-1">
              <Clock size={12} className="text-blue-500" /> Còn lại: {timeLeftStr}
            </span>
          )}
          <button 
            onClick={() => setShowApiKeyModal(true)}
            className="text-xs font-bold text-neutral-500 hover:text-blue-400 flex items-center gap-1 transition-colors"
          >
            <Key size={12} /> Cấu hình API ({apiKeys.length} keys)
          </button>
          <button 
            onClick={() => {
              setIsLoggedIn(false);
              localStorage.removeItem('isAuth');
              localStorage.removeItem('loginTimestamp');
            }}
            className="text-xs font-bold text-red-500 hover:text-red-400 flex items-center gap-1 transition-colors ml-2"
          >
            <LogOut size={12} /> Đăng xuất
          </button>
        </div>
      </div>

      <div className="w-full max-w-2xl mb-8 mt-4 text-center">
        <h1 className="text-4xl font-black tracking-tighter bg-gradient-to-r from-blue-500 via-indigo-500 to-cyan-500 bg-clip-text text-transparent flex items-center justify-center gap-2 uppercase">
          <ShoppingBag className="text-blue-500" /> Affiliate Pro Video
        </h1>
        <p className="text-neutral-500 text-sm font-medium mt-1">Hệ thống tạo Prompt quảng cáo Affiliate chuyên nghiệp</p>
      </div>

      <div className="w-full max-w-2xl space-y-6">
        {/* Product Section */}
        <section className="bg-neutral-900/50 border border-neutral-800 rounded-3xl p-6 shadow-xl backdrop-blur-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-blue-500/10 rounded-lg">
              <ShoppingBag className="text-blue-500" size={20} />
            </div>
            <h3 className="text-lg font-bold">Thông tin sản phẩm Affiliate</h3>
          </div>
          
          <div className="space-y-4">
            <div className="relative">
              <label className="text-xs font-bold text-neutral-400 uppercase mb-2 block">Số nhân vật</label>
              <div className="flex bg-black/50 border border-neutral-800 rounded-xl p-1">
                {[1, 2, 3].map((num) => (
                  <button
                    key={num}
                    onClick={() => setNumCharacters(num)}
                    className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${numCharacters === num ? 'bg-blue-600 text-white shadow-lg' : 'text-neutral-500 hover:text-white'}`}
                  >
                    {num} {num === 1 ? 'Người' : 'Người'}
                  </button>
                ))}
              </div>
            </div>

            {/* Cấu hình Bối cảnh, Thời lượng & Thời trang */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              {/* Bối cảnh */}
              <div className="bg-black/35 p-4 rounded-2xl border border-neutral-800/80 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-3 text-emerald-400 text-[10px] font-black uppercase tracking-wider">
                    <MonitorPlay size={12} /> Bối cảnh phim
                  </div>
                  <div className="flex bg-neutral-900 border border-neutral-800/80 p-0.5 rounded-lg mb-2">
                    <button 
                      type="button"
                      onClick={() => setSettingMode('Cameo')} 
                      className={`flex-1 py-1 rounded font-bold text-[10px] transition-all ${settingMode === 'Cameo' ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/10' : 'text-neutral-500 hover:text-neutral-300'}`}
                    >
                      Cameo gốc
                    </button>
                    <button 
                      type="button"
                      onClick={() => setSettingMode('Theme')} 
                      className={`flex-1 py-1 rounded font-bold text-[10px] transition-all ${settingMode === 'Theme' ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/10' : 'text-neutral-500 hover:text-neutral-300'}`}
                    >
                      Tùy chọn
                    </button>
                  </div>
                </div>
                {settingMode === 'Theme' ? (
                  <div className="animate-in fade-in duration-200 mt-1">
                    <input
                      type="text"
                      placeholder="Mô tả bối cảnh..."
                      value={customSetting}
                      onChange={(e) => setCustomSetting(e.target.value)}
                      className="w-full bg-neutral-950 border border-neutral-800 rounded-lg py-1.5 px-2 text-white focus:outline-none focus:border-emerald-600 transition-all text-[10px] font-medium placeholder-neutral-600"
                    />
                  </div>
                ) : (
                  <div className="text-[9px] text-neutral-500 italic mt-1 leading-normal">
                    Giữ nguyên bối cảnh từ video cameo của bạn
                  </div>
                )}
              </div>

              {/* Thời lượng video */}
              <div className="bg-black/35 p-4 rounded-2xl border border-neutral-800/80 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-3 text-blue-400 text-[10px] font-black uppercase tracking-wider">
                    <Clock size={12} /> Thời lượng video
                  </div>
                  <div className="flex items-center justify-between bg-neutral-900 border border-neutral-800/80 rounded-lg p-0.5 h-7">
                    <button 
                      type="button"
                      onClick={() => handleDurationChange('minus')} 
                      className="p-1 hover:text-white transition-colors text-neutral-500"
                    >
                      <ChevronDown size={14}/>
                    </button>
                    <span className="font-extrabold text-[10px] text-white">{duration} giây</span>
                    <button 
                      type="button"
                      onClick={() => handleDurationChange('plus')} 
                      className="p-1 hover:text-white transition-colors text-neutral-500"
                    >
                      <ChevronUp size={14}/>
                    </button>
                  </div>
                </div>
                <div className="text-[9px] text-neutral-500 leading-tight mt-2.5 italic">
                  Tương đương {duration / 12} segments liên tiếp
                </div>
              </div>

              {/* Thời trang (nhập thủ công) */}
              <div className="bg-black/35 p-4 rounded-2xl border border-neutral-800/80 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-3 text-purple-400 text-[10px] font-black uppercase tracking-wider">
                    <Shirt size={12} /> Thời trang nhân vật
                  </div>
                  <input
                    type="text"
                    placeholder="Mô tả trang phục quần áo..."
                    value={customOutfit}
                    onChange={(e) => setCustomOutfit(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg py-1.5 px-2.5 text-white focus:outline-none focus:border-purple-600 transition-all text-[10px] font-medium placeholder-neutral-600 h-7"
                  />
                </div>
                <div className="text-[9px] text-neutral-500 leading-tight mt-2.5 italic">
                  Thời trang nhập tự do, điều chỉnh thủ công
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-neutral-400 uppercase mb-2 block">Nhóm sản phẩm (Tối ưu hóa hành động riêng biệt)</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mb-4">
                {productCategories.map((pc) => (
                  <button
                    key={pc.id}
                    type="button"
                    onClick={() => setProductCategory(pc.id)}
                    className={`p-3 rounded-2xl border text-left transition-all ${
                      productCategory === pc.id
                        ? 'bg-blue-600/20 border-blue-500 text-blue-400 shadow-lg shadow-blue-500/10'
                        : 'bg-black/30 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                    }`}
                  >
                    <div className="font-extrabold text-xs">{pc.name}</div>
                    <div className="text-[9px] text-neutral-500 mt-1 leading-normal line-clamp-2">{pc.description}</div>
                  </button>
                ))}
              </div>
              
              {/* Show optimized keywords of selected category for visual validation */}
              {productCategory && (
                <div className="bg-blue-500/5 border border-blue-500/10 rounded-xl p-3 text-[10px] text-neutral-400 space-y-1 animate-in fade-in duration-300">
                  <span className="font-extrabold text-blue-400 block uppercase tracking-wider">💡 ĐẶC TRẢ HÀNH ĐỘNG & TỪ KHÓA TỐI ƯU SẼ ĐƯỢC GỬI CHO AI:</span>
                  <div className="whitespace-pre-line font-mono text-neutral-500 text-[9px] leading-relaxed">
                    {productCategories.find(pc => pc.id === productCategory)?.keywords}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="text-xs font-bold text-neutral-400 uppercase mb-2 block">Mô tả sản phẩm & Tính năng nổi bật</label>
              <textarea 
                value={productActionDescription}
                onChange={(e) => setProductActionDescription(e.target.value)}
                placeholder="Ví dụ: Máy massage cổ thông minh, 5 chế độ rung, thiết kế nhỏ gọn. Hoặc: Kem chống nắng dạng sữa, thấm nhanh, không nhờn rít..."
                className="w-full h-24 bg-black/50 border border-neutral-800 rounded-xl p-3 text-sm focus:border-blue-500 focus:outline-none transition-colors"
              />
            </div>
          </div>
        </section>

        {/* Configurations Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="bg-neutral-900/50 border border-neutral-800 rounded-3xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <Camera className="text-green-500" size={18} />
              <h3 className="font-bold">Góc quay Video</h3>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {cameraStyles.map(c => (
                <button
                  key={c.id}
                  onClick={() => setCameraStyle(c.id)}
                  className={`p-3 rounded-2xl border text-[10px] font-bold transition-all flex flex-col items-center text-center justify-between min-h-[96px] ${cameraStyle === c.id ? 'bg-green-500/20 border-green-500 text-green-400 shadow-md transform scale-[1.02]' : 'bg-black/30 border-neutral-800/80 text-neutral-500 hover:border-neutral-700'}`}
                >
                  <div className="flex flex-col items-center gap-1 w-full">
                    <span className="text-base">{c.icon}</span>
                    <span className="leading-tight">{c.name}</span>
                  </div>
                  <div className="mt-2 w-full pt-1.5 border-t border-neutral-800/30 flex flex-col items-center">
                    <span className="text-[7px] uppercase tracking-wider text-neutral-500 font-black mb-0.5">Hiệu ứng phù hợp:</span>
                    <span className="text-[8px] font-bold text-orange-400 font-mono italic truncate max-w-full leading-none">{c.transitionName}</span>
                  </div>
                </button>
              ))}
            </div>
          </section>

          <section className="bg-neutral-900/50 border border-neutral-800 rounded-3xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <Zap className="text-yellow-500" size={18} />
              <h3 className="font-bold">Phong cách tương tác</h3>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {interactionStyles.map(s => (
                <button
                  key={s.id}
                  onClick={() => setInteractionStyle(s.id)}
                  className={`p-2 rounded-xl border text-[10px] font-bold transition-all flex flex-col items-center gap-1 ${interactionStyle === s.id ? 'bg-yellow-500/20 border-yellow-500 text-yellow-400' : 'bg-black/30 border-neutral-800 text-neutral-500 hover:border-neutral-700'}`}
                >
                  <span className="text-sm">{s.icon}</span>
                  {s.name}
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* NÂNG CẤP MỤC: Danh mục Mới cho Affiliate */}
        <div className="bg-neutral-900/30 border border-neutral-800/80 rounded-3xl p-6 space-y-6 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 border-b border-neutral-800 pb-3">
            <Sparkles className="text-blue-500" size={20} />
            <div>
              <h3 className="text-base font-black uppercase tracking-tight text-white">Cấu Hình Nâng Cao Cho Affiliate</h3>
              <p className="text-[10px] text-neutral-500 font-medium">Bảo đảm tính nguyên bản sản phẩm và cấu hình hiệu ứng mượt mà</p>
            </div>
          </div>

          <div className="space-y-4">
            {/* 8. Tâm trạng & Tông màu */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-yellow-400 text-xs font-black uppercase">
                <Sparkles size={14} />
                <span>Cấu hình Tâm trạng & Tông màu (Color Grading)</span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {colorGradings.map((cg) => (
                  <button
                    key={cg.id}
                    type="button"
                    onClick={() => setColorGrading(cg.id)}
                    className={`p-3 rounded-xl border text-[10px] font-bold text-left transition-all flex flex-col justify-between h-[68px] ${
                      colorGrading === cg.id
                        ? 'bg-yellow-500/20 border-yellow-500 text-yellow-400 shadow-md transform scale-[1.01]'
                        : 'bg-black/30 border-neutral-800/80 text-neutral-500 hover:border-neutral-700'
                    }`}
                  >
                    <div className="leading-tight">{cg.name}</div>
                    <div className="text-[8px] text-neutral-500 font-mono italic truncate w-full">{cg.keyword}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <p className="text-neutral-400 mt-2 text-sm font-medium italic">"Hành động liền mạch - Chuyên gia bán hàng"</p>
      </div>

      <div className="w-full max-w-2xl space-y-4">

        <button
          onClick={generatePrompts}
          disabled={isGenerating}
          className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl font-black text-lg hover:shadow-xl transition-all flex items-center justify-center gap-3 active:scale-[0.95] disabled:opacity-50"
        >
          {isGenerating ? <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div> : <><Zap size={22} fill="currentColor" /> XUẤT CHUỖI PROMPT AFFILIATE</>}
        </button>

        {generatedPrompts && (
          <div className="space-y-10 mt-8 pb-36">
            <div className="flex justify-center">
              <button
                onClick={downloadAllPrompts}
                className="flex items-center gap-2 px-6 py-3 bg-neutral-800 hover:bg-neutral-700 text-white rounded-xl border border-neutral-700 shadow-xl transition-all font-bold active:scale-95"
              >
                <Download size={18} className="text-blue-500" /> TẢI XUỐNG TẤT CẢ PROMPT (.txt)
              </button>
            </div>

            {generatedPrompts.map((prompt, pIdx) => (
              <div key={prompt.id} className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center justify-between mb-4">
                   <div className="flex items-center gap-2 px-3 py-1 bg-neutral-900 border border-neutral-800 rounded-full text-[10px] font-black text-neutral-400">
                      PART {prompt.index}
                   </div>
                   <div className="text-[10px] font-black text-neutral-600 uppercase tracking-widest text-right">
                     Affiliate Video Script
                   </div>
                </div>

                <div className="space-y-4">
                  {[
                    { lang: 'vi', label: 'TIẾNG VIỆT', content: prompt.vi, color: 'border-blue-500/20' },
                    { lang: 'en', label: 'ENGLISH', content: prompt.en, color: 'border-emerald-500/20' },
                    { lang: 'zh', label: 'CHINESE', content: prompt.zh, color: 'border-amber-500/20' }
                  ].map((item) => {
                    const uniqueKey = `${prompt.id}-${item.lang}`;
                    return (
                      <div key={item.lang} className={`bg-neutral-900/60 rounded-2xl border ${item.color} overflow-hidden`}>
                        <div className="bg-neutral-800/40 px-4 py-2 flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <span className="text-[9px] font-black tracking-tighter text-neutral-400">{item.label}</span>
                            {item.lang === 'vi' && (
                              <button 
                                onClick={() => handleSyncPrompt(prompt.id)}
                                disabled={syncingPromptId === prompt.id}
                                className="flex items-center gap-1 px-2 py-1 bg-orange-600/80 hover:bg-orange-500 text-white text-[9px] font-bold rounded-md transition-all active:scale-95 disabled:opacity-50"
                              >
                                {syncingPromptId === prompt.id ? <div className="animate-spin h-3 w-3 border-b-2 border-white rounded-full"></div> : <RefreshCw size={10} />}
                                ĐỒNG BỘ
                              </button>
                            )}
                          </div>
                          <button 
                            onClick={() => copyToClipboard(item.content, uniqueKey)}
                            className={`flex items-center gap-1 text-[9px] font-bold px-2 py-1 rounded-md transition-all ${
                                copiedKey === uniqueKey ? 'text-green-500' : 'text-neutral-500 hover:text-white'
                            }`}
                          >
                            {copiedKey === uniqueKey ? <Check size={10} /> : <Copy size={10} />} {copiedKey === uniqueKey ? 'COPIED' : 'COPY'}
                          </button>
                        </div>
                        <div className="p-4">
                          {item.lang === 'vi' ? (
                            <textarea
                              ref={(el) => {
                                if (el) {
                                  el.style.height = 'auto';
                                  el.style.height = el.scrollHeight + 'px';
                                }
                              }}
                              value={item.content}
                              onChange={(e) => {
                                setGeneratedPrompts(prev => prev?.map(p => 
                                  p.id === prompt.id ? { ...p, vi: e.target.value } : p
                                ) || null);
                              }}
                              className="w-full bg-transparent text-[11px] md:text-xs leading-relaxed text-neutral-300 whitespace-pre-wrap font-sans border-none focus:ring-0 resize-none overflow-hidden outline-none"
                            />
                          ) : (
                            <pre className="text-[11px] md:text-xs leading-relaxed text-neutral-300 whitespace-pre-wrap font-sans">
                              {item.content}
                            </pre>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-neutral-900/90 backdrop-blur-md border-t border-red-500/30 p-4 text-center shadow-[0_-10px_30px_rgba(239,68,68,0.05)]">
          <p className="text-sm font-black text-white uppercase tracking-wider">
            Hỗ trợ liên hệ <span className="text-red-500 text-base">Nam 0981028794</span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default App;
