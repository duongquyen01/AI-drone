import type { QuizQuestion } from "../types/game.ts";

export const OFFLINE_ELEMENTARY_AI_QUESTIONS: QuizQuestion[] = [
  {
    id: "off-1",
    topic: "Khái niệm AI",
    question: "Trí tuệ nhân tạo (AI) là gì?",
    options: [
      "Một loại cây trồng trong nông trại thông minh",
      "Chương trình máy tính có thể học và giải quyết vấn đề như con người",
      "Một chiếc điều khiển tivi thông thường",
      "Một trò chơi xếp hình bằng gỗ",
    ],
    correctIndex: 1,
    explanation:
      "AI là công nghệ giúp máy tính biết học hỏi từ dữ liệu, nhận biết hình ảnh, âm thanh và hỗ trợ con người.",
  },
  {
    id: "off-2",
    topic: "Nông nghiệp thông minh",
    question: "Drone gắn camera AI bay trên cánh đồng có thể giúp bác nông dân làm gì?",
    options: [
      "Phát hiện cây nào đang thiếu nước hoặc bị sâu bệnh",
      "Làm trời mưa bất cứ lúc nào",
      "Biến đất sỏi thành vàng",
      "Nấu cơm cho cả gia đình",
    ],
    correctIndex: 0,
    explanation:
      "Drone AI chụp ảnh lá cây và nhận diện cây khô héo để tưới đúng chỗ, tiết kiệm nước cho nông trại.",
  },
  {
    id: "off-3",
    topic: "Cách AI học tập",
    question: "Để AI nhận biết được đâu là quả táo và đâu là quả cam, chúng ta cần làm gì trước?",
    options: [
      "Cho máy tính ngủ qua đêm",
      "Cho AI xem rất nhiều hình ảnh mẫu về quả táo và quả cam",
      "Đặt quả táo lên bàn phím",
      "Tắt màn hình máy tính đi",
    ],
    correctIndex: 1,
    explanation:
      "AI học từ dữ liệu! Càng xem nhiều hình ảnh mẫu được gắn nhãn đúng, AI nhận diện càng chính xác.",
  },
  {
    id: "off-4",
    topic: "Nhận diện giọng nói",
    question: "Ứng dụng nào dưới đây đang sử dụng công nghệ AI nghe hiểu giọng nói?",
    options: [
      "Chiếc đèn bàn bật tắt bằng công tắc cơ",
      "Trợ lý ảo trả lời câu hỏi khi em nói vào micro",
      "Quyển vở ghi chép bài học",
      "Cục tẩy bút chì",
    ],
    correctIndex: 1,
    explanation:
      "Trợ lý ảo dùng AI chuyển giọng nói thành chữ và hiểu ý định để trả lời hoặc thực hiện lệnh giúp em.",
  },
  {
    id: "off-5",
    topic: "An toàn AI",
    question: "Khi trò chuyện với một chatbot AI trên mạng, thông tin nào em KHÔNG nên chia sẻ?",
    options: [
      "Câu hỏi về bài tập khoa học tự nhiên",
      "Địa chỉ nhà riêng, số điện thoại và mật khẩu của gia đình",
      "Câu hỏi tại sao bầu trời có màu xanh",
      "Yêu cầu kể một câu chuyện cổ tích về cây xanh",
    ],
    correctIndex: 1,
    explanation:
      "Em luôn phải giữ bí mật thông tin cá nhân như địa chỉ, số điện thoại, mật khẩu để bảo vệ an toàn cho mình và gia đình.",
  },
  {
    id: "off-6",
    topic: "Nhận diện hình ảnh",
    question: "Tính năng mở khóa điện thoại bằng cách nhìn vào camera trước sử dụng khả năng gì của AI?",
    options: [
      "Nhận diện khuôn mặt",
      "Dự báo thời tiết",
      "Dịch tiếng Anh sang tiếng Việt",
      "Chơi nhạc tự động",
    ],
    correctIndex: 0,
    explanation:
      "Camera kết hợp AI phân tích các đặc điểm khuôn mặt của chủ nhân để mở khóa an toàn.",
  },
  {
    id: "off-7",
    topic: "Trung thực với AI",
    question: "Nếu AI gợi ý đáp án bài tập về nhà, cách dùng nào là thông minh và trung thực nhất?",
    options: [
      "Chép y nguyên mà không cần đọc hiểu",
      "Đọc phần giải thích của AI để tự hiểu bài rồi tự làm",
      "Xóa sạch tên tác giả rồi nhận là mình tự nghĩ ra",
      "Không bao giờ hỏi thầy cô nữa",
    ],
    correctIndex: 1,
    explanation:
      "AI là người bạn hỗ trợ học tập, giúp giải thích kiến thức để em tự hiểu và tiến bộ hơn.",
  },
  {
    id: "off-8",
    topic: "Robot thông minh",
    question: "Robot hút bụi tự động tránh được chân bàn và cầu thang nhờ bộ phận nào?",
    options: [
      "Bánh xe bằng kẹo dẻo",
      "Cảm biến kết hợp bộ xử lý AI lập bản đồ phòng",
      "Đèn pin chiếu sáng",
      "Loa phát nhạc to",
    ],
    correctIndex: 1,
    explanation:
      "Cảm biến giúp robot 'nhìn' thấy vật cản và AI tính toán đường đi để không bị va chạm hay rơi cầu thang.",
  },
  {
    id: "off-9",
    topic: "Kiểm tra thông tin",
    question: "Khi AI trả lời một thông tin lạ, em nên làm gì?",
    options: [
      "Tin ngay 100% không cần suy nghĩ",
      "Kiểm tra lại qua sách giáo khoa hoặc hỏi thầy cô, bố mẹ",
      "Chia sẻ cho cả lớp ngay lập tức",
      "Tắt máy và không học bài nữa",
    ],
    correctIndex: 1,
    explanation:
      "AI đôi khi cũng có thể nhầm lẫn! Luôn kiểm chứng lại kiến thức quan trọng với thầy cô, bố mẹ hoặc sách vở đáng tin cậy.",
  },
  {
    id: "off-10",
    topic: "Bảo vệ môi trường",
    question: "AI giúp bảo vệ rừng và thiên nhiên bằng cách nào sau đây?",
    options: [
      "Nghe âm thanh trong rừng để phát hiện tiếng cưa cây trái phép",
      "Chặt hết cây để đếm số lượng",
      "Xả thêm khói bụi vào không khí",
      "Làm cạn nước sông hồ",
    ],
    correctIndex: 0,
    explanation:
      "Các cảm biến âm thanh thông minh dùng AI giúp kiểm lâm phát hiện sớm tiếng máy cưa hoặc cháy rừng để kịp thời bảo vệ cây xanh.",
  },
  {
    id: "off-11",
    topic: "Dịch ngôn ngữ",
    question: "Khi đi du lịch và muốn hiểu biển chỉ dẫn bằng tiếng nước ngoài, công cụ AI nào giúp ích nhất?",
    options: [
      "Ứng dụng dịch thuật bằng camera AI",
      "Máy tính cộng trừ bỏ túi",
      "Đồng hồ bấm giờ",
      "Đèn giao thông",
    ],
    correctIndex: 0,
    explanation:
      "Camera dịch thuật dùng AI nhận diện chữ viết trong ảnh và dịch sang tiếng Việt chỉ trong vài giây.",
  },
  {
    id: "off-12",
    topic: "Dữ liệu sạch",
    question: "Điều gì xảy ra nếu chúng ta dạy AI bằng những bức ảnh bị mờ hoặc dán sai tên con vật?",
    options: [
      "AI sẽ học sai và đoán nhầm tên con vật",
      "AI tự sửa lại màn hình máy tính",
      "AI chạy nhanh gấp 10 lần",
      "Không ảnh hưởng gì cả",
    ],
    correctIndex: 0,
    explanation:
      "Chất lượng dữ liệu quyết định độ thông minh của AI. Dữ liệu rõ ràng và chính xác giúp AI đưa ra kết quả đúng.",
  },
  {
    id: "off-13",
    topic: "Giao thông thông minh",
    question: "Đèn giao thông có gắn AI ở ngã tư đông đúc có lợi ích gì?",
    options: [
      "Tự điều chỉnh thời gian đèn xanh hợp lý để giảm kẹt xe",
      "Đổi màu đèn thành màu tím cho đẹp",
      "Tắt hết đèn vào giờ cao điểm",
      "Bắt xe cộ phải đi lùi",
    ],
    correctIndex: 0,
    explanation:
      "AI quan sát lượng xe trên từng làn đường để điều phối đèn tín hiệu, giúp mọi người di chuyển an toàn và thông thoáng hơn.",
  },
  {
    id: "off-14",
    topic: "Phân biệt thật giả",
    question: "Hình ảnh do AI vẽ ra đôi khi có dấu hiệu nào giúp em nhận biết?",
    options: [
      "Chi tiết bất thường như bàn tay thừa ngón hoặc chữ viết bị méo",
      "Bức ảnh tỏa ra mùi hoa hồng thật",
      "Bức ảnh tự động phát sáng trong bóng tối khi tắt máy",
      "Tờ giấy in ảnh tự bay lên trời",
    ],
    correctIndex: 0,
    explanation:
      "Quan sát kỹ các chi tiết nhỏ như ngón tay, bóng đổ hay chữ viết giúp em nhận ra ảnh được tạo bởi AI.",
  },
  {
    id: "off-15",
    topic: "Gợi ý thông minh",
    question: "Vì sao trang xem video thiếu nhi thường gợi ý thêm các video khoa học khi em hay xem chủ đề này?",
    options: [
      "Do thuật toán AI ghi nhận sở thích xem của em để gợi ý phù hợp",
      "Do chiếc loa tự chọn ngẫu nhiên",
      "Do pin máy tính gần hết",
      "Do bàn phím bị kẹt nút",
    ],
    correctIndex: 0,
    explanation:
      "AI phân tích lịch sử những nội dung em yêu thích để đề xuất video tương tự, nhưng em vẫn nên chọn lọc thời gian xem hợp lý nhé!",
  },
  {
    id: "off-16",
    topic: "Y tế & Sức khỏe",
    question: "Trong bệnh viện, AI hỗ trợ bác sĩ như thế nào?",
    options: [
      "Xem ảnh chụp X-quang nhanh hơn để gợi ý dấu hiệu bất thường",
      "Thay thế hoàn toàn tình cảm và sự chăm sóc của bác sĩ",
      "Nấu cháo cho bệnh nhân",
      "Thay đổi màu áo của y tá",
    ],
    correctIndex: 0,
    explanation:
      "AI giúp bác sĩ phân tích hình ảnh y khoa rất nhanh và chính xác hơn, còn bác sĩ luôn là người đưa ra quyết định cuối cùng.",
  },
  {
    id: "off-17",
    topic: "Cảm xúc & Con người",
    question: "Điểm khác biệt lớn nhất giữa con người và AI là gì?",
    options: [
      "Con người có cảm xúc thật, tình yêu thương và sự sáng tạo tự nhiên",
      "AI biết ăn cơm còn con người thì không",
      "Con người không thể học kiến thức mới",
      "AI có thể tự lớn lên bằng cách uống nước",
    ],
    correctIndex: 0,
    explanation:
      "AI chỉ tính toán dựa trên chương trình và dữ liệu, còn con người có trái tim, cảm xúc thật và trí tưởng tượng phong phú.",
  },
  {
    id: "off-18",
    topic: "Tiết kiệm năng lượng",
    question: "Trong lớp học thông minh, AI có thể giúp tiết kiệm điện bằng cách nào?",
    options: [
      "Tự động tắt đèn và điều hòa khi không còn ai trong phòng",
      "Bật toàn bộ đèn suốt cả cuối tuần",
      "Mở to loa hết cỡ",
      "Che kín hết cửa sổ lại",
    ],
    correctIndex: 0,
    explanation:
      "Cảm biến thông minh và AI nhận biết phòng trống để ngắt thiết bị điện không cần thiết, giúp bảo vệ Trái Đất.",
  },
  {
    id: "off-19",
    topic: "Chữ viết tay",
    question: "Ứng dụng học toán quét bài làm trên giấy của em để kiểm tra phép tính dùng công nghệ AI nào?",
    options: [
      "Nhận diện chữ viết và ký tự quang học (OCR)",
      "Phát sóng radio FM",
      "Sạc pin không dây",
      "Đo nhiệt độ nước",
    ],
    correctIndex: 0,
    explanation:
      "AI đọc được các con số viết tay qua camera và kiểm tra xem phép tính đã chính xác chưa.",
  },
  {
    id: "off-20",
    topic: "Âm nhạc & Sáng tạo",
    question: "Khi dùng AI tạo một bức tranh chú mèo lái drone, em cần nhập vào điều gì?",
    options: [
      "Một câu mô tả rõ ràng (câu lệnh / prompt)",
      "Mật khẩu ngân hàng của bố mẹ",
      "Đổ nước lên màn hình",
      "Tắt wifi đi",
    ],
    correctIndex: 0,
    explanation:
      "Câu mô tả chi tiết (prompt) giúp AI hiểu ý tưởng sáng tạo của em để vẽ đúng nhân vật và bối cảnh.",
  },
  {
    id: "off-21",
    topic: "Thời tiết & Mùa màng",
    question: "AI giúp dự báo mưa bão chính xác hơn bằng cách nào?",
    options: [
      "Phân tích dữ liệu từ vệ tinh, gió và độ ẩm trong nhiều năm",
      "Đoán mò theo ngày sinh nhật",
      "Tung đồng xu may rủi",
      "Hỏi các bạn cá dưới ao",
    ],
    correctIndex: 0,
    explanation:
      "AI xử lý hàng triệu số liệu khí tượng rất nhanh để dự đoán thời tiết, giúp nông dân bảo vệ cây trồng.",
  },
  {
    id: "off-22",
    topic: "An toàn mạng",
    question: "Nếu nhận được video có hình ảnh bạn thân nói điều kỳ lạ đòi tiền, em cần nghĩ tới rủi ro AI nào?",
    options: [
      "Công nghệ giả mạo khuôn mặt và giọng nói (Deepfake)",
      "Màn hình bị bám bụi",
      "Pin điện thoại sắp đầy",
      "Loa bị nhỏ tiếng",
    ],
    correctIndex: 0,
    explanation:
      "Kẻ xấu có thể dùng AI ghép mặt và giọng nói giả. Em hãy luôn hỏi lại bố mẹ hoặc gọi trực tiếp cho bạn để xác nhận!",
  },
  {
    id: "off-23",
    topic: "Phân loại rác",
    question: "Thùng rác thông minh gắn camera AI ở trường học có thể làm gì?",
    options: [
      "Nhận biết chai nhựa, giấy hay rác hữu cơ để phân loại đúng ngăn",
      "Biến vỏ chuối thành cục tẩy",
      "Tự bay lên mặt trăng",
      "Giấu sạch rác dưới gầm bàn",
    ],
    correctIndex: 0,
    explanation:
      "AI nhận diện vật liệu giúp phân loại rác tái chế dễ dàng, giữ sân trường luôn xanh sạch đẹp.",
  },
  {
    id: "off-24",
    topic: "Ô tô tự hành",
    question: "Xe tự lái dùng AI cần nhận biết những gì trên đường phố để đi an toàn?",
    options: [
      "Người đi bộ, đèn giao thông, vạch kẻ đường và xe khác",
      "Chỉ cần nhìn màu sơn của nhà bên đường",
      "Đếm số lá rơi trên vỉa hè",
      "Nghe bài hát phát trên đài",
    ],
    correctIndex: 0,
    explanation:
      "AI kết hợp camera và radar liên tục quan sát người đi bộ, biển báo và đèn tín hiệu để điều khiển xe an toàn.",
  },
  {
    id: "off-25",
    topic: "Học ngoại ngữ",
    question: "Ứng dụng học tiếng Anh chấm điểm phát âm của em hoạt động dựa trên khả năng gì của AI?",
    options: [
      "Nghe và so sánh âm thanh giọng nói với phát âm chuẩn",
      "Đo chiều cao của người học",
      "Kiểm tra màu áo của em",
      "Đếm số trang sách trong cặp",
    ],
    correctIndex: 0,
    explanation:
      "AI phân tích từng âm tiết em đọc để chỉ ra chỗ nào phát âm hay và chỗ nào cần luyện thêm.",
  },
  {
    id: "off-26",
    topic: "Tôn trọng bản quyền",
    question: "Khi sử dụng hình ảnh hoặc bài viết do AI hỗ trợ tạo ra cho bài thuyết trình, em nên làm gì?",
    options: [
      "Nói rõ với thầy cô và các bạn phần nào có sự hỗ trợ của AI",
      "Giấu kín và nói dối là tự vẽ hoàn toàn trong 5 phút",
      "Xóa tên bạn cùng nhóm",
      "Không ghi nguồn bất kỳ thông tin nào",
    ],
    correctIndex: 0,
    explanation:
      "Trung thực và ghi nhận công cụ hỗ trợ là thói quen văn minh khi học tập cùng AI.",
  },
  {
    id: "off-27",
    topic: "Tưới tiêu tự động",
    question: "Vì sao cảm biến độ ẩm đất kết hợp AI lại tốt hơn việc tưới cây theo giờ cố định?",
    options: [
      "Chỉ tưới khi đất thực sự khô, tránh ngập úng và tiết kiệm nước",
      "Làm cây không cần ánh nắng mặt trời nữa",
      "Giúp cây biến thành màu tím",
      "Tưới thật nhiều nước ngay cả khi trời đang mưa bão",
    ],
    correctIndex: 0,
    explanation:
      "AI xem xét độ ẩm đất và dự báo mưa để quyết định lượng nước vừa đủ, giúp cây khỏe mạnh và bảo vệ nguồn nước.",
  },
];

export function shuffleQuestionOptions(
  options: string[],
  correctIndex: number,
): { options: string[]; correctIndex: number } {
  const tagged = options.map((text, idx) => ({
    text,
    isCorrect: idx === correctIndex,
  }));
  for (let i = tagged.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
  }
  return {
    options: tagged.map((item) => item.text),
    correctIndex: Math.max(
      0,
      tagged.findIndex((item) => item.isCorrect),
    ),
  };
}

export function pickQuestionsFromPool(
  sourcePool: QuizQuestion[],
  count: number,
): QuizQuestion[] {
  if (sourcePool.length === 0 || count <= 0) {
    return [];
  }
  const pool = [...sourcePool];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const result: QuizQuestion[] = [];
  for (let i = 0; i < count; i++) {
    const q = pool[i % pool.length];
    const shuffled = shuffleQuestionOptions(q.options, q.correctIndex);
    result.push({
      ...q,
      id: `${q.id}-pick-${i}`,
      options: shuffled.options,
      correctIndex: shuffled.correctIndex,
    });
  }
  return result;
}

export function pickOfflineQuestions(count: number): QuizQuestion[] {
  return pickQuestionsFromPool(OFFLINE_ELEMENTARY_AI_QUESTIONS, count);
}
