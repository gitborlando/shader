# 项目开发指令与架构规范（长期有效）

> 本文件是 `shader` 项目的长期开发真相源。无论后续是新增 Shader 效果、扩展右侧面板控件，还是重构模块，都必须严格遵守本文件与 [ui.md](ui.md)、[组件开发指南](apps/web/src/view/component/README.md)。

---

## 1. 项目定位与技术栈

- **产品定位**：现代专业工具型 3D Shader 工作台 Web 应用——**全屏 3D 舞台铺底 + 浮动顶部工具栏 + 浮动左面板 + 浮动右面板**。
- **核心技术栈**：
  - **工程**：`pnpm` Monorepo（`apps/*`、`packages/*`）、TypeScript（`strict: true`）、Vite、Babel 装饰器元数据插件、`unplugin-auto-import`、`@shader/vite-plugin-nested-assets`、Prettier + `simple-git-hooks`。
  - **前端与状态**：React 18 + React Router 7 + MobX（`configure({ enforceActions: 'never' })`）+ `mobx-react-lite`。
  - **依赖注入**：`first-di` + `reflect-metadata` + `auto-bind`，通过 `@shader/di-service` 封装 `Service`、`ScopedDI`、`ServiceContainer`。
  - **3D 渲染**：`three` + `@react-three/fiber`（v8，适配 React 18）+ `@react-three/drei`（v9）。
  - **UI 与样式**：`@emotion/css` + `classes()` + CSS `@layer` + `tokens.css` + `@ark-ui/react` + `@rc-component/input-number` + `lucide-react`。
  - **工具库**：`@shader/toolkit`、`@gitborlando/utils`、`@gitborlando/geo`、`es-toolkit`、`zod`、`color`。
  - **明确不引入**：不需要国际化（直接写简体中文，不装 `i18next`）和全局快捷键系统（不装 `hotkeys-js`）。

---

## 2. 目录与分层职责

```text
apps/web/src/
├── global/                 # 全局单例容器（Global extends ServiceContainer）
├── studio/                 # 工作台领域层（纯 TS + DI + MobX，不写 React JSX）
│   ├── index.ts            # Studio ServiceContainer 注册表
│   ├── session.ts          # 会话生命周期
│   ├── setting.ts          # Proxy + localStorage 自动持久化设置
│   ├── viewport.ts         # 布局尺寸与 resize 监听
│   ├── scene.ts            # 3D 场景状态（相机复位、背景、网格、辅助线）
│   └── shader-params.ts    # Shader 参数与预设状态
├── shared/                 # 跨层纯函数工具（color / common / constant / export）
└── view/                   # 视图层（只消费 Service，不放重业务逻辑）
    ├── styles/             # tokens.css（唯一变量源，稍大缩放与圆角）、color.ts、classes.ts、misc.css
    ├── hooks/              # useGlobalServices / useStudioServices（WeakMap + Proxy 懒解析）
    ├── features/           # 全局特性（如 context-menu）
    ├── assets/             # 静态资源 + 插件自动生成的 assets.ts
    ├── component/          # 纯 UI 组件库（primitive / control / pattern / utils，严禁业务耦合）
    ├── pages/ui-kit/       # 仅 DEV 懒加载的组件预览页
    └── studio/             # 工作台业务视图（header / stage / left-panel / right-panel / common）
```

**分层红线**：

- 业务状态、参数模型、持久化逻辑一律写在 `src/studio/` 的 DI Service 中。
- `src/view/studio/` 负责声明式 UI 与 R3F 场景组装，通过 `useStudioServices()` 读取状态、调用 Service 方法。
- `src/view/component/` 保持 100% 纯 UI，禁止依赖 Service、MobX `observer`、`localStorage` 或 auto-import。

---

## 3. 核心架构约定

### 3.1 DI Service 写法与生命周期

- 每个 Service 必须标注 `@reflection` 并继承 `Service`（来自 `@shader/di-service`）。
- 构造函数内统一调用 `autoBind(makeObservable(this))`（无响应式字段时用 `autoBind(this)`）。
- 依赖通过构造函数 `private readonly xxx: Xxx` 自动注入。
- 所有副作用（事件监听、`autorun`/`reaction`、快捷键、定时器等）必须注册到 `this.effect(...)`，保证容器 `dispose()` 时统一清理，杜绝内存泄漏。
- React 侧统一通过 `useStudioServices()` / `useGlobalServices()` 解构按需懒解析 Service，不直接 `new` 或手动维护全局单实例。

### 3.2 React Three Fiber 与 MobX 协作规范

- **状态归 Service，渲染归 R3F**：模型切换、材质预设、参数值、背景、线框、自动旋转等全部存在 `studio/` Service 的 `@observable` 字段中。
- **结构更新用 `observer`**：R3F 场景组件（`SceneContentComp`、`DemoShaderMeshComp` 等）用 `observer(...)` 包裹以响应几何体/材质开关等低频变化。
- **高频帧循环用 `useFrame`**：`uTime` 推进与每帧 uniform 同步直接在 `useFrame` 里修改 `materialRef.current.uniforms`，**禁止在 `useFrame` 中调用 React `setState`**。
- **FPS 监控**：直接通过 `requestAnimationFrame` 修改 DOM `ref.current.innerText`，零 React 重渲染。

### 3.3 必须复用的基础设施（不要重复造轮子）

1. **Setting 持久化代理（`studio/setting.ts`）**：通过 ES `Proxy` 直接读写 `setting.showFPS` 等字段，内部由 MobX `reaction` 自动同步 `localStorage`。新增用户偏好直接往 `initSetting()` 里加字段即可。
2. **数值拖拽调参（`InputNum` + `Dragger`）**：调整浮点/角度/百分比参数优先用 `InputNum`，按住前缀支持 `Dragger.needInfinity()`（`requestPointerLock`）无边界左右拖拽调值，支持 `slideRate`、`formatter`/`parser`。
3. **拾色器（`view/studio/common/color-picker.tsx`）**：调整颜色参数复用内置 HSV 色板 + Hue/Alpha 滑条 + 原生 `EyeDropper` 吸管。
4. **可拖拽浮窗（`StudioPanel`）**：需要独立弹窗/工具面板时使用 `StudioPanel`（基于 `FloatingPanel`），自动具备多浮窗置顶层级、`createZodStorage` 坐标持久化与“自动弹出”选项。
5. **静态资源与图标**：自有 SVG 放 `src/view/assets/`，通过插件生成的 `Assets.xxx` 配合 `<Icon src={Assets.xxx} />`（自动单色化并缓存）使用；通用线性图标用 `<Lucide icon={...} />`。

---

## 4. 个性化代码风格与红线

### 4.1 命名与导入

- 所有文件与目录名统一使用 `kebab-case`。
- 业务组件命名以 `Comp` 结尾（如 `StageComp`、`RightPanelComp`、`ShaderControlsComp`），大组件拆小放同目录或同文件；基础 UI 组件不加 `Comp` 后缀（如 `Btn`、`Slider`、`FieldRow`）。
- `view/component/` 下禁止新增 barrel `index.ts`，一律按单文件路径精确导入。
- 项目内导入统一使用路径别名 `src/...` 和 `types/...`，禁止使用 `../../` 相对路径；第三方包和 workspace 包保留包名导入。

### 4.2 布局与样式写法

- **布局优先用 `G`（`Grid`）**：如 `<G horizontal='1fr auto' gap={8} center>`、`<G vertical='auto 1fr'>`、`<G fit>`，避免到处手写冗长的 flex/grid 样式。
- **样式统一用 `classes(css\`...\`)`**：配合 `@emotion/css` 写 BEM 风格嵌套（`&-header`、`&-title`），所有样式必须包裹在 `@layer local-components { ... }` 内。
- **设计变量唯一真相源**：颜色、尺寸、间距、圆角、阴影、z-index 一律使用 `src/view/styles/tokens.css` 变量；禁止硬编码色值或像素，缺失时先补充 `tokens.css`。主题色由 `styles/color.ts` 动态写入 `--hue` / `--color` 等变量。

### 4.3 自动导入边界

- `apps/web/auto-import.ts` 已自动导入：`react`、`react-router`、`mobx`、`mobx-react-lite`、`autoBind`、`reflection`、`css`、`cx`、`AABB`/`OBB`/`XY`/`Angle`/`IXY`、`isDEV`、`Assets`、`Grid`/`G`、`classes`、`FC`/`ReactNode`/`ComponentPropsWithRef`。
- **业务代码**可直接使用上述符号，减少样板 import。
- **`src/view/component/` 内严禁依赖 auto-import**，必须显式 import 所有依赖。

### 4.4 TS 与控制流偏好

- 全程 TypeScript，类型可自动推导时不显式标注。
- 全局工具类型见 `types/utils.d.ts`（`Nil`、`ID`、`IDPayload`、`NestPartial`）。
- 使用 `early return` 风格，**禁止嵌套三元表达式**（优先用 `if`、对象映射或 `@gitborlando/utils` 的 `match()` / `iife()`）。
- 组件内函数统一使用箭头函数，适当精简代码行数；避免为了单行简单转发而强行抽函数。
- 优先复用 `@gitborlando/utils`、`@gitborlando/geo`、`es-toolkit` 与 `src/shared/export.ts` 中的 `Try`、`mergeOverrideArray`、`memorized`。
- Prettier 规则：无分号、单引号、2 空格缩进、85 列宽、`objectWrap: 'collapse'`、`jsxBracketSameLine: true`、`jsxSingleQuote: true`、LF 换行。

---

## 5. UI 组件开发八条硬约束（摘要）

开发或修改任何 UI 组件前，必须先查阅 `apps/web/src/view/component/README.md`（完整速查表与 Props 说明）：

1. `@emotion/css` + `classes()`，放 `@layer local-components` 内；
2. 设计值全走 `tokens.css`，不硬编码；
3. 状态用 `data-*` 驱动（`data-active`、`data-size`、`data-variant`），保留 Ark UI 原生 `data-state` / `data-disabled`；
4. `component/` 内显式 import 所有依赖；
5. 纯 UI，禁止 `observer` / Service / `localStorage`；
6. 一律 `forwardRef`，透传原生属性并合并 `className`；`Btn` 默认 `type='button'`；
7. 统一 `size?: 'xs' | 'sm' | 'md' | 'lg'`，`onChange`（实时）+ `onCommit`（提交）；
8. 交互原语优先 `@ark-ui/react`。
