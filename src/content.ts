import { projectsIn } from "./projects";
import type { TechIcon } from "./techIcons";
import { tie } from "./tie";

export type Lang = "vi" | "en";
export type LandmarkName = "dragonfruit" | "watermelon" | "mangosteen" | "pineapple";

export const FORM_KEY: string = "";
export const ANALYTICS_TOKEN: string = "";

export const siteName = "uzagidev";

export const landmarks: LandmarkName[] = ["dragonfruit", "watermelon", "mangosteen", "pineapple"];

export interface Tool {
  name: string;
  icon: TechIcon;
}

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
  names: {
    station: ["Trạm Vũ trụ Quốc tế ISS", "Từ năm 1998"],
    hubble: ["Kính viễn vọng Hubble", "Phóng năm 1990"],
    sputnik: ["Sputnik 1", "Vệ tinh đầu tiên, 1957"],
    webb: ["Kính James Webb", "Phóng năm 2021"],
    juno: ["Juno", "Tới Sao Mộc, phóng năm 2011"],
    voyager: ["Voyager 1", "Phóng năm 1977"],
  },
  nav: { about: "Giới thiệu", projects: "Dự án", tools: "Đồ nghề", contact: "Liên hệ" },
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
  techLabel: "Công nghệ",
  visit: "Tham quan",
  newTab: "mở tab mới",
  webgl: {
    off: "Trình duyệt đang tắt WebGL nên không hiện được cảnh~3D",
    restart: "Lưu các tab đang làm~dở, rồi dán địa~chỉ này vào thanh địa~chỉ để khởi động lại trình~duyệt:",
    reopen: "Đóng hẳn trình duyệt rồi mở~lại.",
    enable: "Nếu vẫn chưa được, bật tăng~tốc phần~cứng (đồ~hoạ) tại:",
    another: "Nếu vẫn chưa được, cập nhật trình~duyệt hoặc mở trang bằng trình duyệt~khác.",
    lost: "Cảnh 3D vừa bị ngắt",
    lostHelp: "Phần đồ hoạ của trình duyệt vừa dừng. Tải lại trang để xem~tiếp.",
    reload: "Tải lại trang",
    skip: "Xem bản chỉ có chữ",
  },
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
    unavailable: "Chưa gửi được vì form chưa kết~nối. Bạn quay~lại sau~nhé.",
  },
};

type Words = typeof vi;
export type CraftName = keyof Words["names"];

const en: Words = {
  description: "The personal site of uzagidev.",
  home: "Back to top",
  sections: "Sections",
  names: {
    station: ["International Space Station", "Since 1998"],
    hubble: ["Hubble Space Telescope", "Launched 1990"],
    sputnik: ["Sputnik 1", "The first satellite, 1957"],
    webb: ["James Webb Space Telescope", "Launched 2021"],
    juno: ["Juno", "To Jupiter, launched 2011"],
    voyager: ["Voyager 1", "Launched 1977"],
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
  techLabel: "Technologies",
  visit: "Visit",
  newTab: "opens in a new tab",
  webgl: {
    off: "WebGL is turned off, so the 3D~scene can’t be~shown",
    restart: "Save your work in other tabs, then paste this into the address~bar to restart the~browser:",
    reopen: "Close your browser completely and open it~again.",
    enable: "If that doesn’t help, turn on hardware (graphics) acceleration~at:",
    another: "If that doesn’t help, update your browser or open this page in another~one.",
    lost: "The 3D scene has~stopped",
    lostHelp: "Your browser’s graphics stopped working. Reload the page to~continue.",
    reload: "Reload page",
    skip: "View the text-only version",
  },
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
    unavailable: "Not sent: this form isn’t connected~yet. Please come back later.",
  },
};

const inLanguage = (lang: Lang, words: Words) => ({ ...tie(words), projects: projectsIn(lang) });
export type Content = ReturnType<typeof inLanguage>;

export const content: Record<Lang, Content> = { vi: inLanguage("vi", vi), en: inLanguage("en", en) };
