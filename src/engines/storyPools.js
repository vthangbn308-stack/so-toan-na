/**
 * Kho ngữ cảnh lời văn đồng bộ (Pha 2):
 * - 4 bối cảnh khép kín: Góc học tập/Kệ sách, Cửa hàng giá chẵn nghìn đồng, Vườn cây/Gian bếp, Sân trường/Lớp học.
 * - 10 tên bạn lớp 2 (luôn chọn 2 tên KHÁC NHAU).
 * - Tối thiểu 3 mẫu diễn đạt tự nhiên + đảo vai cho mỗi dạng lời văn.
 */

export const FRIEND_NAMES = ['Na', 'An', 'Minh', 'Lan', 'Bảo', 'Hà', 'Chi', 'Vy', 'Khoa', 'Dũng'];

export function pickItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Trả về 2 tên bạn luôn KHÁC NHAU.
 */
export function pickTwoDistinctNames(preferFirst = null) {
  const first = preferFirst && FRIEND_NAMES.includes(preferFirst) ? preferFirst : pickItem(FRIEND_NAMES);
  const others = FRIEND_NAMES.filter((n) => n !== first);
  const second = pickItem(others);
  return [first, second];
}

/**
 * 1. Gói Góc học tập / Kệ sách & Vườn cây / Gian bếp cho bài lời văn 2 bước (nhiều hơn / ít hơn rồi tính tổng).
 */
export const TWO_STEP_CONTEXTS = [
  {
    group: 'study',
    l1: 'Ngăn trên',
    l2: 'Ngăn dưới',
    item: 'quyển truyện',
    unit: 'quyển',
  },
  {
    group: 'study',
    l1: 'Giá sách xanh',
    l2: 'Giá sách gỗ',
    item: 'quyển sách',
    unit: 'quyển',
  },
  {
    group: 'study',
    l1: 'Hộp bút lớn',
    l2: 'Hộp bút nhỏ',
    item: 'chiếc bút màu',
    unit: 'chiếc',
  },
  {
    group: 'garden',
    l1: 'Giỏ đỏ',
    l2: 'Giỏ xanh',
    item: 'quả cam',
    unit: 'quả',
  },
  {
    group: 'garden',
    l1: 'Rổ thứ nhất',
    l2: 'Rổ thứ hai',
    item: 'quả táo',
    unit: 'quả',
  },
  {
    group: 'garden',
    l1: 'Luống hoa trước',
    l2: 'Luống hoa sau',
    item: 'bông hoa cúc',
    unit: 'bông',
  },
  {
    group: 'school',
    l1: 'Lớp 2A',
    l2: 'Lớp 2B',
    item: 'bộ cờ vua',
    unit: 'bộ',
  },
  {
    group: 'school',
    l1: 'Tổ 1',
    l2: 'Tổ 2',
    item: 'bức tranh vẽ',
    unit: 'bức',
  },
];

/**
 * 3+ mẫu diễn đạt lời văn 2 bước (đảo nhiều hơn / ít hơn tự nhiên).
 */
export function buildTwoStepPrompt({ l1, l2, item, unit, v1, diff, more }) {
  const cmp = more ? 'nhiều hơn' : 'ít hơn';
  const templates = [
    `${l1} có ${v1} ${item}. ${l2} có ${cmp} ${l1.toLowerCase()} ${diff} ${unit}. Hỏi cả hai có tất cả bao nhiêu ${item}?`,
    `Trên bàn học, ${l1.toLowerCase()} xếp ${v1} ${item}, còn ${l2.toLowerCase()} có ${cmp} ${l1.toLowerCase()} ${diff} ${unit}. Tính tổng số ${item} của cả hai.`,
    `Biết ${l1.toLowerCase()} có ${v1} ${item} và ${l2.toLowerCase()} ${cmp} ${l1.toLowerCase()} đúng ${diff} ${unit}. Hỏi cả hai bên gộp lại được bao nhiêu ${item}?`,
  ];
  // Mẫu 2 chỉ hợp ngữ cảnh góc học tập; nếu không dùng 2 mẫu còn lại + mẫu bổ sung
  if (l1.includes('Lớp') || l1.includes('Luống') || l1.includes('Tổ')) {
    return pickItem([
      templates[0],
      templates[2],
      `${l1} chuẩn bị ${v1} ${item}. ${l2} chuẩn bị ${cmp} ${l1} ${diff} ${unit}. Hỏi cả hai có tất cả bao nhiêu ${item}?`,
    ]);
  }
  return pickItem(templates);
}

/**
 * 2. Gói Cửa hàng nhỏ (giá chẵn nghìn đồng, phù hợp Lớp 2).
 */
export const SHOP_ITEMS = [
  { name: 'chiếc bút chì', price: 4 },
  { name: 'cục tẩy trắng', price: 3 },
  { name: 'chiếc thước kẻ', price: 6 },
  { name: 'quyển vở ô ly', price: 9 },
  { name: 'tập nhãn vở', price: 5 },
  { name: 'tập giấy vẽ', price: 12 },
  { name: 'hộp sáp màu', price: 18 },
  { name: 'quyển truyện tranh', price: 24 },
  { name: 'hộp bút vải', price: 28 },
  { name: 'bộ ghép hình nhỏ', price: 32 },
  { name: 'chiếc kẹp sách', price: 7 },
  { name: 'hộp đất nặn', price: 16 },
];

export function buildShopChangePrompt({ buyer, item1, item2, paid }) {
  const templates = [
    `${buyer} vào hiệu sách mua 1 ${item1.name} giá ${item1.price} nghìn đồng và 1 ${item2.name} giá ${item2.price} nghìn đồng. ${buyer} đưa cô bán hàng ${paid} nghìn đồng. Hỏi cô bán hàng trả lại ${buyer} bao nhiêu nghìn đồng?`,
    `Ở tiệm văn phòng phẩm, ${buyer} chọn 1 ${item1.name} (${item1.price} nghìn đồng) cùng 1 ${item2.name} (${item2.price} nghìn đồng). Nếu ${buyer} trả tờ ${paid} nghìn đồng thì còn thừa mấy nghìn đồng?`,
    `${buyer} có ${paid} nghìn đồng. ${buyer} mua hết ${item1.price} nghìn đồng cho ${item1.name} và ${item2.price} nghìn đồng cho ${item2.name}. Hỏi ${buyer} còn lại bao nhiêu nghìn đồng?`,
  ];
  return pickItem(templates);
}

/**
 * 3. Gói Nhân + Cộng lẻ / Chia đều rồi bớt / Chia túi có dư.
 */
export const GROUP_CONTAINERS = [
  { container: 'hộp', item: 'chiếc bánh quy', unit: 'chiếc' },
  { container: 'túi', item: 'quả cam', unit: 'quả' },
  { container: 'giỏ', item: 'quả dâu tây', unit: 'quả' },
  { container: 'khay', item: 'quả trứng', unit: 'quả' },
  { container: 'hộp', item: 'cây bút sáp', unit: 'cây' },
  { container: 'bó', item: 'bông hoa', unit: 'bông' },
];

export function buildMulPlusPrompt({ name, container, item, unit, base, groups, extra }) {
  const templates = [
    `${name} xếp đều ${groups} ${container}, mỗi ${container} có ${base} ${item}, bên ngoài vẫn còn lẻ ${extra} ${unit}. Hỏi ${name} có tất cả bao nhiêu ${item}?`,
    `Trong bếp có ${groups} ${container} đựng ${item}, mỗi ${container} đúng ${base} ${unit} và thêm ${extra} ${unit} để trên đĩa. Tính tổng số ${item}.`,
    `Mỗi ${container} chứa ${base} ${item}. ${name} lấy ${groups} ${container} đầy và nhặt thêm ${extra} ${unit} nữa. Hỏi có tất cả bao nhiêu ${item}?`,
  ];
  return pickItem(templates);
}

/**
 * 4. Gói Chuyển đồ giữa 2 bạn / 2 kệ & Làm ngược cho một nửa.
 */
export const TRANSFER_ITEMS = [
  { item: 'viên bi', unit: 'viên' },
  { item: 'nhãn vở', unit: 'nhãn' },
  { item: 'tấm thẻ hình', unit: 'tấm' },
  { item: 'quyển truyện', unit: 'quyển' },
  { item: 'bông hoa giấy', unit: 'bông' },
  { item: 'chiếc kẹo', unit: 'chiếc' },
];

export function buildTransferEqualizePrompt({ n1, n2, item, unit, v1, v2 }) {
  const templates = [
    `${n1} có ${v1} ${item}, ${n2} có ${v2} ${item}. Hỏi ${n1} phải cho ${n2} bao nhiêu ${unit} để số ${item} của hai bạn bằng nhau?`,
    `Góc học tập của ${n1} có ${v1} ${item}, còn ${n2} chỉ có ${v2} ${item}. Cần chuyển từ ${n1} sang ${n2} mấy ${unit} để hai bạn có số ${item} như nhau?`,
    `${n1} sưu tầm được ${v1} ${item}, nhiều hơn ${n2} (có ${v2} ${item}). Hỏi ${n1} tặng ${n2} bao nhiêu ${unit} thì hai bạn có bằng nhau?`,
  ];
  return pickItem(templates);
}

/**
 * 5. Gói Xếp hàng sân trường / lớp học (đảo đầu hàng / cuối hàng & trước / sau).
 */
export const QUEUE_ACTIVITIES = [
  'hàng thể dục trên sân trường',
  'hàng xếp vào thư viện',
  'hàng nhận phiếu đọc sách',
  'hàng lên xe đi dã ngoại',
];

export function buildQueuePrompt({ name, activity, mode, a, b }) {
  if (mode === 'before-after') {
    const templates = [
      `Trong ${activity}, đứng trước ${name} có ${a} bạn và đứng sau ${name} có ${b} bạn. Hỏi cả hàng đó có tất cả bao nhiêu bạn?`,
      `Các bạn lớp 2 xếp thành một ${activity}. Phía trước ${name} có ${a} bạn, phía sau ${name} có ${b} bạn. Tính số bạn của cả hàng.`,
      `Ở ${activity}, nếu đếm phía trước ${name} thấy ${a} bạn, còn phía sau ${name} thấy ${b} bạn. Hỏi hàng đó gồm bao nhiêu bạn?`,
    ];
    return pickItem(templates);
  }
  const templates = [
    `Trong ${activity}, tính từ đầu hàng ${name} đứng thứ ${a}, còn tính từ cuối hàng ${name} đứng thứ ${b}. Hỏi cả hàng có bao nhiêu bạn?`,
    `Khi đứng trong ${activity}, ${name} là bạn thứ ${a} nếu đếm từ đầu hàng và là bạn thứ ${b} nếu đếm từ cuối hàng. Cả hàng có tất cả mấy bạn?`,
    `Ở ${activity}, đếm từ cuối hàng lên ${name} ở vị trí thứ ${b}, còn đếm từ đầu hàng xuống ${name} ở vị trí thứ ${a}. Hỏi hàng đó có bao nhiêu bạn?`,
  ];
  return pickItem(templates);
}

/**
 * 6. Đồ vật đo thước kẻ lệch vạch 0 (RulerSVG).
 */
export const RULER_OBJECTS = [
  { label: 'Bút chì màu', kind: 'pencil' },
  { label: 'Bút chì gỗ', kind: 'pencil' },
  { label: 'Đoạn ruy-băng', kind: 'ribbon' },
  { label: 'Băng giấy màu', kind: 'ribbon' },
  { label: 'Thanh sáp màu', kind: 'crayon' },
  { label: 'Miếng gỗ nhỏ', kind: 'bar' },
];
