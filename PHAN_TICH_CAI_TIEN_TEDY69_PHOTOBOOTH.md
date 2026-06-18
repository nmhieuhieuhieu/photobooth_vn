# PHÂN TÍCH VÀ KẾ HOẠCH CẢI TIẾN CODEBASE `tedy69/photobooth`

> **Mục tiêu sản phẩm cần đạt**
>
> Người quản trị tải một ảnh thiết kế/frame lên, đặt các ô ảnh trực tiếp trên thiết kế, gán mỗi ô với một lần chụp, sau đó ứng dụng tự chụp đủ số ảnh và ghép từng ảnh vào đúng ô để xuất ra ảnh hoàn chỉnh.

---

## 0. Phạm vi và độ tin cậy của tài liệu

- Repository được phân tích: `tedy69/photobooth`
- Branch được xem: `main`
- Ngày đánh giá: 16/06/2026
- Phương pháp: đọc tĩnh cấu trúc repository và các file cốt lõi trên GitHub.
- Chưa thực hiện:
  - Build repository trên máy local.
  - Chạy camera thật.
  - Chạy test tự động vì repository hiện chưa có test suite hoàn chỉnh.
  - Kiểm thử máy in hoặc đóng gói desktop.

Vì vậy, các nhận định về kiến trúc và logic code có độ tin cậy cao; các nhận định về lỗi runtime cần được xác nhận lại trong Công việc 01 và 02.

---

# 1. Kết luận nhanh

Repository này có thể dùng làm **điểm khởi đầu cho MVP webcam**, vì đã có:

- Next.js + React + TypeScript.
- Truy cập webcam bằng `getUserMedia`.
- Chụp một hoặc nhiều ảnh.
- Ghép photo strip.
- Fabric.js canvas.
- Sticker kéo thả, resize và rotate.
- Background/frame dựng sẵn.
- Xuất ảnh.
- Gallery cục bộ.
- MIT License.

Tuy nhiên, repository **chưa có chức năng cốt lõi mà dự án yêu cầu**:

```text
Upload thiết kế PNG
→ đặt photo slot lên thiết kế
→ resize/rotate slot
→ gán captureIndex
→ lưu template JSON
→ chụp đúng số lần
→ crop từng ảnh vào slot
→ phủ foreground PNG
→ xuất ảnh hoàn chỉnh
```

Codebase hiện tại phù hợp để **refactor và mở rộng**, không phù hợp để chỉ thêm vài nút vào giao diện rồi coi như hoàn thành.

---

# 2. Những phần hiện có nên giữ lại

## 2.1 Nền tảng web

Giữ lại:

- Next.js App Router.
- React.
- TypeScript.
- Tailwind CSS.
- Radix UI.
- Fabric.js.
- Cấu trúc component UI hiện có.

Lý do:

- Phù hợp với webcam trình duyệt.
- Dễ phát triển bằng Codex.
- Fabric.js đã giải quyết phần chọn, kéo, resize và rotate đối tượng.
- Có thể đóng gói Electron ở giai đoạn sau.

## 2.2 Camera cơ bản

Có thể tái sử dụng ý tưởng từ:

- `hooks/use-camera.ts`
- `lib/camera-utils.ts`

Các chức năng hiện có:

- Mở webcam.
- Dừng MediaStream.
- Chụp frame từ video.
- Lật ảnh ngang.
- Hiệu ứng flash.
- Trả ảnh dưới dạng Data URL.

## 2.3 Fabric.js

Có thể giữ:

- Khởi tạo canvas.
- Load image.
- Tạo Fabric image/rectangle.
- Di chuyển, resize và rotate sticker.
- Xuất canvas thành ảnh.

Nhưng cần tách lại thành các module nhỏ hơn.

## 2.4 UI chọn template

Có thể tận dụng một phần giao diện của:

- `components/template-selector.tsx`
- `components/background-frame-selector.tsx`

Không nên giữ nguyên data model cũ.

## 2.5 Gallery UI

Có thể giữ giao diện hiển thị gallery, nhưng phải thay cơ chế lưu Base64 trong `localStorage`.

---

# 3. Các vấn đề cần cải tiến trong code hiện tại

## P0 — Phải xử lý trước khi phát triển tính năng mới

### 3.1 Build đang bỏ qua lỗi TypeScript và ESLint

Trong `next.config.mjs`:

```js
eslint: {
  ignoreDuringBuilds: true,
},
typescript: {
  ignoreBuildErrors: true,
},
```

### Rủi ro

- Build vẫn thành công dù code sai type.
- Lỗi có thể chỉ xuất hiện khi chạy.
- Codex có thể tạo code lỗi nhưng pipeline không chặn.
- Khó biết codebase thực sự sạch hay chỉ đang bỏ qua lỗi.

### Cải tiến

- Xóa hai cấu hình bỏ qua lỗi.
- Bắt buộc `npm run lint` và `npm run type-check` phải pass.
- Thêm CI trên GitHub Actions.

---

### 3.2 Không có test suite

`package.json` chưa có script:

- `test`
- `test:unit`
- `test:e2e`
- `test:coverage`

README cũng ghi unit test là khu vực còn cần đóng góp.

### Rủi ro

Phần layout/crop rất dễ sai nhưng không có cơ chế phát hiện regression.

### Cải tiến

Thêm:

- Vitest.
- React Testing Library.
- Playwright.
- Pixel/golden test cho renderer.

---

### 3.3 Dependency không được khóa chặt

Một số package dùng `"latest"` và repository không hiển thị lockfile ở thư mục gốc.

Ví dụ:

```json
"@radix-ui/react-dialog": "latest",
"@radix-ui/react-progress": "latest",
"@radix-ui/react-slot": "latest",
"@radix-ui/react-tabs": "latest",
"@radix-ui/react-toast": "latest",
"next-themes": "latest",
"uuid": "latest"
```

Ngoài ra:

```json
"next": "14.2.16",
"eslint-config-next": "15.3.3"
```

Hai package Next không cùng major version.

### Rủi ro

- Cài lại ở thời điểm khác có thể ra dependency khác.
- Build không tái lập được.
- Có thể xuất hiện lỗi tương thích khó tìm.

### Cải tiến

- Chọn npm hoặc pnpm.
- Tạo lockfile.
- Pin version cụ thể.
- Đồng bộ `next` và `eslint-config-next`.
- Thêm Dependabot hoặc Renovate sau.

---

### 3.4 Tài liệu tuyên bố “production-ready” nhưng code chưa đạt mức đó

`REFACTORING_SUMMARY.md` tuyên bố:

- Production-ready.
- Không có TypeScript error.
- Build sạch.
- Main component khoảng 430 dòng.

Trong khi:

- `photo-booth.tsx` hiện khoảng 609 dòng.
- Build đang bỏ qua TypeScript và ESLint.
- Không có test suite.
- Không có CI workflow.
- Gallery phụ thuộc `localStorage`.
- Camera lỗi thì tạo ảnh giả để tiếp tục.

### Cải tiến

- Đổi tài liệu thành trạng thái thực tế.
- Thêm checklist xác minh.
- Chỉ tuyên bố production-ready sau khi task hardening hoàn thành.

---

## P1 — Cản trở trực tiếp tính năng photo slot

### 3.5 Template đang được hard-code

`lib/templates.ts` chỉ khai báo:

- `4x1`
- `3x1`
- `2x3`
- `2x2`
- `1x1`

Data model hiện có:

```ts
interface Template {
  id: string;
  name: string;
  size: string;
  aspectRatio: number;
  orientation: 'portrait' | 'landscape';
  photoCount: number;
  layout: 'vertical' | 'grid' | 'single';
}
```

Nó chưa lưu:

- Canvas width/height thực.
- Background asset.
- Foreground PNG.
- Danh sách slot.
- Tọa độ slot.
- Rotation.
- Crop mode.
- `captureIndex`.
- Layer order.
- Version.

### Cải tiến

Thay bằng `TemplateDocument` có version:

```ts
interface TemplateDocument {
  schemaVersion: 1;
  id: string;
  name: string;
  canvas: {
    width: number;
    height: number;
    dpi?: number;
    backgroundColor: string;
  };
  backgroundAsset?: TemplateAsset;
  foregroundAsset?: TemplateAsset;
  slots: PhotoSlot[];
  createdAt: string;
  updatedAt: string;
}
```

---

### 3.6 Logic layout phụ thuộc `switch(template.id)`

Trong `lib/photo-strip-utils.ts`, kích thước và vị trí ảnh được tính bằng các nhánh:

```ts
switch (template.id) {
  case '4x1':
  case '3x1':
  case '2x3':
  case '2x2':
  case '3x3':
  case '1x1':
}
```

### Rủi ro

- Mỗi layout mới phải sửa source code.
- Người dùng không thể tự tạo layout.
- Template không portable.
- Editor không thể lưu bố cục tùy ý.
- Có nhánh `3x3` nhưng template hiện không khai báo `3x3`, cho thấy model và renderer có thể lệch nhau.

### Cải tiến

Renderer phải đọc trực tiếp `slots[]`, không dựa trên ID.

---

### 3.7 Không có `captureIndex`

Hiện tại:

```ts
photos.length === template.photoCount
```

Một ảnh tương ứng với một vị trí theo thứ tự.

Hệ thống chưa hỗ trợ:

```text
slot 1 → captureIndex 1
slot 2 → captureIndex 2
slot 3 → captureIndex 2
```

### Cải tiến

```ts
interface PhotoSlot {
  id: string;
  captureIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  fit: 'cover' | 'contain' | 'stretch';
  flipX?: boolean;
  flipY?: boolean;
  zIndex: number;
}
```

Số lần chụp:

```ts
captureCount = Math.max(...slots.map(slot => slot.captureIndex))
```

Không dùng số lượng slot.

---

### 3.8 Không có Template Editor thực sự

Repo hiện có:

- Chọn background dựng sẵn.
- Chọn frame dựng sẵn.
- Sticker editor.

Repo chưa có:

- Upload PNG/JPG.
- Tạo canvas theo kích thước ảnh.
- Nút Add Photo Slot.
- Resize/rotate slot.
- Gán captureIndex.
- Layer panel.
- Save/load template JSON.
- Preview với ảnh mẫu.
- Validate template.

### Cải tiến

Tạo route riêng:

```text
/templates
/templates/new
/templates/:id/edit
/capture/:templateId
```

Không trộn editor vào màn hình chụp.

---

### 3.9 Data model phụ thuộc component UI

`lib/templates.ts` import type `Template` từ:

```text
components/template-selector.tsx
```

### Vấn đề

Domain model đang phụ thuộc presentation component.

### Cải tiến

Chuyển toàn bộ type/schema sang:

```text
features/templates/domain/template.types.ts
features/templates/domain/template.schema.ts
```

UI chỉ import domain type, không được chiều ngược lại.

---

### 3.10 Có nhiều định nghĩa Template trùng nhau

`Template` được định nghĩa ở:

- `components/template-selector.tsx`
- `lib/photo-strip-utils.ts`

### Rủi ro

- Hai type có thể lệch nhau.
- Thêm field phải sửa nhiều chỗ.
- Không có single source of truth.

### Cải tiến

Chỉ giữ một schema Zod và derive TypeScript type từ schema.

---

## P1 — Renderer và chất lượng đầu ra

### 3.11 Preview canvas bị cố định kích thước nhỏ

Trong hook Fabric:

```ts
width: 384,
height: 384
```

Sau đó canvas bị giới hạn:

```ts
maxWidth = 384
maxHeight = 600
```

Export dùng:

```ts
multiplier: 2
```

### Rủi ro

- Ảnh xuất tối đa dựa trên canvas preview, không dựa trên kích thước template thật.
- Không bảo đảm khổ in 4×6 hoặc DPI.
- Preview và file in có thể khác crop.
- Chất lượng có thể không đủ cho máy in ảnh.

### Cải tiến

Tách:

1. **Editor viewport:** canvas nhỏ, scale để hiển thị.
2. **Render coordinate system:** kích thước template thật.
3. **Export renderer:** render đúng pixel đầu ra.

Ví dụ:

```text
Khổ 4×6 ở 300 DPI → 1200 × 1800 px
```

---

### 3.12 Chưa có thuật toán crop ảnh vào slot

Renderer cũ chỉ thêm toàn bộ ảnh theo vị trí và kích thước gốc.

Nó chưa có:

- Clip path.
- `cover`.
- `contain`.
- Focal point.
- Pan/zoom theo từng slot.
- Mask.
- Crop không phá tỉ lệ.

### Cải tiến

Mỗi slot cần:

```ts
crop: {
  scale: number;
  offsetX: number;
  offsetY: number;
  focalX?: number;
  focalY?: number;
}
```

Dùng `clipPath` hoặc renderer 2D riêng.

---

### 3.13 Layer frame có nguy cơ sai thứ tự

Logic `applyFrame` hiện:

1. Add frame.
2. Bring frame to front.
3. Bring photo to front.
4. Bring stickers to front.

Điều đó có thể dẫn đến:

```text
background
→ frame
→ photo
→ sticker
```

Trong khi thiết kế PNG foreground thường cần:

```text
background
→ photo slot
→ foreground/frame
→ sticker tùy cấu hình
```

Nếu photo được đưa lên sau frame, ảnh có thể che chi tiết frame.

### Cải tiến

Không điều khiển layer bằng các lời gọi rời rạc. Dùng enum:

```ts
enum LayerRole {
  BACKGROUND = 0,
  PHOTO_SLOT = 100,
  FOREGROUND = 200,
  DECORATION = 300,
}
```

Renderer sort theo `zIndex`.

---

### 3.14 Renderer nuốt lỗi

Nhiều `catch` trả về `null` hoặc bỏ qua lỗi:

```ts
catch {
  return null;
}
```

### Rủi ro

- Khó debug.
- Không biết ảnh nào lỗi.
- Không biết asset nào load fail.
- UI chỉ báo lỗi chung.

### Cải tiến

Tạo error type:

```ts
class RenderError extends Error {
  code:
    | 'TEMPLATE_INVALID'
    | 'ASSET_LOAD_FAILED'
    | 'CANVAS_CONTEXT_FAILED'
    | 'EXPORT_FAILED';
  details?: Record<string, unknown>;
}
```

Có structured logger trong development.

---

### 3.15 Xử lý ảnh bằng Data URL gây tốn bộ nhớ

Camera, gallery và renderer dùng Base64 Data URL.

### Rủi ro

- Base64 lớn hơn binary khoảng 33%.
- React state giữ chuỗi rất dài.
- Copy state nhiều lần.
- Mobile dễ hết bộ nhớ.
- Khó quản lý vòng đời tài nguyên.

### Cải tiến

- Camera tạo `Blob`.
- Dùng `URL.createObjectURL`.
- Lưu Blob vào IndexedDB/OPFS.
- Gọi `URL.revokeObjectURL` khi không dùng.

---

## P1 — Camera và capture session

### 3.16 Camera chỉ có cấu hình tối thiểu

Hiện camera luôn mở:

```ts
facingMode: 'user'
```

Chưa có:

- Liệt kê camera.
- Chọn `deviceId`.
- Chọn độ phân giải.
- Kiểm tra capability.
- Theo dõi `devicechange`.
- Khôi phục camera sau mất kết nối.
- Camera adapter.
- Mirror preview khác mirror output.

### Cải tiến

Tạo `CameraService` và `WebCameraAdapter`.

---

### 3.17 Khi camera lỗi, code tạo ảnh giả

Trong `use-camera.ts`, nếu mở camera thất bại, code tạo canvas gradient và gán làm `capturedImage`.

### Rủi ro

- Người dùng có thể tưởng đã chụp ảnh thật.
- Che giấu lỗi camera.
- Không phù hợp production.
- Có thể xuất nhầm ảnh test.

### Cải tiến

- Chỉ bật fake camera khi `NEXT_PUBLIC_ENABLE_FAKE_CAMERA=true`.
- Production phải dừng flow và hiển thị hướng xử lý.
- Fake adapter nằm trong module riêng phục vụ test/dev.

---

### 3.18 Capture flow chưa phải state machine

Hiện flow được điều khiển bởi nhiều state:

- `activeTab`
- `stripPhotos`
- `isTimerActive`
- `currentPhotoIndex`
- `capturedImage`

### Rủi ro

- Có thể xuất hiện trạng thái không hợp lệ.
- Retake và reset khó kiểm soát.
- Race condition khi timer/camera thay đổi.
- Khó phục hồi session.

### Cải tiến

Dùng reducer/state machine:

```text
IDLE
→ PREPARING
→ COUNTDOWN
→ CAPTURING
→ REVIEW_CAPTURE
→ NEXT_CAPTURE
→ RENDERING
→ RESULT
→ ERROR
```

---

### 3.19 Countdown đang hard-code 5 giây

Thông báo và flow dùng chu kỳ 5 giây.

### Cải tiến

Template/event config cần:

```ts
captureSettings: {
  initialCountdownSeconds: number;
  betweenCaptureSeconds: number;
  allowRetake: boolean;
  maxRetakes?: number;
}
```

---

## P1 — Lưu trữ

### 3.20 Gallery lưu ảnh Base64 trong `localStorage`

`use-photo-gallery.ts` lưu toàn bộ ảnh bằng:

```ts
localStorage.setItem('galleryPhotos', JSON.stringify(updatedGallery))
```

### Rủi ro

- `localStorage` có quota nhỏ.
- Một vài ảnh chất lượng cao có thể làm đầy.
- Ghi đồng bộ, có thể block UI.
- Không phù hợp lưu ảnh booth.
- Dễ mất toàn bộ gallery nếu JSON lỗi/quota exceeded.

### Cải tiến

Dùng IndexedDB:

```text
templates
templateAssets
captureSessions
capturedAssets
renderedOutputs
settings
```

Có migration và cleanup policy.

---

## P2 — Kiến trúc và khả năng bảo trì

### 3.21 `useFabricStickers` đang làm quá nhiều việc

Hook này xử lý:

- Khởi tạo canvas.
- Load ảnh.
- Sticker.
- SVG conversion.
- Background color.
- Gradient.
- Pattern.
- Frame.
- Layering.
- Resize photo.
- Export.
- Cleanup.

### Cải tiến

Tách thành:

```text
canvas/createCanvas.ts
canvas/layerManager.ts
canvas/assetLoader.ts
canvas/stickerController.ts
canvas/backgroundRenderer.ts
canvas/templateRenderer.ts
canvas/exportRenderer.ts
```

---

### 3.22 `photo-booth.tsx` vẫn là component điều phối lớn

Component quản lý:

- Tab.
- Camera lifecycle.
- Capture sequence.
- Composite.
- Gallery.
- Fabric.
- Download.
- Reset.
- Template.
- Timer.
- Toast.

### Cải tiến

Tách feature:

```text
features/capture
features/templates
features/editor
features/renderer
features/gallery
features/settings
```

---

### 3.23 Background và pattern bị hard-code theo ID

Trong hook, gradient/pattern được tạo bằng các nhánh:

```ts
if (background.id === 'sunset') ...
else if (background.id === 'ocean') ...
```

### Cải tiến

Renderer phải đọc `background.value` hoặc declarative config, không phụ thuộc ID.

---

### 3.24 Progress xử lý ảnh là giả lập

`photo-strip.tsx` dùng timer để tăng progress chứ không phản ánh tiến trình thật.

### Cải tiến

- Nếu thao tác không có progress thật, dùng spinner/indeterminate.
- Nếu renderer có các stage, phát progress theo stage.

---

### 3.25 Chưa có import/export template

Cần hỗ trợ:

- Export `.json`.
- Import `.json`.
- Export package ZIP gồm JSON + assets.
- Validate schema version.
- Duplicate template.
- Template thumbnail.

---

### 3.26 Chưa có Undo/Redo cho editor

Fabric hỗ trợ thao tác đối tượng, nhưng repository chưa có history cho template editor.

### Cải tiến

- Command stack hoặc snapshot history.
- Giới hạn 50–100 bước.
- Không lưu mỗi pixel movement; debounce object modified.

---

### 3.27 Chưa có autosave và versioning

### Cải tiến

- Save draft tự động.
- Dirty state.
- Template version.
- Recovery draft khi reload.
- Không ghi đè template đang dùng nếu chưa xác nhận.

---

### 3.28 Chưa có kiosk mode

Cần:

- Fullscreen.
- Ẩn UI quản trị.
- PIN thoát.
- Auto reset sau timeout.
- Khóa thay template nếu event không cho phép.
- Crash recovery.
- Wake lock khi hỗ trợ.

---

### 3.29 Chưa có in ảnh chuyên nghiệp

Browser download không thay thế print workflow.

Giai đoạn đầu:

- `window.print()`.
- CSS print size.
- Chọn số bản trước khi gọi dialog.

Giai đoạn sau:

- Electron.
- Print Bridge.
- Máy in mặc định.
- Print queue.
- Reprint.
- Job ID chống in trùng.

---

### 3.30 Chưa có backend/event/cloud

Không cần cho MVP cốt lõi, nhưng cần về sau nếu muốn:

- Quản lý event.
- Nhiều booth.
- Template cloud.
- Gallery online.
- QR.
- Email/SMS.
- Dashboard.

Không nên đưa backend vào trước khi editor + capture + renderer ổn định.

---

# 4. Kiến trúc mục tiêu đề xuất

## 4.1 Cấu trúc feature-first

```text
src/
├── app/
│   ├── page.tsx
│   ├── templates/
│   │   ├── page.tsx
│   │   ├── new/page.tsx
│   │   └── [templateId]/edit/page.tsx
│   ├── capture/
│   │   └── [templateId]/page.tsx
│   └── gallery/page.tsx
│
├── features/
│   ├── templates/
│   │   ├── domain/
│   │   │   ├── template.types.ts
│   │   │   ├── template.schema.ts
│   │   │   └── template.validation.ts
│   │   ├── editor/
│   │   │   ├── TemplateEditor.tsx
│   │   │   ├── EditorCanvas.tsx
│   │   │   ├── PhotoSlotObject.ts
│   │   │   ├── LayerPanel.tsx
│   │   │   ├── InspectorPanel.tsx
│   │   │   └── editor.store.ts
│   │   └── repository/
│   │       └── template.repository.ts
│   │
│   ├── camera/
│   │   ├── domain/camera.types.ts
│   │   ├── services/CameraAdapter.ts
│   │   ├── services/WebCameraAdapter.ts
│   │   └── services/FakeCameraAdapter.ts
│   │
│   ├── capture/
│   │   ├── domain/capture-session.types.ts
│   │   ├── capture.machine.ts
│   │   ├── CaptureScreen.tsx
│   │   └── CaptureReview.tsx
│   │
│   ├── renderer/
│   │   ├── renderTemplate.ts
│   │   ├── renderPhotoSlot.ts
│   │   ├── calculateCoverCrop.ts
│   │   ├── assetLoader.ts
│   │   └── renderer.errors.ts
│   │
│   ├── storage/
│   │   ├── database.ts
│   │   ├── migrations.ts
│   │   ├── asset.repository.ts
│   │   └── cleanup.ts
│   │
│   └── gallery/
│       ├── GalleryScreen.tsx
│       └── gallery.repository.ts
│
├── shared/
│   ├── components/
│   ├── errors/
│   ├── logger/
│   └── utils/
│
└── tests/
    ├── unit/
    ├── integration/
    ├── e2e/
    └── fixtures/
```

---

# 5. Template schema đề xuất

```ts
export interface TemplateAsset {
  id: string;
  kind: 'background' | 'foreground' | 'thumbnail';
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  storageKey: string;
  width: number;
  height: number;
  checksum?: string;
}

export interface SlotCrop {
  scale: number;
  offsetX: number;
  offsetY: number;
  focalX?: number;
  focalY?: number;
}

export interface PhotoSlot {
  id: string;
  name: string;
  captureIndex: number;

  // Tọa độ trong hệ tọa độ canvas thật
  x: number;
  y: number;
  width: number;
  height: number;

  rotation: number;
  fit: 'cover' | 'contain' | 'stretch';
  borderRadius: number;

  flipX: boolean;
  flipY: boolean;
  locked: boolean;
  hidden: boolean;
  zIndex: number;

  crop: SlotCrop;
}

export interface CaptureSettings {
  initialCountdownSeconds: number;
  betweenCaptureSeconds: number;
  allowRetake: boolean;
  maxRetakes?: number;
  mirrorPreview: boolean;
  mirrorOutput: boolean;
}

export interface TemplateDocument {
  schemaVersion: 1;
  id: string;
  name: string;
  description?: string;

  canvas: {
    width: number;
    height: number;
    dpi?: number;
    backgroundColor: string;
  };

  backgroundAsset?: TemplateAsset;
  foregroundAsset?: TemplateAsset;
  thumbnailAsset?: TemplateAsset;

  slots: PhotoSlot[];
  captureSettings: CaptureSettings;

  createdAt: string;
  updatedAt: string;
}
```

---

# 6. Quy tắc nghiệp vụ bắt buộc

## 6.1 Số lần chụp

```ts
function getCaptureCount(template: TemplateDocument): number {
  if (template.slots.length === 0) return 0;
  return Math.max(...template.slots.map(slot => slot.captureIndex));
}
```

## 6.2 Ánh xạ ảnh vào slot

```ts
const photo = capturedPhotos[slot.captureIndex - 1];
```

Nhiều slot được phép dùng chung một `captureIndex`.

## 6.3 Thứ tự layer

```text
0–99: background
100–199: photo slots
200–299: foreground/frame
300–399: sticker/text/decoration
```

## 6.4 Render

Input giống nhau phải tạo output giống nhau:

```text
template + assets + captures + crop settings = deterministic output
```

## 6.5 Lưu dữ liệu

Mọi ảnh chụp phải được lưu local trước khi chuyển sang bước tiếp theo.

---

# 7. Phạm vi MVP nên chốt

## Bắt buộc

- Upload PNG/JPG.
- Tạo template.
- Add photo slot.
- Move/resize/rotate.
- Gán captureIndex.
- Save/load template.
- Camera preview.
- Countdown.
- Chụp đúng số lần.
- Retake.
- Crop cover.
- Render ảnh.
- Foreground PNG.
- Download.
- Gallery bằng IndexedDB.
- Fullscreen/kiosk cơ bản.
- Test renderer.

## Chưa làm trong MVP

- DSLR.
- Máy in không dialog.
- Cloud.
- Account.
- Email/SMS.
- GIF.
- Video.
- AI background removal.
- Subscription.
- Multi-tenant.

---

# 8. Kế hoạch 20 công việc chi tiết

---

## Công việc 01 — Fork, baseline và xác nhận trạng thái code

### Mục tiêu

Tạo fork sạch và ghi lại trạng thái thực tế trước khi sửa.

### Yêu cầu

- Fork repository.
- Clone fork.
- Tạo branch `develop`.
- Cài dependency.
- Chạy:
  - `npm run lint`
  - `npm run type-check`
  - `npm run build`
  - `npm run dev`
- Ghi lại lỗi hiện có.
- Không sửa nghiệp vụ trong task này.

### Đầu ra

- `docs/BASELINE_AUDIT.md`
- Screenshot app.
- Log build/lint/type-check.
- Danh sách browser đã thử.

### Tiêu chí nghiệm thu

- Có thể mở app.
- Camera permission flow được ghi nhận.
- Biết chính xác build có pass hay không.
- Không được kết luận “production-ready” khi chưa có bằng chứng.

### Test

- Manual smoke test.
- Chrome hoặc Edge.

### Phụ thuộc

- Không có.

---

## Công việc 02 — Ổn định dependency và build gate

### Mục tiêu

Biến build thành nguồn kiểm tra đáng tin cậy.

### Yêu cầu

- Pin version package.
- Đồng bộ version `next` và `eslint-config-next`.
- Chọn npm hoặc pnpm.
- Commit lockfile.
- Xóa:
  - `ignoreDuringBuilds`
  - `ignoreBuildErrors`
- Sửa tất cả lỗi lint/type hiện có.
- Xóa hoặc sửa script không còn hợp lệ.
- Thêm `check` script.

### Script đề xuất

```json
{
  "scripts": {
    "check": "npm run lint && npm run type-check && npm run test && npm run build"
  }
}
```

### Tiêu chí nghiệm thu

- Fresh clone cài được bằng lockfile.
- `npm run check` pass.
- Build fail nếu có lỗi TypeScript.

### Không làm

- Không đổi UI.
- Không thêm template editor.

### Phụ thuộc

- Công việc 01.

---

## Công việc 03 — Thêm test infrastructure và CI

### Mục tiêu

Có hàng rào chống regression.

### Công nghệ

- Vitest.
- React Testing Library.
- jsdom.
- Playwright.
- GitHub Actions.

### Yêu cầu

- `test`
- `test:watch`
- `test:coverage`
- `test:e2e`
- CI chạy lint, type-check, unit test và build.
- Camera mock cho E2E.

### Test mẫu bắt buộc

- `getCaptureCount`.
- Camera permission error.
- Template validation.
- Gallery repository.
- App smoke E2E.

### Tiêu chí nghiệm thu

- PR có test fail thì CI đỏ.
- Test không phụ thuộc camera thật.

### Phụ thuộc

- Công việc 02.

---

## Công việc 04 — Tạo domain schema duy nhất cho template

### Mục tiêu

Loại bỏ các type `Template` trùng và tách domain khỏi component.

### Yêu cầu

Tạo:

```text
features/templates/domain/template.schema.ts
features/templates/domain/template.types.ts
features/templates/domain/template.validation.ts
```

- Dùng Zod.
- Có `schemaVersion`.
- Có `PhotoSlot`.
- Có `captureIndex`.
- Có canvas thật.
- Có background/foreground asset.
- Có capture settings.

### Migration

Tạo adapter chuyển template cũ `4x1`, `3x1`, `2x2` sang schema mới để app chưa bị hỏng ngay.

### Tiêu chí nghiệm thu

- Không còn import type từ component vào `lib`.
- Chỉ có một source of truth.
- Template cũ parse được qua adapter.

### Test

- Valid template.
- Empty slots.
- Duplicate slot ID.
- Invalid captureIndex.
- Slot ngoài canvas.
- Version không hỗ trợ.

### Phụ thuộc

- Công việc 03.

---

## Công việc 05 — Xây repository lưu template và asset bằng IndexedDB

### Mục tiêu

Lưu template và file ảnh bền vững, không dùng Base64 trong localStorage.

### Công nghệ

- IndexedDB.
- Có thể dùng Dexie.

### Stores

```text
templates
templateAssets
captureSessions
capturedAssets
renderedOutputs
settings
```

### Yêu cầu

- Lưu Blob.
- Lưu metadata.
- CRUD template.
- Duplicate template.
- Delete template và asset liên quan.
- Migration DB version.
- Transaction.

### Tiêu chí nghiệm thu

- Reload trang không mất template.
- Lưu được PNG dung lượng lớn hơn localStorage quota.
- Xóa template không để orphan asset.
- Có lỗi rõ khi quota/storage fail.

### Test

- Repository unit/integration.
- Migration.
- Transaction rollback.

### Phụ thuộc

- Công việc 04.

---

## Công việc 06 — Tạo trang quản lý template

### Mục tiêu

Có màn hình danh sách và vòng đời template.

### Route

```text
/templates
/templates/new
/templates/:id/edit
```

### Chức năng

- Danh sách template.
- Thumbnail.
- Tạo mới.
- Duplicate.
- Rename.
- Delete.
- Open editor.
- Chọn template để chụp.

### Tiêu chí nghiệm thu

- CRUD hoạt động.
- Empty state.
- Confirm delete.
- Loading/error state.
- Keyboard accessible.

### Test

- Component test.
- Playwright CRUD flow.

### Phụ thuộc

- Công việc 05.

---

## Công việc 07 — Upload thiết kế và khởi tạo canvas

### Mục tiêu

Người dùng chọn ảnh thiết kế làm nền hoặc foreground.

### Yêu cầu

- Accept PNG/JPEG/WebP.
- Validate MIME bằng file content nếu có thể, không chỉ extension.
- Giới hạn dung lượng.
- Đọc width/height.
- Cho chọn:
  - Dùng kích thước ảnh làm canvas.
  - Chọn khổ 4×6, 6×4, vuông, custom.
- Phân biệt:
  - Background.
  - Foreground PNG.
- Lưu Blob vào IndexedDB.

### UX

- Drag and drop.
- Upload progress.
- Preview.
- Replace asset.
- Warning nếu ảnh độ phân giải thấp.

### Tiêu chí nghiệm thu

- PNG alpha hiển thị đúng.
- Canvas dùng đúng tỉ lệ.
- Không lưu Data URL vào domain model.
- File lỗi bị từ chối.

### Test

- PNG.
- JPEG.
- Invalid file.
- Oversized file.
- Transparent PNG.

### Phụ thuộc

- Công việc 05, 06.

---

## Công việc 08 — Template Editor canvas cơ bản

### Mục tiêu

Tạo editor Fabric.js độc lập với màn hình chụp.

### Chức năng

- Pan/zoom.
- Fit canvas.
- Add Photo Slot.
- Select.
- Move.
- Resize.
- Rotate.
- Delete.
- Duplicate.
- Lock.
- Hide.
- Keyboard shortcuts.

### Yêu cầu kỹ thuật

- Viewport scale tách khỏi template coordinates.
- Slot lưu theo canvas thật, không lưu pixel viewport.
- Không mutate domain object trực tiếp.
- Debounce save.

### Tiêu chí nghiệm thu

- Zoom không thay đổi tọa độ domain.
- Reload vẫn đúng vị trí.
- Slot không biến dạng ngoài ý muốn.
- Keyboard delete chỉ xóa object đang chọn.

### Test

- Coordinate conversion.
- Move/scale/rotate.
- Persistence.

### Phụ thuộc

- Công việc 04, 07.

---

## Công việc 09 — Inspector, captureIndex và layer panel

### Mục tiêu

Cho phép cấu hình chính xác từng slot.

### Inspector fields

- Name.
- X/Y.
- Width/height.
- Rotation.
- `captureIndex`.
- Fit mode.
- Border radius.
- Flip X/Y.
- zIndex.
- Locked/hidden.

### Layer panel

- Reorder.
- Select.
- Toggle lock.
- Toggle visibility.
- Duplicate.
- Delete.

### Quy tắc

- `captureIndex >= 1`.
- Hiển thị capture count tự động.
- Màu/nhãn slot theo captureIndex.
- Cảnh báo captureIndex bị nhảy, ví dụ có 1 và 3 nhưng không có 2.

### Tiêu chí nghiệm thu

- Hai slot có thể dùng captureIndex giống nhau.
- Capture count cập nhật tức thời.
- Layer order lưu đúng.

### Test

- `getCaptureCount`.
- Reorder layer.
- Validation.

### Phụ thuộc

- Công việc 08.

---

## Công việc 10 — Undo/Redo, autosave và import/export JSON

### Mục tiêu

Editor an toàn khi thao tác nhiều.

### Yêu cầu

- Undo/redo.
- Autosave draft.
- Dirty state.
- Recover draft.
- Export JSON.
- Import JSON.
- Validate schema.
- Duplicate ID khi import phải được xử lý.
- Version migration hook.

### Tiêu chí nghiệm thu

- Undo/redo tối thiểu 50 bước.
- Reload phục hồi draft.
- JSON invalid không làm mất template đang mở.
- Export/import giữ nguyên tọa độ.

### Test

- History.
- Autosave debounce.
- Import invalid.
- Round-trip JSON.

### Phụ thuộc

- Công việc 09.

---

## Công việc 11 — Refactor CameraAdapter

### Mục tiêu

Tách camera khỏi React hook cũ.

### Interface

```ts
interface CameraAdapter {
  listDevices(): Promise<CameraDevice[]>;
  connect(config: CameraConnectionConfig): Promise<void>;
  disconnect(): Promise<void>;
  capture(): Promise<Blob>;
  getStream(): MediaStream | null;
  getStatus(): CameraStatus;
}
```

### Implementations

- `WebCameraAdapter`
- `FakeCameraAdapter`

### Yêu cầu

- Fake camera chỉ bật bằng env dev/test.
- Chọn `deviceId`.
- Chọn resolution.
- `devicechange`.
- Permission states.
- Mirror preview độc lập output.
- Cleanup track.

### Tiêu chí nghiệm thu

- Camera lỗi không tạo ảnh giả trong production.
- Đổi camera được.
- Pause/resume không leak stream.

### Test

- Mock MediaDevices.
- Permission denied.
- Device disconnected.
- Capture Blob.

### Phụ thuộc

- Công việc 03.

---

## Công việc 12 — Capture Session State Machine

### Mục tiêu

Xây luồng chụp đáng tin cậy theo template.

### States

```text
IDLE
PREPARING
COUNTDOWN
CAPTURING
REVIEW_CAPTURE
WAITING_NEXT
RENDERING
RESULT
CANCELLED
ERROR
```

### Yêu cầu

- Đọc capture count từ slots.
- Countdown cấu hình được.
- Chụp từng captureIndex.
- Retake ảnh hiện tại.
- Retake một ảnh sau khi chụp xong.
- Cancel.
- Persist session.
- Recovery khi reload.

### Tiêu chí nghiệm thu

- 3 slot có index 1,2,2 chỉ chụp 2 lần.
- Retake index 2 cập nhật cả hai slot liên quan.
- Không double capture khi click nhiều lần.

### Test

- State transition.
- Race condition.
- Recovery.
- Cancel.

### Phụ thuộc

- Công việc 09, 11.

---

## Công việc 13 — Renderer theo slot và crop `cover`

### Mục tiêu

Thay `switch(template.id)` bằng renderer dữ liệu.

### Pipeline

```text
Load template
→ load background
→ for each slot:
   select captured photo by captureIndex
   calculate crop
   apply clip
   draw
→ draw foreground
→ draw decoration
→ export
```

### Yêu cầu

- cover.
- contain.
- stretch.
- rotation.
- border radius.
- flip.
- zIndex.
- transparent foreground.
- deterministic output.

### Tiêu chí nghiệm thu

- Renderer không biết ID template.
- Nhiều slot dùng cùng ảnh.
- Output đúng width/height.
- Alpha đúng.
- Không lệch preview/export.

### Test

- Golden images.
- Landscape vào portrait slot.
- Portrait vào landscape slot.
- Rotation.
- Duplicate captureIndex.
- PNG alpha.

### Phụ thuộc

- Công việc 04, 12.

---

## Công việc 14 — Crop editor cho từng slot

### Mục tiêu

Cho người dùng chỉnh cách ảnh nằm trong slot.

### Chức năng

- Click slot trong preview.
- Pan ảnh.
- Zoom.
- Reset crop.
- Focus center.
- Lưu crop setting theo kết quả hoặc theo slot.

### Quyết định cần chốt

MVP nên lưu crop theo **capture result/session**, không thay template mặc định, trừ khi đang ở Template Editor.

### Tiêu chí nghiệm thu

- Crop không tràn khỏi mask.
- Crop preview giống output.
- Reset hoạt động.
- Slot dùng cùng captureIndex vẫn có crop riêng nếu cần.

### Test

- Crop math.
- Boundary.
- Round-trip persistence.

### Phụ thuộc

- Công việc 13.

---

## Công việc 15 — Refactor gallery sang IndexedDB

### Mục tiêu

Loại bỏ Base64 gallery trong localStorage.

### Yêu cầu

- Lưu rendered Blob.
- Thumbnail riêng.
- Metadata:
  - templateId
  - sessionId
  - createdAt
  - dimensions
  - fileSize
- Delete.
- Download.
- Reopen result.
- Storage usage indicator.
- Cleanup policy.

### Tiêu chí nghiệm thu

- Lưu được nhiều ảnh lớn.
- Không block UI khi ghi.
- Xóa giải phóng Blob.
- Gallery không mất khi reload.

### Test

- CRUD.
- Quota failure.
- Thumbnail.

### Phụ thuộc

- Công việc 05, 13.

---

## Công việc 16 — Result screen, download và print cơ bản

### Mục tiêu

Hoàn thiện output sau chụp.

### Chức năng

- Preview.
- Retake.
- Edit crop.
- Download PNG/JPEG.
- Chọn quality.
- Browser print.
- Reprint từ gallery.
- Start new session.

### Print MVP

- CSS `@media print`.
- Kích thước theo template.
- Không in UI.
- Không hứa chọn máy in tự động từ browser.

### Tiêu chí nghiệm thu

- Download đúng dimensions.
- Filename có timestamp/template.
- Browser print chỉ hiện ảnh.
- Reprint không render sai.

### Test

- Export.
- Filename.
- Print stylesheet.
- E2E flow.

### Phụ thuộc

- Công việc 13, 15.

---

## Công việc 17 — Kiosk mode và session reset

### Mục tiêu

Cho app hoạt động tại sự kiện.

### Yêu cầu

- Fullscreen.
- Start screen.
- Chọn template nếu được phép.
- PIN mở settings.
- Auto reset sau timeout.
- Wake lock nếu browser hỗ trợ.
- Chặn accidental navigation.
- Confirm khi có session đang chạy.
- Clear transient state.

### Tiêu chí nghiệm thu

- Khách không vào editor/settings nếu không có PIN.
- Sau hoàn thành tự về home.
- Reload vẫn nhận template/event local.
- Không xóa gallery khi reset session.

### Test

- Timeout.
- PIN.
- Navigation guard.
- Full E2E kiosk flow.

### Phụ thuộc

- Công việc 12, 16.

---

## Công việc 18 — Performance và memory hardening

### Mục tiêu

Chạy ổn định nhiều session liên tiếp.

### Yêu cầu

- Chuyển Data URL sang Blob/Object URL.
- Revoke Object URL.
- Dispose Fabric canvas.
- Dừng camera track.
- Giới hạn thumbnail.
- Lazy load editor.
- Worker/OffscreenCanvas nếu renderer block UI.
- Theo dõi memory trong dev.

### Kịch bản

- 100 session liên tiếp.
- Template 1200×1800.
- 4 ảnh mỗi session.
- Sticker/foreground.

### Tiêu chí nghiệm thu

- Memory không tăng liên tục không kiểm soát.
- Không còn stream camera sau khi rời capture.
- Không freeze UI lâu.

### Test

- Soak test checklist.
- Performance trace.

### Phụ thuộc

- Công việc 13–17.

---

## Công việc 19 — Security, privacy và file validation

### Mục tiêu

Bảo vệ app khi nhận file người dùng.

### Yêu cầu

- MIME validation.
- Giới hạn dimensions/file size.
- Chặn SVG chưa sanitize hoặc không cho upload SVG ở MVP.
- Không render HTML tùy ý.
- Content Security Policy.
- Không gửi ảnh ra ngoài.
- Consent camera rõ.
- Nút xóa toàn bộ local data.
- Privacy notice.

### Tiêu chí nghiệm thu

- File giả extension bị từ chối.
- Không có external analytics mặc định.
- Xóa dữ liệu hoạt động.
- Dependency audit được ghi lại.

### Test

- Invalid MIME.
- Oversized dimensions.
- Malformed JSON.
- CSP smoke test.

### Phụ thuộc

- Công việc 07, 15.

---

## Công việc 20 — Production hardening và phát hành MVP

### Mục tiêu

Đưa phiên bản webcam MVP đến trạng thái dùng thử tại sự kiện.

### Yêu cầu

- CI pass.
- E2E pass.
- Browser compatibility matrix.
- PWA manifest và offline app shell.
- Error boundary.
- Structured logging local.
- Backup/export templates.
- User guide.
- Operator guide.
- Recovery guide.
- MIT attribution.
- Version/release notes.

### Kịch bản nghiệm thu cuối

```text
1. Tạo template mới.
2. Upload frame PNG.
3. Tạo 3 slot.
4. Gán captureIndex 1, 2, 2.
5. Save.
6. Chọn template.
7. Mở camera.
8. Chụp đúng 2 lần.
9. Retake lần 2.
10. Render ảnh vào cả ba slot.
11. Foreground phủ đúng.
12. Download.
13. Print qua browser dialog.
14. Lưu gallery.
15. Reload app và mở lại gallery.
16. Chạy session mới không bị memory leak rõ rệt.
```

### Tiêu chí nghiệm thu

- Không mất ảnh.
- Không chụp thừa.
- Không sai slot.
- Preview và output khớp.
- App không phụ thuộc Internet sau khi đã tải.
- Có tài liệu cài và vận hành.

### Phụ thuộc

- Công việc 01–19.

---

# 9. Thứ tự triển khai

```text
01 → 02 → 03
          ↓
04 → 05 → 06 → 07 → 08 → 09 → 10
          ↓
11 → 12 → 13 → 14
          ↓
15 → 16 → 17
          ↓
18 → 19 → 20
```

Có thể song song:

```text
04–10: Template/editor
11: Camera abstraction
```

Nhưng Công việc 12 chỉ bắt đầu khi cả schema và camera adapter đã ổn định.

---

# 10. Milestone

## Milestone A — Codebase đáng tin cậy

- Công việc 01–03.

## Milestone B — Template Editor

- Công việc 04–10.

## Milestone C — Capture và Renderer

- Công việc 11–14.

## Milestone D — Booth MVP

- Công việc 15–17.

## Milestone E — Production hardening

- Công việc 18–20.

---

# 11. Definition of Done cho mọi task

Một task chỉ được hoàn thành khi:

- Code build.
- Lint pass.
- Type-check pass.
- Test mới pass.
- Test cũ không hỏng.
- Không thêm `ignoreBuildErrors`.
- Không thêm `any` nếu không có giải thích.
- Không nuốt lỗi bằng `catch {}` ở logic quan trọng.
- Có loading/error/empty state cho UI.
- Có cập nhật tài liệu.
- Có ảnh/video chứng minh nếu là UI task.
- Không tự ý mở rộng ngoài phạm vi.
- Có commit message rõ.
- Có rollback hoặc migration nếu thay data schema.

---

# 12. Prompt mẫu giao Codex

```text
Bạn đang làm việc trên fork của tedy69/photobooth.

Chỉ triển khai Công việc 04: Tạo domain schema duy nhất cho template.

Mục tiêu:
- Loại bỏ các định nghĩa Template trùng.
- Tạo TemplateDocument schemaVersion 1.
- Thêm PhotoSlot và captureIndex.
- Dùng Zod để validate.
- Tạo adapter chuyển template cũ sang schema mới.

Phạm vi file được phép sửa:
- features/templates/domain/**
- lib/templates.ts
- components/template-selector.tsx
- lib/photo-strip-utils.ts
- tests/unit/templates/**

Yêu cầu:
1. Không thay đổi UI ngoài phần cần thiết để compile.
2. Không triển khai editor hoặc renderer mới.
3. Không dùng any.
4. Giữ tương thích với template cũ.
5. Viết unit test cho valid/invalid template và getCaptureCount.
6. npm run lint, npm run type-check, npm run test và npm run build phải pass.

Trước khi code:
- Đọc các file liên quan.
- Viết implementation plan ngắn.
- Chỉ ra rủi ro migration.

Sau khi code:
- Liệt kê file đã sửa.
- Giải thích quyết định kiến trúc.
- Gửi lệnh test và kết quả.
- Nêu phần chưa làm.
```

---

# 13. Những điều không nên làm

- Không thêm trực tiếp `x`, `y`, `width`, `height` vào type template cũ rồi tiếp tục dùng switch.
- Không lưu template dưới dạng Fabric JSON làm domain duy nhất.
- Không lưu ảnh Base64 trong localStorage.
- Không dùng số slot làm số lần chụp.
- Không gộp editor và capture vào một component lớn.
- Không bắt đầu cloud/backend trước khi renderer đúng.
- Không cố thêm DSLR vào web MVP.
- Không coi browser print là Print Bridge chuyên nghiệp.
- Không xóa MIT License hoặc copyright notice.
- Không dựa vào README để kết luận code chạy đúng; phải xác minh bằng test.

---

# 14. File nguồn đã được đọc

- `README.md`
- `REFACTORING_SUMMARY.md`
- `LICENSE`
- `package.json`
- `next.config.mjs`
- `tsconfig.json`
- `app/page.tsx`
- `app/layout.tsx`
- `components/photo-booth.tsx`
- `components/photo-booth-preview.tsx`
- `components/photo-strip.tsx`
- `components/template-selector.tsx`
- `components/background-frame-selector.tsx`
- `hooks/use-camera.ts`
- `hooks/use-fabric-stickers.ts`
- `hooks/use-photo-gallery.ts`
- `lib/camera-utils.ts`
- `lib/composite-image-utils.ts`
- `lib/fabric-utils.ts`
- `lib/photo-strip-utils.ts`
- `lib/templates.ts`
- `lib/backgrounds.ts`
- `lib/frames.ts`

---

# 15. Quyết định đề xuất

Có thể fork repository này nếu mục tiêu trước mắt là:

```text
Webcam
+ template editor
+ photo slots
+ captureIndex
+ render PNG
+ download/print cơ bản
```

Không nên xem nó là codebase đã hoàn thiện cho:

```text
DSLR
+ máy in tự động
+ cloud
+ nhiều booth
+ commercial SaaS
```

Hướng đúng là giữ phần giao diện/webcam/Fabric.js hữu ích, sau đó thay data model và renderer cứng bằng kiến trúc template-driven.
