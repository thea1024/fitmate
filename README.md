# FitMate V0.1 · 兔兔小屋

FitMate 是一个在本机浏览器运行的健康生活搭子。和 3D 小兔子「糯米」互动，顺手记一餐、散步或休息。使用中文界面，无需账号、数据库或 API 密钥。

## 安装与启动

需要 Git、Node.js 22 或更高版本和 npm。团队建议使用 **Node.js 24**，与 CI 一致。获得私有仓库权限后，从 GitHub 复制仓库地址并克隆；已在本地有项目时，直接在 VS Code 打开项目目录即可。

在项目根目录（含 `package.json`）的终端运行：

```bash
node -v
npm -v
npm ci
npm run dev
```

`npm ci` 按提交的 `package-lock.json` 安装依赖。启动后打开 [http://127.0.0.1:3000](http://127.0.0.1:3000)；若端口被占用，以终端显示的地址为准。按 `Ctrl+C` 停止服务。生产模式可运行 `npm run build`，再运行 `npm start`。

如果正在使用原开发 Mac，且终端提示找不到 `node`，可先在项目根目录运行 `export PATH="$PWD/.tools/bin:$PATH"`（仅在该目录已有本地 Node 时适用）。`.tools/` 是本机目录，克隆的仓库不包含它。

## 用法

- **小屋**：点击糯米，或者喂食、玩耍、休息和唤醒。小兔子会用动作和气泡回应。浏览器无法使用 WebGL 2 时会显示可互动插画。
- **饮食**：填名称、餐次和热量，保存后可查看当日总计、编辑、删除或查看其他有记录的日期。照片可选，仅预览时不会发送；日记不保存照片。
- **运动**：选择类型和时长，或直接记录休息日。支持编辑、删除和历史查询。误删后可在提示消失前撤销。
- **成长**：初始 Lv.1。每天首次陪伴 +5 XP，首次饮食记录 +15 XP，首次活动记录 +20 XP（若先记休息日则 +10 XP，共用当日活动奖励）。累计 40 XP 升到 Lv.2、解锁草莓领结；累计 100 XP 升到 Lv.3、解锁紫芋颜色。编辑、删除再添加、重复点击或记录低热量餐都不会额外获得当天奖励，漏打卡也不会扣经验。
- 记录保存在当前浏览器和当前地址的本地存储中。请保持使用同一个网址和浏览器；清除网站数据或使用无痕窗口可能导致记录丢失。

## 可选：启用真实照片识别

默认是手动记录模式。准备支持图像输入、接收图像 data URL 的 Chat Completions 兼容服务后，如果还没有 `.env.local`，再复制模板：

```bash
cp .env.example .env.local
```

用编辑器在 `.env.local` 中填写：

| 变量 | 示例或说明 |
| --- | --- |
| `FITMATE_VISION_BASE_URL` | 接口根地址，例如本机 Ollama 的 `http://127.0.0.1:11434/v1`。不要附加 `/chat/completions`。远程服务必须使用 HTTPS。 |
| `FITMATE_VISION_MODEL` | 服务里实际可用的视觉模型名。可参阅 [Ollama 视觉请求示例](https://docs.ollama.com/api/openai-compatibility)。 |
| `FITMATE_VISION_API_KEY` | 远程服务的密钥。仅本机环回服务可留空。 |

重启 FitMate。饮食页选择 JPG、PNG 或 WebP（不超过 5 MB），点击「识别这张照片」才会向配置的服务发送图片。识别结果只填草稿，需核对后才能保存。照片难以确定份量、用油和配方；热量、蛋白质、碳水和脂肪均为粗略估计。上游出错时仍可手动填写。不要把密钥贴到前端代码、提交到版本库或共享给他人。

## 项目架构

FitMate 使用 **Next.js App Router、React、TypeScript 和 npm**。3D 场景使用 **Three.js 和 React Three Fiber**，样式位于全局 CSS，图标来自 Lucide。

| 路径 | 职责 |
| --- | --- |
| `app/` | 页面入口、布局、全局样式；`app/api/food/route.ts` 在服务端接收和转发可选的照片识别请求。 |
| `components/` | 小屋、饮食、运动和成长界面；`bunny-scene.tsx` 在浏览器生成兔子与房间。 |
| `lib/domain.ts`、`lib/types.ts` | 记录校验、经验、等级、装扮和存档类型。 |
| `lib/repository.ts` | 数据访问层，使用浏览器 `localStorage`，无需数据库。 |
| `public/` | 插画等静态资源。当前没有大型 3D 模型，无需 Git LFS。 |
| `tests/` | 领域规则、损坏存档恢复和照片识别接口测试；上游使用测试桩，不调用真实模型。 |

## 开发与验证

```bash
npm run typecheck  # TypeScript 与路由类型
npm run lint       # ESLint
npm test           # 领域和接口测试
npm run build      # 生产构建
```

同一组命令会由 GitHub Actions 在面向 `main` 的 PR 和推送到 `main` 时运行。CI 不需要视觉 API 密钥，不部署项目。修改 3D 或用户界面时，另外在浏览器试用改动场景。

[协作指南](CONTRIBUTING.md)包含创建分支、提交、发 PR、解决冲突、首次导入 GitHub 和发布 `v0.1.0` 的步骤。

兔子、房间和降级插画均在项目中制作，不依赖外部模型、图片或字体。三维场景限制像素比，离开视口或页面隐藏时暂停绘制。已在桌面浏览器模拟窄屏，未测实体手机的性能。V0.1 没有跨设备同步、数据导出、营养目标或 AI 聊天；照片接口未用真实模型验收。下一版建议先加入记录导出/导入和实体手机性能验证，再决定是否引入账号和同步。
