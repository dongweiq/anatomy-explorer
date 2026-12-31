# 人体结构探索 · Anatomy Explorer

一个开放源码的 H5 三维人体浏览工具，使用 React、TypeScript、Three.js 和 Vite。模型与目录保存在仓库中，可以自行部署为静态网站。

[在线体验](https://honghe.cool/3dbody/) · [源码](https://github.com/dongweiq/anatomy-explorer) · [网站许可页](https://honghe.cool/3dbody/credits.html)

## 本地运行

需要 Node.js 22.12+。仓库的 CI 使用 Node.js 22。

~~~sh
npm ci
npm run dev
~~~

打开终端给出的本地地址，默认端口为 5173。开发和预览服务绑定所有网卡，可在同一局域网访问。

~~~sh
npm run verify
npm run build
npm run preview
~~~

构建产物在 dist 目录。根目录部署使用 npm run build，现有主站子目录使用 npm run build:site。原有 /3dbody/ 地址保留以兼容书签，页面名称已更改。

## 功能

- 真实 WebGL 人体模型，支持鼠标与触屏旋转、平移、缩放、点选和聚焦。
- 男性与女性模型，骨骼、肌肉、内脏、循环、神经、皮肤六类系统。
- 男性骨骼肌肉模型含 634 个结构，提供骨骼、深层和浅层观察。
- 中英文搜索、结构目录、区域视角与空间标注。
- 隐藏、单独显示、透明、横断裁切、撤销和重做。
- 模型分类、英文名称发音、收藏和逐结构笔记。
- 带模型署名的 PNG 导出预览与保存。
- 桌面三栏布局，手机系统抽屉与结构详情面板。

## 许可与来源

原创前端代码采用 [MIT](LICENSE)。模型和衍生目录分别采用 CC BY-SA 4.0 或 CC BY 4.0。根目录 MIT 许可的适用范围及数据许可见 [DATA_LICENSES.md](DATA_LICENSES.md)，请勿将全部模型按 MIT 重新分发。

| 来源 | 本地文件 | 数据许可 |
| --- | --- | --- |
| [Écorché](https://github.com/Charleeh/ecorche) | ecorche.glb 及其结构目录 | CC BY-SA 4.0 |
| [Open Anatomy 3D 0.1.0](https://github.com/MervinR07/open-anatomy-3d) | anatomy-male.glb、anatomy-female.glb 及其目录 | CC BY 4.0 |

Écorché 基于 BodyParts3D © DBCLS 和 Z-Anatomy by Gauthier Kervyn。Open Anatomy 3D 基于 BodyParts3D、Human Reference Atlas / HuBMAP 和 MakeHuman。完整署名与修改说明保存在 docs 和网站的 public/licenses 中。

第三方软件版权与许可见 [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt)。依赖变更后运行 npm run notices 重新生成，构建会检查通知是否与当前安装的依赖一致。[来源清单](docs/PROVENANCE.json) 记录数据文件版本和哈希，npm run verify 检查模型、结构对应关系和许可副本。

本项目与 3DBody 无关联，使用独立名称与图标。本公开版本已移除早期原型中参考 OpenStax 教材编写的详细解剖文字，仅保留模型分类与操作提示。许可处理以各上游的公开声明为依据，不构成法律保证。

## 模型与性能

三份模型合计约 21 MB，按当前性别和系统需求加载，每份约 6–8 MB。首屏默认只加载男性骨骼肌肉模型，其他模型在需要时获取。浏览器仍需下载、解压并上传 GPU，低性能设备和慢网络会有等待。

部署时可通过 HTTPS、长期缓存和 CDN 加速模型，保留同版本文件 URL 的稳定性。后续可以添加低精度首屏模型与按部位分块加载。当前仓库没有微信小程序适配，也没有声称完成小程序包体或真机性能验证。

## 当前范围与限制

- 没有账号后端、付费课程、医学影像、经络或完整教材。
- 男性骨骼肌肉采用 Écorché。显示内脏等系统或女性人体时，切换为 Open Anatomy 3D，结构数量和细节随模型变化。
- 神经数据对外周神经的覆盖有限，部分细小结构保留英文，分类用于辅助浏览。
- 切面采用 WebGL 裁切平面，切口不补面。
- 收藏和笔记保存在当前浏览器的 localStorage，清除站点数据会丢失。
- 发音依赖浏览器与操作系统的语音支持。
- 仅用于学习与可视化演示，不适用于诊断、治疗或临床决策。

## 源码结构

- src/App.tsx 实现工作台、检索、收藏与笔记。
- src/AnatomyCanvas.tsx 实现模型加载、交互、材质、裁切与截图。
- src/data.ts 提供结构分类、中文标签和观察提示，许可见文件头。
- src/ecorche.json 与 src/organs.json 是衍生结构目录。
- public/models 保存模型及原始结构目录。
- public/licenses 和 credits.html 随静态网站发布许可。
- scripts 提供模型、来源和许可校验。

## 检查与贡献

提交更改前运行 npm run verify 和 npm run build:site。CI 会安装锁定依赖并执行相同检查。详见 [验证记录](docs/VERIFICATION.md)。问题与改进建议可通过 GitHub Issues 提交，请勿在仓库上传患者信息、凭证或个人学习笔记。
