# 人生拨盘 · Horologium Vitae

将一日二十四时化为星象罗盘，拖动金点分配日常活动，落笔成文，自见今日之得失。

## 功能

- **天文罗盘拨盘** — SVG 星象罗盘，拖拽金色边界节点分配活动时长，支持直接输入数字，15 分钟粒度吸附
- **动态活动** — 可在设置中增删改名改色调序，2~8 个活动自由组合
- **日复盘** — 一键生成平衡度评分 + 各活动点评，三种风格（哲思/吐槽/极简），自动对比昨日，连续偏离检测
- **导出图片** — 将复盘渲染为拨盘卡片 PNG，一键下载
- **历程追踪** — 近七日折线图、近五周热力图、近期快照列表，localStorage 持久化
- **智能提醒** — 时段切换浏览器通知，连续偏离警告
- **节奏预设** — 4 套内置方案 + 自定义保存
- **响应式** — 手机/平板/桌面适配，触摸拖拽支持

## 技术栈

React 19 · TypeScript · Zustand · Tailwind CSS · Vite · Lucide Icons · Playwright

## 本地运行

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # 生产构建
npm run check    # 类型检查
```

## 项目结构

```
src/
├── components/
│   ├── dial/          # DialCanvas, DialHandles, DialSectors, DialTicks, DialOverlay
│   ├── StatsPanel     # 活动统计 + 可编辑时长
│   ├── ReviewCard     # 复盘生成 + 风格切换 + 导出
│   ├── PresetBar      # 预设方案 + 自定义保存
│   ├── HistoryView    # 周折线图 + 月热力图 + 快照列表
│   └── SettingsPanel  # 活动编辑器 + 通知 + 复盘风格
├── hooks/             # useNow, useReminders
├── lib/               # 拨盘几何、活动配置、复盘引擎、历史存储、图标、导出
├── store/             # Zustand 全局状态
├── pages/             # Home 页（Tab 布局）
└── types.ts           # 核心类型定义
```

## License

MIT