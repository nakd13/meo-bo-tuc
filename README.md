# Mèo Bổ Túc 3

Mod trợ lý cho game web **Vạn Kiếp Tu Tiên**.

**Bản gốc: Trợ Lý Mèo của Mèo Lão Tổ. Upgrade by Xa Vu.** Tiền ủng hộ trong tab Ủng hộ vào thẳng Mèo Lão Tổ.

## Khác bản gốc chỗ nào

- Tab **Hỏi Bot Mèo** biết thêm: câu kiểu "món X nhất", câu hỏi nối ("nó mua ở đâu"), và những câu bản gốc không trả lời được.
- Thêm tab **Bản thân › Học nghề** và **Thêm › Cẩm nang**.
- Không đếm lượt, không gửi gì đi, không nhận công tắc từ xa. Chỉ tải bản mới từ kho này, có chữ ký của chủ kho.
- Mọi thứ khác giữ nguyên. Không chạy cùng lúc với Trợ Lý Mèo: đang bật Trợ Lý Mèo thì con này nhường.

## Thư mục

| Chỗ | Là gì |
|---|---|
| `nen/` | Trợ Lý Mèo nguyên văn. Đừng sửa tay. |
| `nao/` | Bộ hỏi đáp, cẩm nang, học nghề. Thêm bài viết ở các tệp `2x_kt_*.js`. |
| `noi/` | Hai tab mới và chỗ nối bộ hỏi đáp vào tab Hỏi Bot. |
| `dung.mjs` | Ghép ba phần trên thành mod. Mọi chỗ sửa vào `nen/` nằm ở đây. |
| `ban3/` | Bản phát hành đã ký. Mèo trong game đọc ở đây. `ban3/mods/` là các mod khác của Xa Vu. |

## Ra bản mới

Sửa xong thì gõ một lệnh:

```
node ra_ban.mjs "Điều mới thứ nhất" "Điều mới thứ hai"
```

Lệnh tự tăng số bản, ghép, ký, commit và đẩy lên git. Mèo trong game tự tải về, mở lại game là dùng. Thêm `--thu` để làm hết trừ bước đẩy.

Cần thư mục khóa `.meo-bo-tuc` trong thư mục người dùng. Khóa không bao giờ được nằm trong kho này.

## Ra bản mới cho các mod khác

Mèo tự cập nhật cả Vạn Giới Cảnh Tổng Hợp, Vạn Ma Châu, Nhịp Tu Luyện và Chân Dung NPC (danh sách ở `cac_mod.json`). Sửa mã trong thư mục của mod đó rồi gõ:

```
node ra_mod.mjs kiep455_chi_so "Điều mới"
```

Đổi mã mod cho đúng, hoặc `tat-ca`. Lệnh tự tăng số bản, ghi "by Xa Vu", ký, chép zip ra `cai-vao-game`, commit và đẩy.

Trong game, mèo chỉ cập nhật mod đã cài, không tự cài thêm và không bật tắt mod nào. Bản mới lỗi lúc khởi động thì mèo trả lại bản cũ và không tải lại bản đó.

## Khi Mèo Lão Tổ ra bản mới

Mèo tự đọc số bản mới nhất của Trợ Lý Mèo gốc (`noi/bao_goc.js`, chỉ đọc một tệp chữ công khai) và hiện nhãn "Gốc có x.y.z" ở đầu bảng. Mèo không tự cài bản gốc.

Chép `main.js`, `mod.yaml`, `ky.json` của bản đó đè vào `nen/`, sửa `game_version` trong `mod.yaml` ngoài cùng cho khớp, rồi chạy `node dung.mjs`. Chỗ nào không còn khớp thì lệnh dừng và nói rõ tên chỗ đó trong `dung.mjs`.
