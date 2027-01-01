# Codexdentist Odontogram

Odontogram FDI 5 mặt mã nguồn mở, dùng được như một React component hoặc một
ứng dụng độc lập để nhúng bằng `iframe`.

## Tính năng

- 32 răng vĩnh viễn và 20 răng sữa, 26 dáng răng vẽ riêng theo kích thước trung
  bình của từng răng (`src/tooth-shapes.ts`, tính bằng milimét): răng hàm trên ba
  chân, răng 14/24 hai chân, răng sữa chân dạng, mặt nhai có múi, rãnh và gờ chéo.
  Đây là hình giản lược để ghi chép, không phải hình giải phẫu chính xác.
- Răng lành chỉ hiện mặt ngoài; buồng tủy và ống tủy hiện khi có bệnh tủy hoặc
  điều trị tủy.
- Không dùng ảnh. Toàn bộ là SVG vẽ bằng mã, đổi màu bằng biến CSS.
- Năm mặt răng M, D, B, L, O/I trên hình mặt nhai thật; dấu hiện cả ở mặt nhai
  lẫn mặt ngoài. Bấm lại cùng ký hiệu để bỏ.
- 6 ký hiệu mặt răng: sâu răng (ICDAS 1–6, sâu tái phát), mối hàn, trám bít hố
  rãnh, mặt dán, mòn răng, lành mạnh; kèm vật liệu.
- 32 ký hiệu cho cả răng, chia năm nhóm: bệnh lý, lợi và xương, vị trí răng, điều
  trị, phục hình. Mỗi ký hiệu có mức độ, hướng, vật liệu hoặc độ riêng.
- Phục hình vẽ theo vật liệu thật (sứ, zirconia, sứ kim loại, vàng, kim loại, nhựa):
  inlay O/MO/DO/MOD, onlay phủ múi ngoài hoặc múi trong, overlay, table-top, vonlay,
  endocrown, mão trên cùi răng, cầu trụ mão và cầu cánh dán, implant, hàm tháo lắp
  nhựa, khung kim loại và toàn hàm.
- Điều trị có ba tình trạng: đã có (xanh), cần làm (vàng, nét đứt), cần thay
  (viền đỏ). Mỗi ký hiệu một hình nên in đen trắng vẫn đọc được.
- Chọn nhiều răng rồi đặt một ký hiệu, hoặc cầm một ký hiệu rồi bấm từng răng.
- Biểu đồ nha chu sáu vị trí, so sánh phiên bản; độ lung lay và chẽ chân răng
  hiện ngay trên răng.
- Đánh giá tổng quát toàn miệng và từng hàm, ba mốc điều trị, bộ răng hỗn hợp,
  số răng FDI, Universal, Palmer, tiếng Việt và tiếng Anh.
- Hoàn tác, làm lại, bàn phím, màn hình từ 320 px, in ấn, xuất JSON.

## Chạy thử

Yêu cầu: Node.js 20 trở lên và npm 10 trở lên.

```bash
git clone https://github.com/vudatdentist-ui/Odontogram.git
cd Odontogram
npm install
npm run dev
```

Mở `http://localhost:5173`.

## Tích hợp React hoặc Next.js

### 1. Cài package từ GitHub

```bash
npm install github:vudatdentist-ui/Odontogram
```

### 2. Dùng component

```tsx
"use client";

import { useCallback } from "react";
import {
  Odontogram,
  type OdontogramData,
} from "codexdentist-odontogram";
import "codexdentist-odontogram/style.css";

export function PatientOdontogram({
  initialData,
}: {
  initialData?: OdontogramData;
}) {
  const save = useCallback(async (data: OdontogramData) => {
    await fetch("/api/patients/PATIENT_ID/odontogram", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  }, []);

  return (
    <Odontogram
      defaultValue={initialData}
      onChange={save}
      embedded
      allowExport={false}
    />
  );
}
```

Trong Next.js App Router, import `style.css` tại `app/layout.tsx` nếu cấu hình
hiện tại không cho phép import CSS package trong component.

`defaultValue` chỉ được đọc khi component mount. Khi chuyển bệnh nhân, dùng
`key={patientId}` để tạo instance mới.

```tsx
<PatientOdontogram key={patient.id} initialData={patient.odontogram} />
```

Không gọi API trực tiếp ở mỗi lần click trong production. Nên debounce
`onChange` khoảng 500-1000 ms hoặc lưu nháp phía client rồi đồng bộ theo phiên.

### Props tích hợp

| Prop | Ý nghĩa |
| --- | --- |
| `defaultValue` | Snapshot được đọc khi component mount |
| `onChange` | Trả về toàn bộ `OdontogramData` khi chart thay đổi |
| `selectedTeeth` | Danh sách răng FDI được điều khiển bởi ứng dụng cha |
| `defaultSelectedTeeth` | Danh sách răng được chọn ban đầu |
| `onSelectionChange` | Trả về danh sách răng FDI đang chọn |
| `readOnly` | Cho xem và chọn răng nhưng khóa thay đổi lâm sàng |
| `english` | Hiển thị tiếng Anh, mặc định tiếng Việt |
| `allowExport` | Cho phép sao chép và tải JSON, mặc định bật ở bản độc lập và tắt khi `embedded` |
| `embedded` | Ẩn header/footer thương hiệu khi nhúng vào ứng dụng khác |
| `initialDentition` | `adult`, `primary` hoặc `mixed`. Bỏ trống thì mở răng vĩnh viễn, hoặc cả hai bộ khi răng sữa đã có ghi nhận |
| `brandHref`, `logoUrl` | Tùy chỉnh liên kết và logo |
| `chartFooter` | Nội dung của ứng dụng tích hợp đặt ngay dưới hai cung răng |

`selectedTeeth` dùng mã FDI không có tiền tố `R`, ví dụ `["16", "21"]`.
Mảng rỗng là trạng thái hợp lệ. Người dùng có thể bỏ chọn toàn bộ răng; các
công cụ phụ thuộc vào răng sẽ bị khóa cho tới khi có lựa chọn mới.

Mở một sơ đồ không bao giờ gọi `onChange`: dữ liệu cũ được đọc nguyên vẹn và chỉ
thay đổi khi người dùng thao tác.

### Đổi màu

Đặt các biến `--odontogram-*` ở bất kỳ phần tử nào bao quanh sơ đồ, ví dụ
`--odontogram-ink`, `--odontogram-gum`, `--odontogram-mouth`, `--odontogram-bad`,
`--odontogram-done`, `--odontogram-plan`. Danh sách đầy đủ và giá trị mặc định nằm
ở đầu `src/odontogram.module.css`.

`ToothArt` và `FaceMap` vẽ riêng một răng, `describeTooth` đọc các ghi nhận của một
răng thành chữ, dùng cho bản in hoặc dòng thời gian.

## Tích hợp bằng iframe

Build ứng dụng độc lập:

```bash
npm install
npm run build:demo
```

Deploy toàn bộ thư mục `demo-dist/` lên một domain hoặc đường dẫn riêng. Trang
chứa iframe phải truyền origin của chính nó:

```html
<iframe
  id="odontogram"
  src="https://odontogram.example.com/?parentOrigin=https%3A%2F%2Fclinic.example.com"
  sandbox="allow-scripts allow-same-origin allow-downloads"
  style="width:100%;height:900px;border:0"
></iframe>

<script>
  const ODONTOGRAM_ORIGIN = "https://odontogram.example.com";
  const frame = document.getElementById("odontogram");

  window.addEventListener("message", (event) => {
    if (
      event.source !== frame.contentWindow ||
      event.origin !== ODONTOGRAM_ORIGIN ||
      event.data?.type !== "codexdentist:odontogram-change"
    ) {
      return;
    }

    saveOdontogramToYourApi({
      activeStage: event.data.stage,
      activeSnapshot: event.data.data,
      stages: event.data.stages,
    });
  });

  frame.addEventListener("load", () => {
    frame.contentWindow.postMessage(
      {
        type: "codexdentist:odontogram-set",
        stages: odontogramStagesLoadedFromYourApi,
      },
      ODONTOGRAM_ORIGIN,
    );
  });
</script>
```

Server của iframe phải cho phép domain cha trong CSP `frame-ancestors`. Không
dùng `X-Frame-Options: DENY`.

## Cấu trúc dữ liệu

JSON tải về chứa `entries` và `generalAssessment` của mốc đang mở, bao gồm
cả hai bộ răng. Các mảng phẳng cũ chỉ phản ánh bộ răng đang xem. Dùng
`onStagesChange` để lưu đủ ba mốc. Mỗi mặt có một ghi nhận chính,
`attributes.conditionId` xác định công cụ. Các trường tùy chọn gồm
`icdas` (chuỗi từ "1" đến "6"), `followUp` ("monitor") và `material`
("composite", "gic", "amalgam", "ceramic", "gold", "metal", "temporary").
Việc cần làm có `status: "planned"`; việc cần thay có `attributes.replace: "true"`.
Danh mục ký hiệu và mọi giá trị hợp lệ nằm trong `src/catalog.ts`.


```ts
type OdontogramData = {
  version: 2;
  entries: Array<{
    id: string;
    conceptId: string;
    kind: "condition" | "restoration" | "procedure" | "prosthesis";
    status: "observed" | "existing" | "planned" | "monitoring";
    target: {
      scope: "tooth" | "surface" | "region" | "span";
      teeth: string[];
      surface?: "M" | "D" | "B" | "L" | "O" | "I";
      region?: "crown" | "root";
      dentition?: "adult" | "primary";
    };
    attributes?: Record<string, string | number | boolean>;
  }>;
  generalAssessment: {
    both: Record<string, string>;
    upper: Record<string, string>;
    lower: Record<string, string>;
    notes: {
      both: string;
      upper: string;
      lower: string;
    };
  };
};

type OdontogramStagesData = {
  INITIAL: OdontogramData | null;
  CURRENT: OdontogramData | null;
  EXPECTED: OdontogramData | null;
};
```

Mỗi entry tách riêng khái niệm, trạng thái và mục tiêu. Ví dụ sâu mặt gần răng
16 dùng `conceptId: "caries"` với target `surface/M`; gãy chân răng 16 dùng
`conceptId: "marker.fracture"` với target `region/root`.

Snapshot `version: 1` vẫn được đọc và tự chuyển sang `version: 2`. Các entry
chưa được renderer hiện tại nhận biết vẫn được giữ nguyên khi đọc và ghi lại,
giúp ứng dụng tích hợp có thể mở rộng concept mà không làm mất dữ liệu.

Ứng dụng standalone tự chuyển dữ liệu local storage một snapshot trước đây
sang `INITIAL` và `CURRENT`; `EXPECTED` bắt đầu trống. Sự kiện iframe mới có
thêm `stage` và `stages`, đồng thời vẫn giữ `data` là snapshot đang sửa để các
tích hợp cũ tiếp tục hoạt động.

## Quy tắc lưu dữ liệu y tế

- Chỉ dùng dữ liệu giả khi chạy demo. Demo độc lập dùng `localStorage`.
  Demo trong iframe tắt xuất JSON và không đọc hoặc ghi `localStorage`.
- Ứng dụng tích hợp phải xác thực người dùng và kiểm tra quyền ở API.
- Gắn odontogram với `patientId`, `organizationId` và cơ sở/phòng khám phù hợp.
- Lưu lịch sử chỉnh sửa nếu dữ liệu được dùng như hồ sơ lâm sàng.
- Không tin `patientId` hoặc quyền gửi từ trình duyệt; kiểm tra lại phía server.
- Không gửi dữ liệu bệnh nhân qua `postMessage` với target origin là `"*"`.

## Scripts

```bash
npm run dev         # chạy demo
npm run typecheck   # kiểm tra TypeScript
npm run build       # build package trong dist/
npm run build:demo  # build ứng dụng iframe trong demo-dist/
npm test            # kiểm tra dữ liệu và hình vẽ, sau khi build
python tests/browser.py  # cần Playwright Python và Chromium
```

## Giấy phép

AGPL-3.0-or-later, gồm cả hình vẽ răng. Xem `THIRD_PARTY_NOTICES.md`.
