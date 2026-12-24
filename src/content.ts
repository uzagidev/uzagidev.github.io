// Toàn bộ chữ trên trang nằm ở đây, mỗi ngôn ngữ một bản.
// Dấu ~ thay cho khoảng trắng ở chỗ không được xuống dòng, ví dụ giữa một từ ghép: "quan~tâm".
// Phần "giữ chỗ" / "placeholder" là để thay bằng nội dung thật.

import type { TechIcon } from "./techIcons";

export type Lang = "vi" | "en";
export type LandmarkName = "dragonfruit" | "watermelon" | "mangosteen" | "pineapple";

export interface Project {
  name: string;
  description: string;
  tech: string[];
  /** Để trống thì không hiện link. */
  url: string;
  /** Ảnh chụp dự án, đặt trong public (ví dụ "/images/projects/mot.webp", tỉ lệ 16:10). Để trống thì hiện ảnh giữ chỗ. */
  image: string;
}

/**
 * Khoá của Web3Forms để form liên hệ gửi email và nội dung người xem nhập về hộp thư của bạn.
 * Lấy miễn phí tại https://web3forms.com (nhập email, khoá được gửi vào hộp thư).
 * Khoá này được thiết kế để công khai, không làm lộ địa chỉ email.
 */
export const FORM_KEY: string = "";

export const siteName = "uzagidev";

/** Vật thể 3D cắm trên hành tinh Dự án, theo thứ tự dự án. */
export const landmarks: LandmarkName[] = ["dragonfruit", "watermelon", "mangosteen", "pineapple"];

export interface Tool {
  name: string;
  /** Logo hiện trong bảng và trên huy hiệu 3D; danh sách có sẵn nằm trong techIcons.ts. */
  icon: TechIcon;
}

/** Đồ nghề, dùng chung cho cả hai ngôn ngữ. Mỗi nhóm là một thùng đồ trên Sao Hoả, chứa vừa đẹp 1 tới 5 món. */
const toolGroups: { name: string; items: Tool[] }[] = [
  {
    name: "Front-end",
    items: [
      { name: "HTML", icon: "html" },
      { name: "CSS", icon: "css" },
      { name: "JavaScript", icon: "javascript" },
      { name: "TypeScript", icon: "typescript" },
      { name: "React", icon: "react" },
    ],
  },
  {
    name: "Back-end",
    items: [
      { name: "Python", icon: "python" },
      { name: "C#", icon: "csharp" },
      { name: "Node.js", icon: "nodejs" },
    ],
  },
  {
    name: "Database",
    items: [
      { name: "SQL Server", icon: "sqlserver" },
      { name: "PostgreSQL", icon: "postgresql" },
    ],
  },
  {
    name: "DevOps",
    items: [
      { name: "Docker", icon: "docker" },
      { name: "Kubernetes", icon: "kubernetes" },
    ],
  },
];

const vi = {
  description: "Trang cá nhân của uzagidev.",
  home: "Về đầu trang",
  sections: "Các mục",
  /** Tên hiện khi bấm vào vật trong cảnh 3D: [tên, ghi chú]. */
  names: {
    station: ["Trạm Vũ trụ Quốc tế ISS", "Từ năm 1998"],
    hubble: ["Kính viễn vọng Hubble", "Phóng năm 1990"],
    sputnik: ["Sputnik 1", "Vệ tinh đầu tiên, 1957"],
    webb: ["Kính James Webb", "Phóng năm 2021"],
    juno: ["Juno", "Tới Sao Mộc, phóng năm 2011"],
    voyager: ["Voyager 1", "Phóng năm 1977"],
    dragonfruit: ["Thanh long", ""],
    watermelon: ["Dưa hấu", ""],
    mangosteen: ["Măng cụt", ""],
    pineapple: ["Trái thơm và cam", ""],
    keyboard: ["Bàn phím tách đôi", ""],
    laptop: ["Laptop", ""],
    bike: ["Xe đạp", ""],
    headphones: ["Tai nghe", ""],
    mouse: ["Chuột", ""],
    mug: ["Cà phê", ""],
  },
  nav: { about: "Giới thiệu", projects: "Dự án", tools: "Đồ nghề", contact: "Liên hệ" },
  /** Tên các chặng trên bản đồ hành trình. */
  stops: ["Xuất phát", "Trái Đất", "Mặt Trăng", "Sao Hoả", "Sao Thổ"],
  switchTo: { short: "EN", label: "Switch to English" },
  intro: "Một câu giới~thiệu ngắn về~bạn.",
  about: {
    title: "Chào, mình là uzagi",
    paragraphs: [
      "Đoạn giới thiệu thứ nhất: bạn là ai và đang~làm~gì.",
      "Đoạn giới thiệu thứ hai: điều bạn quan~tâm hoặc muốn làm~tiếp.",
    ],
  },
  projects: ["một", "hai", "ba", "bốn"].map((n): Project => ({
    name: `Dự án ${n}`,
    description: "Mô tả ngắn về dự án: nó giải~quyết việc~gì, dành~cho~ai và~bạn đã~làm phần~nào.",
    tech: ["Công nghệ A", "Công nghệ B", "Công nghệ C"],
    url: "",
    image: "",
  })),
  techLabel: "Công nghệ",
  projectLink: "Xem dự án",
  tools: {
    title: "Đồ~nghề mang~theo",
    groups: toolGroups,
  },
  contact: {
    title: "Hạ cánh rồi, giữ liên~lạc~nhé",
    text: "Để~lại email và vài~dòng, mình sẽ viết~lại cho~bạn.",
    label: "Email của bạn",
    placeholder: "ban@example.com",
    messageLabel: "Nội dung",
    messagePlaceholder: "Ví~dụ: Liên~hệ công~việc",
    send: "Gửi",
    sending: "Đang gửi…",
    sent: "Đã gửi. Mình sẽ viết cho~bạn~sớm.",
    invalid: "Email chưa đúng dạng. Ví dụ: ban@example.com",
    failed: "Chưa gửi được. Kiểm~tra kết~nối~mạng rồi bấm Gửi~lại.",
    unavailable: "Form chưa được kết nối nên nội~dung chưa gửi~đi. Bạn quay~lại sau~nhé.",
  },
};

export type Content = typeof vi;
export type NamedThing = keyof Content["names"];

const en: Content = {
  description: "The personal site of uzagidev.",
  home: "Back to top",
  sections: "Sections",
  /** Tên hiện khi bấm vào vật trong cảnh 3D: [tên, ghi chú]. */
  names: {
    station: ["International Space Station", "Since 1998"],
    hubble: ["Hubble Space Telescope", "Launched 1990"],
    sputnik: ["Sputnik 1", "The first satellite, 1957"],
    webb: ["James Webb Space Telescope", "Launched 2021"],
    juno: ["Juno", "To Jupiter, launched 2011"],
    voyager: ["Voyager 1", "Launched 1977"],
    dragonfruit: ["Dragon fruit", ""],
    watermelon: ["Watermelon", ""],
    mangosteen: ["Mangosteen", ""],
    pineapple: ["Pineapple and orange", ""],
    keyboard: ["Split keyboard", ""],
    laptop: ["Laptop", ""],
    bike: ["Bicycle", ""],
    headphones: ["Headphones", ""],
    mouse: ["Mouse", ""],
    mug: ["Coffee", ""],
  },
  nav: { about: "About", projects: "Projects", tools: "Tools", contact: "Contact" },
  stops: ["Launch", "Earth", "The Moon", "Mars", "Saturn"],
  switchTo: { short: "VI", label: "Chuyển sang tiếng Việt" },
  intro: "One short sentence introducing you.",
  about: {
    title: "Hi, I’m uzagi",
    paragraphs: [
      "First placeholder paragraph: who you~are and what you~do.",
      "Second placeholder paragraph: what you care about or want to do~next.",
    ],
  },
  projects: ["one", "two", "three", "four"].map((n) => ({
    name: `Project ${n}`,
    description: "A short placeholder description: what it solves, who it is for and which part you~built.",
    tech: ["Technology A", "Technology B", "Technology C"],
    url: "",
    image: "",
  })),
  techLabel: "Technologies",
  projectLink: "View project",
  tools: {
    title: "Tools on board",
    groups: toolGroups,
  },
  contact: {
    title: "We’ve landed. Stay in~touch",
    text: "Leave your email and a short note. I’ll write~back.",
    label: "Your email",
    placeholder: "you@example.com",
    messageLabel: "Message",
    messagePlaceholder: "e.g. Contact for work",
    send: "Send",
    sending: "Sending…",
    sent: "Sent. I’ll write to you soon.",
    invalid: "That email doesn’t look right. Example: you@example.com",
    failed: "It didn’t send. Check your connection, then press Send again.",
    unavailable: "This form isn’t connected yet, so nothing was sent. Please come back later.",
  },
};

/** Đổi mọi dấu ~ thành khoảng trắng không ngắt dòng. */
function tie<T>(value: T): T {
  if (typeof value === "string") return value.replace(/~/g, "\u00a0") as T;
  if (Array.isArray(value)) return value.map(tie) as T;
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, tie(v)])) as T;
  return value;
}

export const content: Record<Lang, Content> = { vi: tie(vi), en: tie(en) };
