## 1. 架构设计

```mermaid
flowchart TD
    A["前端 React 应用"] --> B["拨盘组件 (DialCanvas)"]
    A --> C["统计面板 (StatsPanel)"]
    A --> D["复盘生成器 (ReviewGenerator)"]
    B --> E["状态管理: 四扇区起止角度"]
    C --> E
    D --> F["复盘文案模板库"]
    E --> G["localStorage 持久化"]
```

纯前端单页应用，无后端服务。所有状态在 React 内管理，分配方案持久化到 localStorage。

## 2. 技术栈
- 前端：React@18 + TypeScript + tailwindcss@3 + vite
- 初始化工具：vite-init (`npm create vite@latest`)
- 拨盘渲染：纯 SVG + React 状态驱动（无第三方图表库）
- 拖拽实现：原生 Pointer Events（pointerdown/move/up），支持鼠标与触摸
- 复盘生成：基于规则与模板的本地文案引擎
- 持久化：localStorage（保存上次分配方案与预设）

## 3. 路由定义
| 路由 | 用途 |
|-------|---------|
| / | 拨盘主页（唯一页面） |

## 4. API定义
无后端，无API。

## 5. 服务端架构
无服务端。

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    ALLOCATION ||--o{ SEGMENT : contains
    ALLOCATION {
        string id
        string name
        timestamp updatedAt
    }
    SEGMENT {
        string activity
        float startHour
        float endHour
        string color
    }
```

### 6.2 数据定义语言（TypeScript类型）

```typescript
type Activity = 'sleep' | 'work' | 'play' | 'learn';

interface Segment {
  activity: Activity;
  startHour: number; // 0-24, 浮点
  endHour: number;   // 0-24, 浮点
}

interface Allocation {
  id: string;
  name: string;
  segments: Segment[]; // 长度恒为4，按顺时针顺序
  updatedAt: number;
}

interface ReviewResult {
  balanceScore: number;        // 0-100
  segmentComments: { activity: Activity; comment: string }[];
  suggestion: string;          // 格言式建议
  rawText: string;             // 拼接后的完整复盘文字
}
```

### 6.3 核心算法
- **角度↔小时转换**：`angle = (hour / 24) * 360`，原点12点钟方向，顺时针
- **拖拽约束**：每个边界节点只能在其前后相邻节点之间移动，最小步长15分钟（0.25小时）
- **复盘评分**：基于各活动占比与"理想区间"的偏离度加权计算
  - 睡眠理想 7-9h，工作 6-10h，娱乐 1-4h，学习 1-4h
  - 越偏离扣分越多，最终归一化到0-100
