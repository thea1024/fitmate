# FitMate 协作指南

三人团队用一条稳定分支 `main`。每项工作开一条短分支，经一名队友审查和自动检查后合并。没有长期 `develop` 分支；谁在改哪一块，可以先在 Issue 上认领，避免两个人同时改同一处。

## 新成员：克隆并启动

请先接受仓库管理员的邀请。把示例中的 `OWNER` 换成 GitHub 仓库所属账号，仓库名以实际为准：

```bash
git clone https://github.com/OWNER/fitmate.git
cd fitmate
npm ci
npm run dev
```

从 VS Code 打开这个目录。运行环境和可选视觉服务见 [README](README.md)。若 Git 提示设置提交身份，请在项目目录用自己的信息配置；如不希望公开常用邮箱，可从 GitHub 的 Emails 设置复制自己的 noreply 地址：

```bash
git config --local user.name "你的名字"
git config --local user.email "你的 GitHub noreply 地址"
```

## 开分支、提交和发 PR

每次开始前查看 `git status --short`。如果上一次工作有未保存的改动，先在原分支保存或提交，再切换。以下示例以修复饮食记录为例：

```bash
git switch main
git pull --ff-only origin main
git switch -c fix/food-edit
```

分支名用 `类型/简短英文描述`，例如 `feat/pet-outfit`、`fix/food-edit`、`docs/setup`、`chore/update-deps`。每次提交尽量只做一件事，格式为 `类型: 简短说明`，例如 `fix: 修正饮食修改后的合计`。类型沿用 `feat`、`fix`、`docs`、`chore`；纯测试可用 `test`。

修改后执行 [README 中的四项验证](README.md#开发与验证)，再提交。下面的文件名仅为示例，换成这次实际改动的文件；也可在 VS Code 的 Source Control 里逐个暂存：

```bash
git status --short
git add -- components/records.tsx
git diff --cached
git commit -m "fix: 修正饮食修改后的合计"
git push -u origin fix/food-edit
```

在 GitHub 创建 Pull Request（PR）：base 选 `main`，compare 选自己的分支。标题用提交格式，正文写清楚**改了什么、为什么改、怎么验证**；界面修改可附脱敏截图。请另一位成员审查。收到反馈就在同一个分支继续提交并执行 `git push`，原 PR 会自动更新。

等 **一名队友批准、检查通过、讨论处理完毕**后，用 **Squash and merge** 合并。日常不直接推送 `main`，也不强制推送。合并后用 `git switch main` 和 `git pull --ff-only origin main` 更新本地代码。若快进更新失败，先看 `git status` 和 `git log --oneline --left-right main...origin/main`，找出差异后与队友确认。

## 分支冲突怎么处理

在自己的功能分支上，先确保 `git status --short` 没有未提交文件，再执行：

```bash
git fetch origin
git merge origin/main
```

若 Git 报冲突，在 VS Code 的 Source Control 打开标记冲突的文件。这里的 Current 是你的分支，Incoming 是刚取回的 `origin/main`；按实际需求保留正确内容，必要时把两边合起来。与另一个修改者核对意图后，再暂存解决过的文件。不要直接批量选一边。

```bash
git status
git add -- path/to/resolved-file
git diff --cached --check
git merge --continue
```

再执行四项本地验证，通过后运行 `git push` 更新 PR。若还没决定如何合并，可以在合并尚未提交时执行 `git merge --abort`，回到合并前的状态；这也是开始前要保持工作区干净的原因。

## 文件与数据

- 提交源码、测试、文档、`package-lock.json` 和空白的 `.env.example`。改依赖时同时检查和提交 `package.json` 与锁文件。
- API 密钥留在各自的 `.env.local` 或本机密钥工具里。不要将真实照片、饮食和运动记录、浏览器存档、令牌、日志或含个人信息的截图放入仓库、Issue 或 PR。测试使用虚构数据。
- 需要本地保存照片、记录或调试数据时，放进已忽略的 `local-data/` 或项目目录外。忽略规则只匹配文件名和路径，不能识别散落在源码中的隐私数据，也不影响已经跟踪的文件。每次推送前检查暂存内容。若密钥被提交，先撤销或轮换，再和仓库管理员商量如何处理。若已上传，勿在群聊或 PR 中转发密钥。
- 当前 3D 资源由代码生成，无需 Git LFS。日后如果引入大体积模型或贴图，在第一次提交该资产前共同确认大小、许可证与 [Git LFS 方案](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-git-large-file-storage)。

## 项目负责人：首次导入 GitHub 私有仓库

只需做一次。先在当前项目根目录建立**本地**提交。已是 Git 仓库时，先用 `git status --short --branch` 和 `git remote -v` 查看已有状态，跳过初始化；不要重复设置已有远程。

```bash
git init -b main
git status --short --ignored
git add --dry-run -- .
```

这里的 `--dry-run` 只预览。确认输出只有要上传的文件，特别是没有 `.env.local`、用户数据、依赖和构建产物，再执行：

```bash
git add -- .
git diff --cached --name-status
git diff --cached
git diff --cached --check
git commit -m "chore: 导入 FitMate v0.1.0 基线"
```

`git add` 只是暂存，`git commit` 也只写本地。首次提交前若误暂存文件，用 `git rm --cached -- 文件路径` 把它从暂存区移除（本地文件保留），补上忽略规则，再重新检查暂存列表。Git 要求设置提交身份时，按前面的身份配置说明操作。

随后由负责人在 GitHub 网页新建仓库，选择 **Private**，不要勾选自动生成 README、许可证或 `.gitignore`。确认仓库归属和可见性后，复制 Quick Setup 中的 HTTPS 地址，替换下面的 `OWNER`。命令行首次使用 GitHub 时，按 [GitHub 官方认证说明](https://docs.github.com/en/get-started/git-basics/why-is-git-always-asking-for-my-credentials) 登录；不要把密钥写进仓库地址或命令。

```bash
git remote add origin https://github.com/OWNER/fitmate.git
git remote -v
git push -u origin main
```

`git remote add` 只保存地址；最后一行才上传。若发现远程已有提交或地址不符，先停下来核对，不强推。[GitHub 首次导入说明](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github)。

首次推送后，确认默认分支为 `main`、Actions 中 **FitMate checks** 跑通，并从仓库 **Settings → Collaborators** 邀请另外两位成员。如果方案支持 [私有仓库分支保护](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches)，保护 `main`：要求 PR、一人批准和 `verify` 检查通过，禁用强制推送。可在 **Settings → General** 启用 Squash 合并。如果当前方案无法保护私有分支，保留仓库私有，团队在 PR 页人工确认审查和检查，无需为此升级方案。

## 项目负责人：标记第一个稳定版本

确认 GitHub 上 `main` 的检查通过，且本地工作区干净。更新后核对当前提交就是要发布的版本，并确认 `package.json` 的版本是 `0.1.0`：

```bash
git switch main
git status --short
git pull --ff-only origin main
git log -1 --oneline
git ls-remote --tags origin refs/tags/v0.1.0
```

最后一行成功且无输出，表示远程没有该标签；若有输出或报错，先核对，不覆盖标签。然后创建带说明的标签并仅推送该标签：

```bash
git tag -a v0.1.0 -m "FitMate v0.1.0"
git show --no-patch v0.1.0
git push origin refs/tags/v0.1.0
```

标签固定这次发布对应的提交。可在私有仓库的 Releases 页面选择已有标签并写版本说明；代码不会因此部署为网站。
