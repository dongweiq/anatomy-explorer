# 代码、模型与数据的许可范围

本仓库包含多种许可。根目录 LICENSE 中的 MIT 许可适用于本项目原创前端代码、界面图形、脚本和原创文档，下表列出的数据文件及第三方材料有各自的许可。使用时请同时保留对应的署名、许可链接和修改说明。

| 路径 | 内容 | 适用许可 |
| --- | --- | --- |
| public/models/ecorche.glb | Écorché 的 meshopt GLB 原样副本 | CC BY-SA 4.0 |
| public/models/ecorche.structures.json | Écorché 上游结构目录原样副本 | CC BY-SA 4.0 |
| src/ecorche.json | 从上述目录提取的字段 | CC BY-SA 4.0 |
| public/models/anatomy-male.glb | open-anatomy-3d 0.1.0 男性模型原样副本 | CC BY 4.0 |
| public/models/anatomy-female.glb | open-anatomy-3d 0.1.0 女性模型原样副本 | CC BY 4.0 |
| src/organs.json | 从 open-anatomy-3d 0.1.0 catalog.json 筛选的结构与颜色 | CC BY 4.0 |
| src/data.ts | 混合结构分类、中文标签及其辅助代码 | 本文件整体以 CC BY-SA 4.0 分发，保留 Open Anatomy 底层资料的 CC BY 4.0 署名 |
| docs 中的上游声明、CC 许可全文，public/licenses 中的副本 | 原始署名与法律文本 | 保留各文件声明，未经本项目重新许可 |
| THIRD_PARTY_NOTICES.txt | 第三方软件的版权和许可原文 | 各段落的 MIT 或 ISC 等许可 |

## Écorché

Écorché (https://github.com/Charleeh/ecorche), CC BY-SA 4.0. Based on BodyParts3D, © The Database Center for Life Science, CC BY 4.0, and Z-Anatomy by Gauthier Kervyn, CC BY-SA 4.0.

完整上游署名及上游处理过程保留在 [ECORCHE-ATTRIBUTION.md](docs/ECORCHE-ATTRIBUTION.md)。本项目仅提取目录字段，添加中文标签和浏览分类。GLB 几何未改动，浏览器运行时设置高亮、透明度和裁切。分享改编模型或改编目录时，应遵守 CC BY-SA 4.0 的相同方式共享条件。

## Open Anatomy 3D

Anatomy: BodyParts3D © The Database Center for Life Science (CC BY 4.0); female organs: Human Reference Atlas 3D Reference Organs, HuBMAP (CC BY 4.0); female body: MakeHuman (CC0). Modified by open-anatomy-3d (https://github.com/MervinR07/open-anatomy-3d), CC BY 4.0.

完整声明保留在 [OPEN-ANATOMY-ATTRIBUTION.md](docs/OPEN-ANATOMY-ATTRIBUTION.md) 和 [OPEN-ANATOMY-MODEL-LICENSE.md](docs/OPEN-ANATOMY-MODEL-LICENSE.md)。本项目筛选了目录字段并添加中文标签与分类，GLB 几何未改动。

## 版本与校验

[PROVENANCE.json](docs/PROVENANCE.json) 记录来源、版本、许可和文件 SHA-256。发布构建验证这些文件的哈希，并确认网站包含模型和软件许可。修改数据后应同步更新清单、修改说明和署名。

上游声明中的相对链接与文件路径指向各自的原始仓库，保留原文用于追溯。本项目网页的完整许可入口是 credits.html。

## 说明文字与使用边界

本公开版本已移除早期原型中参考 OpenStax Anatomy and Physiology 2e 编写的肌肉起止点、生理功能及器官说明段落。当前仅提供模型分类和独立编写的操作提示。仓库未包含早期原型历史或部署快照。

本项目与 3DBody 无关联，也没有其授权、模型或内容库。名称和图标已改为独立设计，未进行商标注册或商标检索。模型版权链以各上游公开声明为依据，尚未获得逐项独立法律审查。开源许可不能保证数据准确、完整或满足特定用途。仅用于学习与可视化演示，不适用于诊断、治疗或临床决策。
