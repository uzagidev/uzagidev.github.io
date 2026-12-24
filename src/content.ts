// Toàn bộ chữ trên trang nằm ở đây. Sửa nội dung thì chỉ cần sửa file này.

export type PropName = "page" | "bike" | "keyboard" | "laptop";

export interface Project {
  name: string;
  description: string;
  tech: string[];
  url: string;
  /** Vật thể 3D đại diện cho dự án, cắm trên bề mặt hành tinh Dự án. */
  landmark: PropName;
}

export const profile = {
  name: "uzagidev",
  intro: "Một câu giới thiệu ngắn về bạn.",
  github: "https://github.com/uzagidev",
  /** Điền email vào đây nếu muốn hiện nút gửi mail ở mục Liên hệ. */
  email: "",
};

export const about = {
  title: "Chào, mình là uzagi",
  paragraphs: [
    "Đoạn giới thiệu thứ nhất: bạn là ai và đang làm gì.",
    "Đoạn giới thiệu thứ hai: điều bạn quan tâm hoặc muốn làm tiếp.",
  ],
};

// Nội dung giữ chỗ: thay bằng dự án thật khi sẵn sàng.
export const projects: Project[] = [
  {
    name: "Dự án một",
    description: "Mô tả ngắn về dự án: nó giải quyết việc gì, dành cho ai và bạn đã làm phần nào.",
    tech: ["Công nghệ A", "Công nghệ B", "Công nghệ C"],
    url: "#du-an-1",
    landmark: "page",
  },
  {
    name: "Dự án hai",
    description: "Mô tả ngắn về dự án: nó giải quyết việc gì, dành cho ai và bạn đã làm phần nào.",
    tech: ["Công nghệ A", "Công nghệ B", "Công nghệ C"],
    url: "#du-an-2",
    landmark: "bike",
  },
  {
    name: "Dự án ba",
    description: "Mô tả ngắn về dự án: nó giải quyết việc gì, dành cho ai và bạn đã làm phần nào.",
    tech: ["Công nghệ A", "Công nghệ B", "Công nghệ C"],
    url: "#du-an-3",
    landmark: "keyboard",
  },
  {
    name: "Dự án bốn",
    description: "Mô tả ngắn về dự án: nó giải quyết việc gì, dành cho ai và bạn đã làm phần nào.",
    tech: ["Công nghệ A", "Công nghệ B", "Công nghệ C"],
    url: "#du-an-4",
    landmark: "laptop",
  },
];

// Nội dung giữ chỗ.
export const tools = {
  title: "Đồ nghề mang theo",
  groups: [
    { name: "Nhóm một", items: ["Công cụ A", "Công cụ B", "Công cụ C"] },
    { name: "Nhóm hai", items: ["Công cụ A", "Công cụ B", "Công cụ C"] },
    { name: "Nhóm ba", items: ["Công cụ A", "Công cụ B", "Công cụ C"] },
  ],
};

export const contact = {
  title: "Hạ cánh rồi, nói chuyện nhé",
  text: "Có ý tưởng hay câu hỏi? Tìm mình trên GitHub.",
};
