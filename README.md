# Codexdentist Odontogram

Odontogram FDI 5 mặt mã nguồn mở, dùng được như một React component hoặc một
ứng dụng độc lập để nhúng bằng `iframe`.

## Tính năng

- Hiển thị 32 răng vĩnh viễn, 20 răng sữa hoặc cả hai trên cùng sơ đồ.
  Chuyển giữa FDI, [Universal](https://www.ada.org/publications/cdt/glossary-of-dental-terms) và
  [Palmer](https://www.imi.org.uk/wp-content/uploads/2022/03/NG_Dental_Photo_2_0_S.pdf#page=10).
  Mã lưu trữ, lựa chọn và sự kiện luôn dùng FDI.
- Bảng ký hiệu nằm dưới sơ đồ. Chọn **Răng** để thao tác trên thân và
  chân răng, xem ảnh phóng to hoặc xóa từng ghi nhận.
- Bấm trực tiếp một mặt M, D, B, L hoặc O/I để xem và sửa. Chọn **Ghi**
  để lưu thay đổi cho mặt đó hoặc nhấn Esc để hủy.
- Để đánh dấu liên tiếp, mở **Mặt răng**, chọn ký hiệu rồi bấm từng mặt
  hoặc dùng Enter và Space. Lặp lại với cùng chi tiết hoặc dùng **Xóa mặt** để xóa.
- Mỗi công cụ có hình riêng. Dấu kiểm là lành mạnh, chấm tròn là sâu răng,
  hình vuông là mối hàn, hình thoi là inlay/onlay. Mòn răng, trám bít hố
  rãnh và mặt dán có ký hiệu riêng. Mặt trống là chưa ghi nhận.
- Người khám có thể nhập [ICDAS](https://www.iccms-web.com/content/icdas) 1–6
  cho mặt sâu hoặc để trống. Sơ đồ không tự chấm điểm hay chẩn đoán.
  Có thể chọn một trong bảy vật liệu cho mối hàn, inlay/onlay và mặt dán.
  Vòng nét đứt đánh dấu mặt cần theo dõi.
- Ký hiệu sâu răng lâm sàng dùng tổn thương màu đen bám sát đường viền giải
  phẫu, tách biệt với mã màu dùng để đánh dấu mặt răng.
- Ký hiệu lâm sàng: viêm tủy, viêm quanh răng, tiêu xương, tổn thương quanh
  chóp, implant, điều trị tủy, mão, mất răng, chỉ định nhổ và nứt/gãy.
- Luôn cho phép chọn nhiều răng; bấm lại để bỏ từng răng khỏi nhóm và tạo cầu
  trên các răng liền nhau. Khối chọn nhiều có lệnh bỏ chọn hoặc xóa toàn bộ
  trạng thái của đúng nhóm răng đang chọn.
- Mất răng vẫn giữ khối xương/nướu; tiêu xương làm hạ mào xương.
- Đánh giá tổng quát cho toàn miệng, hàm trên và hàm dưới, gồm tình trạng lợi,
  cao răng, mảng bám, vệ sinh răng miệng, khớp cắn và nhận xét bổ sung.
- Ba mốc điều trị độc lập theo luồng: hiện trạng ban đầu, tình trạng hiện tại
  và kết quả kỳ vọng; có thể reset riêng một mốc hoặc cả ba mốc sau khi xác
  nhận.
- Hoàn tác, làm lại, xuất JSON và giao diện responsive.

## Nha chu

Chọn một răng tự nhiên rồi mở **Nha chu**. Dùng danh sách hoặc hai mũi tên
để chuyển răng. Mỗi răng có sáu điểm ngoài và trong, theo thứ tự gần, giữa,
xa (MB, B, DB, ML, L, DL). Chọn dấu chấm để bỏ số đo. Bấm ô chảy máu,
mảng bám hoặc mủ để chuyển lần lượt giữa chưa ghi, có và không.
Bộ đếm hiển thị số điểm có dấu hiệu trên số điểm đã ghi riêng cho từng chỉ số.

Mở **Toàn hàm** để xem hai hàm. Mỗi răng có một cột với mặt ngoài và
mặt trong ở hai phía của số răng. Trên màn hình nhỏ, cuộn ngang để xem
các răng cùng vị trí ở hai hàm. Bấm ô răng để đến đúng bảng số đo.
Số bên dưới mỗi ô là PD. Đường đứt đoạn là CEJ.
Vòng tròn, hình vuông và tam giác lần lượt thể hiện chảy máu, mảng bám và
mủ. Ký hiệu đặc là có, rỗng là không, chấm nhỏ là chưa đánh giá. Tỷ lệ
phần trăm chỉ tính trên các vị trí đã ghi cho dấu hiệu đó trong bộ răng
đang xem. Báo cáo hiển thị cả hai mặt với mã FDI. Đường GM và CAL dừng
ở điểm thiếu dữ liệu.

Bảng dùng [quy ước dấu của Đại học Bern](https://www.periodontalchart-online.com/manual/).
PD là độ sâu thăm dò, GM là vị trí bờ nướu so với đường nối men xê măng,
dương khi tụt nướu và âm khi ở phía thân răng. Chỉ hiển thị CAL = PD + GM
khi đã nhập đủ hai giá trị. Biểu đồ cột thể hiện PD. Răng mất và implant
được loại khỏi bảng này. Chuyển một răng đã đo sang hai trạng thái đó cần
xác nhận và có thể hoàn tác.

Mỗi răng đã đo có một entry `perio:<FDI>`, `conceptId` là `periodontal`,
`kind` là `condition`, `status` là `observed` và `scope` là `tooth`.
Các giá trị trong `attributes` là chuỗi. Giới hạn nhập liệu của phần mềm
là 0–20 mm cho `MB.pd`, −15 đến 20 mm cho `MB.gm`, 0 hoặc 1 cho
`MB.bop`, `MB.plaque`, `MB.pus` và 0–3 cho `mobility`, `furcation`.
Thay MB bằng mã vị trí khác khi cần. Bỏ khóa khi chưa đo. CAL không lưu
riêng. Ứng dụng tích hợp có thể so sánh hai lần ghi cùng bệnh nhân và cùng
mốc bằng `<PeriodontalReport entries={current.entries} prior={previous.entries} en={false} />`.
Bảng so sánh chỉ hiển thị mũi tên cho giá trị thay đổi.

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

### 2. Chép bộ ảnh răng vào thư mục public

```bash
npx codexdentist-odontogram-assets ./public/odontogram-assets
```

Chạy lại lệnh này sau khi nâng phiên bản package.

### 3. Dùng component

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
      assetBaseUrl="/odontogram-assets"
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
| `allowExport` | Cho phép sao chép và tải JSON, mặc định bật. Tắt riêng khi cần kể cả ở chế độ chỉ đọc |
| `embedded` | Ẩn header/footer thương hiệu khi nhúng vào ứng dụng khác |
| `assetBaseUrl` | URL chứa bộ SVG đã sinh |
| `brandHref`, `logoUrl` | Tùy chỉnh liên kết và logo |
| `chartFooter` | Nội dung của ứng dụng tích hợp đặt ngay dưới hai cung răng |

`selectedTeeth` dùng mã FDI không có tiền tố `R`, ví dụ `["16", "21"]`.
Mảng rỗng là trạng thái hợp lệ. Người dùng có thể bỏ chọn toàn bộ răng; các
công cụ phụ thuộc vào răng sẽ bị khóa cho tới khi có lựa chọn mới.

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
python tests/browser.py  # cần Playwright Python và Chromium
```

## Giấy phép

Mã nguồn: AGPL-3.0-or-later. Bộ ảnh giải phẫu được sinh từ
`@artidev/odontogram-core` 0.2.1 theo giấy phép MIT. Xem
`THIRD_PARTY_NOTICES.md`.
