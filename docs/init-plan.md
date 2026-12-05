# Shader 3D 工作台 — 一次性初始化执行清单（完成后可删除）

> **执行前必读**：先阅读根目录的长期规范文档 [agents.md](../agents.md)、[instructions.md](../instructions.md)、[ui.md](../ui.md)。
> 本文档只包含**从零搭建 `F:\shader` 基础骨架的一次性步骤与验收标准**；所有长期代码风格、DI 架构、UI 硬约束均以 `instructions.md` 为准，初始化完成后本文档可直接删除。

---

## 1. 初始化来源与裁剪原则

参考 `F:\sigma` 仓库进行复刻，**只保留基础底座、个性化工程习惯与 UI 体系，剔除无关业务**：

- **完整复刻**：
  - 根工程配置（`package.json`、`pnpm-workspace.yaml`、`tsconfig.base.json`、`.gitignore`、`.prettierignore`、`.vscode/settings.json`、`.vscode/snipets.code-snippets`）
  - `types/utils.d.ts`
  - `packages/README.md`、`packages/di-service/`、`packages/toolkit/`、`packages/nested-assets/`（包名改为 `@shader/*` 或保留 `@gitborlando/*`，与 `apps/web/package.json` 保持一致即可）
  - `apps/web/vite.config.ts`、`apps/web/auto-import.ts`、`apps/web/tsconfig.json`、`apps/web/index.html`
  - `apps/web/src/shared/`（`color.ts`、`common.ts`、`constant.ts`、`export.ts`，剔除 Yjs / 2D 矢量专用常量）
  - `apps/web/src/view/styles/`（`tokens.css`、`color.ts`、`classes.ts`、`misc.css`）与 `app.css`：**在 Sigma 基础上把整体 UI 缩放（字号、`--size-*`、`--space-*`）调大一档、圆角（`--radius-*`）调大一档**
  - `apps/web/src/view/features/context-menu/`
  - `apps/web/src/view/component/` 全部三层纯 UI 组件（`primitive/`、`control/`、`pattern/`、`utils/`、`README.md`）
  - `apps/web/src/view/pages/ui-kit/`（仅 `import.meta.env.DEV` 懒加载）
  - `ColorPicker`（复刻自 `F:\sigma\apps\web\src\view\editor\design\picker\color-picker.tsx`，放到 `src/view/studio/common/color-picker.tsx`）
  - `StudioPanel`（复刻自 `F:\sigma\apps\web\src\view\editor\common\editor-panel.tsx`，放到 `src/view/studio/common/studio-panel.tsx`）
- **明确剔除**：
  - ❌ `adapters/supabase`、`packages/api`、`packages/y-plain`、`supabase/`、`edgeone.json`
  - ❌ Yjs 多人协作、登录页与文件列表首页、Canvas 2D 自研矢量渲染管线
  - ❌ 国际化（`i18next` / `react-i18next` / `view/i18n/`，界面全部直接写简体中文）
  - ❌ 快捷键系统（`hotkeys-js` / `command.ts` 全局热键绑定）

---

## 2. 依赖清单

### 2.1 根 `package.json`

- `name`: `"shader"`，`private`: `true`，`type`: `"module"`，`packageManager`: `"pnpm@9.12.2"`
- `scripts`:
  - `dev:web`: `"pnpm --filter @shader/web dev"`
  - `build:web`: `"pnpm --filter @shader/web build"`
  - `typecheck`: `"pnpm -r --if-present typecheck"`
  - `typecheck:web`: `"pnpm --filter @shader/web typecheck"`
  - `prepare`: `"simple-git-hooks"`
- `devDependencies`: `pretty-quick`、`simple-git-hooks`、`tsx`、`typescript`、`vitest`
- `simple-git-hooks` 与 `prettier` 配置完全沿用 `F:\sigma\package.json`。

### 2.2 `apps/web/package.json`

- **React & 路由**：`react@^18.3.1`、`react-dom@^18.3.1`、`react-router@^7.9.4`
- **3D 渲染（React Three Fiber）**：
  - `three`、`@types/three`
  - `@react-three/fiber@^8.17.10`（必须 v8 匹配 React 18）
  - `@react-three/drei@^9.120.4`（匹配 R3F v8）
- **DI & 状态**：`first-di`、`reflect-metadata`、`auto-bind`、`mobx`、`mobx-react-lite`、workspace `di-service`
- **UI & 样式**：`@ark-ui/react`、`@emotion/css`、`@rc-component/input-number`、`lucide-react`、`color`、`@types/color`
- **工具**：workspace `toolkit`、workspace `nested-assets`、`@gitborlando/utils`、`@gitborlando/geo`、`es-toolkit`、`zod`、`fast-deep-equal`
- **devDependencies**：`vite`、`@vitejs/plugin-react`、`unplugin-auto-import`、`babel-plugin-transform-typescript-metadata`、`@babel/plugin-proposal-decorators`、`@babel/plugin-proposal-class-properties`、`@types/node`、`@types/react`、`@types/react-dom`

---

## 3. 工作台 MVP 功能清单（初始化需一次性跑通）

### 3.1 DI 容器与领域 Service（`src/global/` & `src/studio/`）

1. `Global`：全局单例 `ServiceContainer`。
2. `Studio`：工作台级 `ServiceContainer`（父容器为 `Global`），注册以下 Service：
   - `session`：工作台初始化与销毁清理
   - `setting`：Proxy + MobX + `localStorage` 自动持久化（`showFPS`、`devMode`、`antialias`、`dpr` 等）
   - `viewport`：管理布局尺寸与 `resize` 监听
   - `scene`：`background`（`light` / `dark` / `black`）、`showGrid`、`showAxes`、`cameraResetVersion`
   - `shaderParams`：`projectName`、`geometry`（`sphere` / `torusKnot` / `box` / `plane`）、`playing`、`speed`、`scale`、`intensity`、`colorA`、`colorB`、`wireframe`、`autoRotate` 及 `reset()` 方法

### 3.2 工作台页面布局与交互（`src/view/studio/`）

1. **顶层布局（`studio/index.tsx`）**：
   - `StudioComp` 在 `useEffect` 创建 `new Studio(global)` 并在卸载时 `dispose()`，通过 `StudioContext.Provider` 下发。
   - **全屏舞台 + 浮动三面板**：`StageComp` 绝对/全屏铺底（`100vw × 100vh`），顶部栏（`StudioHeaderComp`）、左面板（`LeftPanelComp`）、右面板（`RightPanelComp`）全部以**浮动圆角卡片**悬浮在舞台四周（留外边距如 `12px`，细边框 + 轻阴影，`pointer-events` 互不阻挡中间 3D 舞台交互）。
2. **浮动顶部栏（`studio/header/`）**：
   - 悬浮在顶部居中或顶边留白处（大圆角 + 轻阴影），`horizontal='1fr auto 1fr'`：
     - 左：菜单按钮（`Menu`）+ 双击可改名的项目名（`EditableText`）
     - 中：播放/暂停、重置时间、重置相机、线框切换（带分隔线，复刻 Sigma `centerGroup`）
     - 右：DEV 态 `/ui-kit` 快捷按钮 + 设置按钮（打开可拖拽、位置持久化的 `StudioPanel` 设置浮窗，含显示 FPS、抗锯齿等开关）
3. **全屏 3D 舞台（`studio/stage/`）**：
   - R3F `<Canvas dpr={[1, 2]} camera={{ position: [0, 1.5, 4], fov: 45 }}>` 铺满整个视口。
   - 内置 `OrbitControls`（`enableDamping`，监听 `scene.cameraResetVersion` 复位相机）、可选 drei `<Grid>` 参考网格。
   - 默认渲染一个自定义 GLSL `ShaderMaterial` Demo 模型（顶点噪波位移 + 片元渐变/菲涅尔着色），`useFrame` 推进 `uTime` 并同步 uniforms。
   - 悬浮 `FPSComp`（受 `setting.showFPS` 控制，避开浮动顶部栏与右面板）；舞台右键呼出 `ContextMenu`。
4. **浮动左面板（`studio/left-panel/`）**：
   - 悬浮在左侧（宽度约 `240px`，顶/底/左留白，圆角卡片 + `ScrollArea`），先做好基础外壳与可折叠/占位内容（例如预设/场景列表占位区），方便后续扩展。
5. **浮动右面板（`studio/right-panel/`）**：
   - 悬浮在右侧（宽度约 `300px`，顶/底/右留白，圆角卡片 + `ScrollArea`），用 `section.tsx` 分区：
     - **模型与场景**：`Segments` 切几何体（球体/环面结/立方体/平面）、`Select` 切舞台背景（浅灰/深灰/纯黑）
     - **Shader 参数**：`Slider` + `InputNum`（带前缀图标与鼠标无限拖拽调值）控制 `uSpeed`、`uScale`、`uIntensity`
     - **颜色**：`FieldRow` + 色块，点击 `Popover` 弹出 `ColorPicker` 实时修改 `uColorA` / `uColorB`
     - **显示与控制**：`Switch` 控制动画播放、线框模式、自动旋转、参考网格 + 底部一键重置参数 `Btn`

---

## 4. 验收标准

执行完成以下全部校验且无报错即视为初始化完成（完成后可删除本文件）：

1. `pnpm install` 成功（禁止手改 `pnpm-lock.yaml`）；
2. `pnpm typecheck` 零类型错误；
3. `pnpm build:web` 生产构建成功；
4. `pnpm dev:web` 启动后：
   - `/` 页面：全屏 R3F 3D Shader 舞台流畅运行 + 顶部栏与左右面板呈浮动大圆角卡片悬浮四周 + UI 缩放略微舒展 + 鼠标旋转缩放正常 + 右侧所有控件（含 `InputNum` 拖拽调值、`ColorPicker`、`Segments`、`Slider`、`Switch`、`Select`）实时改变 3D 效果 + 右键菜单与可拖拽设置浮窗（FPS 开关、坐标持久化）正常；
   - `/ui-kit` 页面：正常渲染全部 Primitive / Control / Pattern 组件无控制台报错。
