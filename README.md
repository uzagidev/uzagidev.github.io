# uzagidev.github.io

Trang cá nhân 3D: cuộn trang để lái tàu vũ trụ từ Trái Đất qua Mặt Trăng, Sao Hoả rồi đáp xuống Enceladus cạnh Sao Thổ. React, Vite và Three.js, mọi mô hình đều dựng bằng code.

```bash
yarn          # cài thư viện
yarn dev      # chạy thử
yarn build    # đóng gói vào dist/
```

## Sửa nội dung

Toàn bộ chữ (tiếng Việt và tiếng Anh) nằm trong `src/content.ts`.

Mỗi dự án có hai ô để trống sẵn:

- `image`: ảnh chiếu lên màn hologram, ví dụ `/images/projects/mot.webp` (đặt file trong `public/images/projects/`, tỉ lệ 16:10, khoảng 1024 x 640).
- `url`: link dự án. Có link thì hiện nút và bấm được vào màn hologram.

Trên điện thoại, chữ tự xuống dòng theo dấu câu. Chỗ nào không muốn bị tách thì viết `~` thay khoảng trắng, ví dụ `quan~tâm`.

Đồ nghề nằm ở `toolGroups`: mỗi nhóm là một thùng đồ trên Sao Hoả (đẹp nhất với 1 tới 5 món, tối đa 4 nhóm có màu riêng). Logo chọn trong `src/techIcons.ts`; muốn thêm thì chép `path` của logo từ https://simpleicons.org.

## Đổi màu tím

- Chữ và khung: các biến `--violet`, `--violet-pale`, `--violet-dim`, `--night` ở đầu `src/index.css`.
- Cảnh 3D: `src/scene/palette.ts`.
- Logo và màn mở đầu: `public/images/logo.svg` và phần `<style>` trong `index.html`.

## Bật form liên hệ

1. Vào https://web3forms.com, nhập email muốn nhận thông báo để lấy access key.
2. Dán key vào `FORM_KEY` trong `src/content.ts`. Key này được phép công khai.

## Đếm lượt xem

1. Đăng nhập https://dash.cloudflare.com, vào **Web Analytics**, bấm **Add a site** rồi nhập `uzagidev.github.io`.
2. Trong đoạn mã họ đưa, chép chuỗi nằm sau chữ `token` và dán vào `ANALYTICS_TOKEN` trong `src/content.ts`. Token này được phép công khai.

Số liệu xem trong trang Web Analytics của Cloudflare. Chưa dán token thì trang không tải gì từ Cloudflare.

## Cấu trúc

| File                                                         | Vai trò                                                                                      |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `src/scene/engine.ts`                                        | Camera, hành trình theo vị trí cuộn, vòng lặp vẽ                                             |
| `src/scene/stations.ts`                                      | Các điểm dừng và đường bay của camera                                                        |
| `src/scene/orchard.ts`, `yard.ts`, `floaters.ts`, `fleet.ts` | Cụm trái cây, bãi thùng đồ, đồ vật màn đầu, đội tàu thật                                     |
| `src/scene/sharpness.ts`, `gpuFence.ts`                      | Tự giảm độ nét khi máy chậm, chờ card đồ hoạ rảnh                                            |
| `src/scene/fruits.ts`                                        | Trái cây lơ lửng quanh Mặt Trăng (cách xếp từng cụm ở `orchard.ts`)                          |
| `src/scene/nametag.ts`                                       | Nhãn tên hiện khi bấm vào các tàu thật (chữ ở `names` trong `content.ts`)                    |
| `src/scene/spacecraft.ts`                                    | ISS, Hubble, Sputnik, James Webb, Juno, Voyager                                              |
| `src/scene/helm.ts`                                          | Lái tàu: cuộn lên thì quay đầu, vòng cua thì nghiêng cánh                                    |
| `src/scene/ship.ts`, `props.ts`                              | Mô hình tàu, đồ vật                                                                          |
| `src/scene/character/`                                       | Phi hành gia: `astronaut.ts` là dáng và cử động, các file còn lại dựng hình                  |
| `src/scene/sculpt.ts`, `clay.ts`                             | Bộ công cụ nặn hình và chất liệu dùng chung cho phi hành gia, trái cây                       |
| `src/scene/palette.ts`                                       | Màu tím dùng chung cho cảnh 3D                                                               |
| `src/scene/planet.ts`                                        | Hành tinh, bề mặt được vẽ sẵn vào texture                                                    |
| `src/scene/rover.ts`, `crates.ts`                            | Xe tự hành và các thùng đồ nghề trên Sao Hoả                                                 |
| `src/scene/hologram.ts`, `mailship.ts`, `meteors.ts`         | Màn chiếu dự án, phi thuyền đưa thư, mưa sao băng (bấm 5 lần liên tục)                       |
| `index.html`, `src/intro.ts`                                 | Màn mở đầu logo tự vẽ                                                                        |
| `public/textures/`                                           | Bản đồ Trái Đất và Mặt Trăng, ảnh gốc của NASA, lấy qua gói `globe.gl` / `three-globe` (MIT) |
| `src/techIcons.ts`                                           | Logo công nghệ, lấy từ Simple Icons (CC0)                                                    |
| `src/steadyViewport.ts`                                      | Giữ nguyên chiều cao trang lúc bàn phím điện thoại mở; gắn lớp `tall` khi màn hình dọc       |
| `src/useLanguage.ts`                                         | Tự chọn ngôn ngữ theo múi giờ                                                                |
| `src/logoPaths.ts`, `public/images/logo.svg`                 | Logo                                                                                         |

`yarn lint` kiểm lỗi, `yarn format` định dạng code. Trang bản build có chính sách CSP trong `vite.config.ts`: muốn gọi thêm dịch vụ hay ảnh từ tên miền khác thì khai báo ở đó.

Đẩy lên `main` thì GitHub Actions tự build và deploy.

## Đo độ mượt

Mở trang với `?fps` ở cuối địa chỉ để xem số khung hình mỗi giây, card đồ hoạ và các lần khựng gần nhất.
