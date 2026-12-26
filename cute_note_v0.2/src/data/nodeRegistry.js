import { NODE_TYPE_TEXT, NODE_TYPE_TASK,NODE_TYPE_TABLE,NODE_TYPE_IMAGE,
    NODE_TYPE_LINK,NODE_TYPE_THREE,NODE_TYPE_COUNTER, NODE_TYPE_REWARD,
    NODE_TYPE_FRAME,

 } from './nodeType.js'

// 每种节点：type 是 Vue Flow 的 node.type 字符串（要和 CanvasArea 的 #node-xxx 对应）
// defaults() 返回 data 初始结构；size 可选默认宽高
export const NODE_REGISTRY = {
    text: {
        type: NODE_TYPE_TEXT,
        defaults: () => ({
            content: '请输入文本',
            fontSize: 14,
            fontWeight: 400,
            color: '#e0e0e0',
            align: 'left',
            lineHeight: 1.5
        })
    },
    task: {
        type: NODE_TYPE_TASK,
        defaults: () => ({ content: '请输入文本', done: false })
    },
    table: {
        type: NODE_TYPE_TABLE,
        defaults: () => ({
        rows: 3,
        cols: 3,
        cells: Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => ''))
        }),
        size: { width: 320, height: 220 }
    },
    image: {
        type: NODE_TYPE_IMAGE,
        defaults: () => ({ src: '', alt: '', fit: 'contain' }),
        size: { width: 260, height: 200 }
    },
    link: {
        type: NODE_TYPE_LINK,
        defaults: () => ({ kind:'jump', label:'跳转', target: null }),
        size: { width: 260, height: 200 }
    },
    three: {
        type: NODE_TYPE_THREE,           // 'threeNode'
        defaults: () => ({
            modelUrl: '',                  // 留空则 ThreeNode 用内置默认模型
            autoRotate: true,
            scale: 1
        }),
        size: { width: 320, height: 280 }
    },
    counter: {
        type: NODE_TYPE_COUNTER,
        defaults: () => ({ metric: 'doneTasks', scope: 'canvas', label: '任务完成数' }),
        size: { width: 220, height: 140 }
    },
    reward: {
        type: NODE_TYPE_REWARD,
        defaults: () => ({ rewardKind: 'three', every: 5, lastAwardedAt: 0 }),
        size: { width: 220, height: 160 }
    },
    frame: {
        type: NODE_TYPE_FRAME,
        defaults: () => ({
            label: '区域',
            color: '#ff4a0a',
            opacity: 0.5,
            labelColor: '#f2f0e8'
        }),
        size: { width: 320, height: 220 }
    },
  // 以后：
  // reward: { type: 'rewardNode', defaults: () => ({ points: 0, claimed: false }) },
  // image:  { type: 'imageNode',  defaults: () => ({ src: '', alt: '' }) },
  // audio:  { type: 'audioNode',  defaults: () => ({ src: '', duration: 0 }) },
  // three:  { type: 'threeNode',  defaults: () => ({ modelUrl: '', camera: {} }) },
}

// 兼容：addNode 传 'text'/'task' 这种 key，也允许直接传 registry key
export function resolveNodeKind(kind) {
  return NODE_REGISTRY[kind] || NODE_REGISTRY.text
}