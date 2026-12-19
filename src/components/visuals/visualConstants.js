/**
 * Hằng số thuần JS dùng chung cho cả component SVG (.jsx) và engine sinh đề/script kiểm thử Node.js.
 */

export const SOLID_SHAPE_NAMES = {
  cylinder: 'Khối trụ',
  sphere: 'Khối cầu',
  cube: 'Khối lập phương',
  prism: 'Khối hộp chữ nhật',
};

export const QUAD_VARIANT_ANSWERS = {
  'trapezoid-ah-bh': 3,
  'trapezoid-3-bands': 4,
  'trapezoid-2-wings': 8,
  'strip-3': 6,
  'grid-2x2': 9,
  'trapezoid-left-diag': 4,
};

export const TRIANGLE_VARIANT_ANSWERS = {
  'interior-median': 8,
};

export const COLLINEAR_SEGMENT_ANSWERS = {
  3: 3,
  4: 6,
  5: 10,
};

export const LINE_TYPE_LABELS = {
  segment: 'Đoạn thẳng',
  line: 'Đường thẳng',
  curve: 'Đường cong',
  polyline: 'Đường gấp khúc',
};
