// Toàn bộ chữ trên trang nằm ở đây, mỗi ngôn ngữ một bản.
// Phần "giữ chỗ" / "placeholder" là để thay bằng nội dung thật.

export type Lang = "vi" | "en";
export type PropName = "page" | "bike" | "keyboard" | "laptop";

export interface Project {
  name: string;
  description: string;
  tech: string[];
  /** Để trống thì không hiện link. */
  url: string;
}

/**
 * Khoá của Web3Forms để form liên hệ gửi thông báo về email của bạn.
 * Lấy miễn phí tại https://web3forms.com (nhập email, khoá được gửi vào hộp thư).
 * Khoá này được thiết kế để công khai, không làm lộ địa chỉ email.
 */
export const FORM_KEY: string = "";

export const siteName = "uzagidev";

/** Vật thể 3D cắm trên hành tinh Dự án, theo thứ tự dự án. */
export const landmarks: PropName[] = ["page", "bike", "keyboard", "laptop"];

const vi = {
  description: "Trang cá nhân của uzagidev.",
  home: "Về đầu trang",
  sections: "Các mục",
  nav: { about: "Giới thiệu", projects: "Dự án", tools: "Đồ nghề", contact: "Liên hệ" },
  switchTo: { short: "EN", label: "Switch to English" },
  intro: "Một câu giới thiệu ngắn về bạn.",
  about: {
    title: "Chào, mình là uzagi",
    paragraphs: [
      "Đoạn giới thiệu thứ nhất: bạn là ai và đang làm gì.",
      "Đoạn giới thiệu thứ hai: điều bạn quan tâm hoặc muốn làm tiếp.",
    ],
  },
  projects: ["một", "hai", "ba", "bốn"].map((n): Project => ({
    name: `Dự án ${n}`,
    description: "Mô tả ngắn về dự án: nó giải quyết việc gì, dành cho ai và bạn đã làm phần nào.",
    tech: ["Công nghệ A", "Công nghệ B", "Công nghệ C"],
    url: "",
  })),
  techLabel: "Công nghệ",
  projectLink: "Xem dự án",
  tools: {
    title: "Đồ nghề mang theo",
    groups: ["một", "hai", "ba"].map((n) => ({
      name: `Nhóm ${n}`,
      items: ["Công cụ A", "Công cụ B", "Công cụ C"],
    })),
  },
  contact: {
    title: "Hạ cánh rồi, giữ liên lạc nhé",
    text: "Để lại email, mình sẽ nhận được thông báo và viết cho bạn.",
    label: "Email của bạn",
    placeholder: "ban@example.com",
    send: "Gửi",
    sending: "Đang gửi…",
    sent: "Đã gửi. Mình sẽ viết cho bạn sớm.",
    invalid: "Email chưa đúng dạng. Ví dụ: ban@example.com",
    failed: "Chưa gửi được. Kiểm tra kết nối mạng rồi bấm Gửi lại.",
    unavailable: "Form chưa được kết nối nên email chưa gửi đi. Bạn quay lại sau nhé.",
  },
};

export type Content = typeof vi;

const en: Content = {
  description: "The personal site of uzagidev.",
  home: "Back to top",
  sections: "Sections",
  nav: { about: "About", projects: "Projects", tools: "Tools", contact: "Contact" },
  switchTo: { short: "VI", label: "Chuyển sang tiếng Việt" },
  intro: "One short sentence introducing you.",
  about: {
    title: "Hi, I’m uzagi",
    paragraphs: [
      "First placeholder paragraph: who you are and what you do.",
      "Second placeholder paragraph: what you care about or want to do next.",
    ],
  },
  projects: ["one", "two", "three", "four"].map((n) => ({
    name: `Project ${n}`,
    description: "A short placeholder description: what it solves, who it is for and which part you built.",
    tech: ["Technology A", "Technology B", "Technology C"],
    url: "",
  })),
  techLabel: "Technologies",
  projectLink: "View project",
  tools: {
    title: "Tools on board",
    groups: ["one", "two", "three"].map((n) => ({
      name: `Group ${n}`,
      items: ["Tool A", "Tool B", "Tool C"],
    })),
  },
  contact: {
    title: "We’ve landed. Stay in touch",
    text: "Leave your email. I’ll get a notification and write to you.",
    label: "Your email",
    placeholder: "you@example.com",
    send: "Send",
    sending: "Sending…",
    sent: "Sent. I’ll write to you soon.",
    invalid: "That email doesn’t look right. Example: you@example.com",
    failed: "It didn’t send. Check your connection, then press Send again.",
    unavailable: "This form isn’t connected yet, so your email wasn’t sent. Please come back later.",
  },
};

export const content: Record<Lang, Content> = { vi, en };
