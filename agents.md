# AGENTS 指南（中文）

本文件用于统一所有 AI 代理在本仓库内的工作方式。**开始任何开发任务前，必须先阅读 [instructions.md](instructions.md)**；涉及界面与组件时，同步查阅 [ui.md](ui.md) 与 `apps/web/src/view/component/README.md`。

## 语言与沟通

- 默认使用简体中文输出
- 回答简洁、直白、可执行，避免寒暄和空泛总结
- 需求不明确时先澄清，再动手
- 大需求先给方案，再实施

## 修改流程

- 修改前先阅读相关上下文与 [instructions.md](instructions.md)，避免破坏现有风格与行为
- 变更小步聚焦，不混入无关重构
- 完成后按涉及范围执行校验（如 `pnpm typecheck:web` / `pnpm build:web`），未涉及的包不做无关检查
- 不要手动编辑或单独更新 `pnpm-lock.yaml`；需要重装依赖时删掉对应 `node_modules` 后运行 `pnpm install`

## 安全与边界

- 不提交密钥、令牌、凭证或敏感信息
- 未经用户明确同意，不执行破坏性操作（强制覆盖、无确认删除、回退无关修改）

## 核心规范速览（详见 [instructions.md](instructions.md)）

- 遵循 [instructions.md](instructions.md) 中的 DI Service 分层、R3F + MobX 协作方式、个性化代码风格（`G`、`classes(css\`...\`)`、`*Comp`、auto-import 边界、`kebab-case`、路径别名 `src/...`、`early return`、禁止嵌套三元）
- 开发或修改 UI 前必须查阅 [ui.md](ui.md) 与 `apps/web/src/view/component/README.md`，已有组件直接复用
- 优先复用 `@gitborlando/utils`、`@gitborlando/geo`、`es-toolkit` 与项目内已有 Service / 工具

## 提交信息

- 使用英文提交信息，沿用祈使句、首字母大写、简洁描述，例如 `Add ...`、`Fix ...`、`Update ...`、`Refactor ...`
- 不默认使用 `feat:` / `fix:` / `chore:` 等前缀，除非上下文明确要求
- 临时实验类提交可使用 `unimportant:` 前缀，避免纯数字或无意义占位信息
