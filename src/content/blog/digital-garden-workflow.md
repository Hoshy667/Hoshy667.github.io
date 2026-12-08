---
title: "如何维护个人学术主页与数字花园"
description: "一份面向作者自己的写作与维护指南：如何新增博客文章、常青思考笔记，以及通过 YAML 维护论文与简历数据。"
pubDate: 2026-10-18
updatedDate: 2026-11-02
category: tutorial
tags:
  - writing
  - thinking
  - workflow
aliases:
  - 数字花园工作流
  - digital-garden-guide
lang: zh
featured: true
pinned: true
---

> [!info] 关于这个站点
> 这套模板融合了 **Quartz 风格的数字花园**（左侧目录树、右侧知识关系图谱与目录、双链与反向链接、KaTeX 公式与 Shiki 代码高亮）以及 **结构化个人学术主页**（研究方向、动态时间线、可筛选论文发表与一键复制 BibTeX、学术简历）。

## 1. 博客与思考笔记的定位区分

在日常研究与工程实践中，我将文字自然划分为两个层次：

- **博客（`src/content/blog/`）**：面向完整阅读的长文、阶段性研究总结与教程，按时间线组织并同步输出至 `/rss.xml` 与 `/index.xml`。例如 [[post-training-alignment-notes|大模型后训练与强化学习对齐笔记]]。
- **思考笔记（`src/content/notes/`）**：围绕具体概念、推导与阅读摘录的常青笔记（Digital Garden），按主题文件夹归档，并通过 `maturity` 标注成熟度：`seedling`（萌芽）、`budding`（生长）与 `evergreen`（常青）。例如 [[score-centering-derivation|策略梯度中的 Score Centering 推导]] 与 [[on-research-taste|关于科研品味与问题选择]]。

> [!tip]+ 写作小习惯（点击展开）
> 不要等到一篇笔记“完美无瑕”才发布。先把关键公式、反例或直觉作为 `seedling` 写下来，随着后续阅读再不断补充双链与修订记录——这正是数字花园区别于传统静态博客的核心价值。

## 2. 常用 Markdown 与学术写作语法

### 双向链接与高亮

支持 Obsidian 风格的 `[[slug|显示文字]]` 双向链接语法，构建期会自动提取反向链接（显示在右侧栏）并生成全局知识图谱（点击右侧图谱右上角展开）。同时支持 `==重点标记==` 语法，呈现如 ==可微分的思考轨迹== 般的荧光标注。

### 数学公式（KaTeX）

行内公式使用 `$...$`，例如 $\mathbb{E}_{x \sim p}[\nabla_\theta \log \pi_\theta(x)] = 0$；独立公式块使用 `$$...$$`，内置了 `\R`、`\E`、`\KL`、`\argmin`、`\argmax` 等常用宏：

$$
\mathcal{L}(\theta) = \E_{x \sim \mathcal{D}} \left[ -\log \pi_\theta(y \mid x) \right] + \beta \, \KL\!\left(\pi_\theta \,\|\, \pi_{\text{ref}}\right)
$$

### 代码块与 Frontmatter 模板

新建一篇思考笔记只需在 `src/content/notes/<folder>/` 下创建 `.md` 文件：

```yaml
---
title: "你的笔记标题"
description: "一句话摘要，将展示在列表与搜索预览中"
pubDate: 2026-12-08
maturity: budding      # seedling | budding | evergreen
draft: false           # true 时仅在开发模式可见，构建期自动隐藏
tags: [llm, rl]
---
```

## 3. 定制你的学术主页数据

所有结构化学术信息都集中在 `src/data/` 的六个 YAML 文件中，修改后重新构建即可生效，无需改动任何组件代码[^1]：

| 数据文件 | 对应页面区域 | 常见修改项 |
| :--- | :--- | :--- |
| `src/data/profile.yaml` | 首页 Hero 与联系方式 | 姓名、单位、简介、邮箱与社交链接 |
| `src/data/research.yaml` | 首页研究方向 | 研究主题、关键词与对应笔记标签 |
| `src/data/publications.yaml` | 首页精选与 `/publications` | 论文标题、作者、会议、PDF/Code/Note 链接与 BibTeX |
| `src/data/news.yaml` | 首页最新动态 | 论文录用、实习、报告与开源动态 |
| `src/data/experience.yaml` | `/cv` 学术简历 | 教育背景、科研经历、荣誉奖项与审稿服务 |
| `src/data/navigation.yaml` | 导航栏、页脚与友链 | 站点名称、默认深浅色模式与友情链接 |

## 4. 本地预览与静态构建

在项目根目录运行以下命令即可启动本地预览或生成纯静态产物（已针对 macOS 特殊目录路径做了兼容封装）[^2]：

```bash
# 启动本地开发服务器（默认监听 http://127.0.0.1:4321）
./scripts/npm.sh run dev

# 类型检查与静态构建（输出至 dist/，可直接部署到 Vercel / GitHub Pages）
./scripts/npm.sh run check
./scripts/npm.sh run build
```

[^1]: 论文条目中的 `links.noteSlug` 字段可以直接指向本站的某篇思考笔记，从而在「论文发表」与「个人精读/推导笔记」之间建立双向桥梁。
[^2]: 本站字体（LXGW WenKai）与 KaTeX 样式均已通过 npm 本地自托管打包，无需依赖外部 CDN 即可在离线或弱网环境下稳定渲染。
