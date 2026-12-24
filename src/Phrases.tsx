import { Fragment } from "react";

/**
 * Chia câu theo dấu câu để màn hình hẹp xuống dòng giữa các ý thay vì giữa chừng.
 * Màn hình rộng thì chữ chạy bình thường (xem .phrase trong index.css).
 */
export default function Phrases({ children }: { children: string }) {
  const parts = children.replace(/([,.:;!?…]) /g, "$1\n").split("\n");
  return parts.map((part, i) => (
    <Fragment key={i}>
      {/* Khoảng trắng nằm ngoài khối, nếu không sẽ bị nuốt khi hai ý đứng cùng dòng */}
      {i > 0 && " "}
      <span className="phrase">{part}</span>
    </Fragment>
  ));
}
