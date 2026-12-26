<!--界面样式设定-->
<template>
    <main 
    class="canvas-area" 
    :class="{ 'picking-target': store.pickingTargetFor }" 
    ref="canvasRef"
    @mousedown="onCanvasMouseDown"
    @mousemove="onCanvasMouseMove"
    @mouseup="onCanvasMouseUp"
    >
      <div v-if="store.jumpReturn" class="jump-float-bar">
        <button class="jump-back-btn" @click="store.jumpBack()">↩ 返回上一跳</button>
      </div>
      <VueFlow 
        v-model:nodes="store.nodes" 
        v-model:edges="store.edges"
        :default-viewport="{ zoom: 1 }"
        :min-zoom="0.2"
        :max-zoom="4"
        :zoom-on-double-click="false"
        :pan-on-drag="!store.frameMode"
        @connect="onConnect"
        @nodes-change="onNodesChange"
        @node-click="onNodeClick"
        @node-drag="onNodeDrag"
        @node-drag-stop="onNodeDragStop"
        @pane-click="onPaneClick"
        @edge-click="onEdgeClick"
      >
        <Background pattern-color="#4E4E4E" :gap="20" />

        <template #node-textNode="nodeprops">
          <TextNode 
            :id="nodeprops.id"
            :data="nodeprops.data"
            :selected="nodeprops.selected"
            @update-content="(newContent) => updateNodeContent(nodeprops.id,newContent)"
            @toggle-done="() => toggleDone(nodeprops.id)"
            @delete-node="() => deleteNode(nodeprops.id)"
            
          />
        </template>
        <template #node-taskNode="nodeprops">
          <TaskNode 
            :id="nodeprops.id"
            :data="nodeprops.data"
            :selected="nodeprops.selected"
            @update-content="(newContent) => updateNodeContent(nodeprops.id,newContent)" 
            @toggle-done="() => toggleDone(nodeprops.id)"
            @delete-node="() => deleteNode(nodeprops.id)"
            />
        </template>
        <template #node-tableNode="nodeprops">
          <TableNode
            :id="nodeprops.id"
            :data="nodeprops.data"
            :selected="nodeprops.selected"
            @update-content="(v) => updateNodeContent(nodeprops.id, v)"
            @update-table="(payload) => updateTable(nodeprops.id, payload)"
            @delete-node="() => deleteNode(nodeprops.id)"
            @update-cell="({ r, c, value }) => store.updateTableCell(nodeprops.id, r, c, value)"
          />
        </template>
        <template #node-linkNode="nodeprops">
          <LinkNode
            :id="nodeprops.id"
            :data="nodeprops.data"
            :selected="nodeprops.selected"
            @jump="({ target, fromNodeId }) => store.jumpTo(target, fromNodeId)"
            @delete-node="() => store.deleteNode(nodeprops.id)"
          />
        </template>
        <template #node-threeNode="nodeprops">
          <ThreeNode
            :id="nodeprops.id"
            :data="nodeprops.data"
            :selected="nodeprops.selected"
            @update-data="(patch) => store.patchNodeData(nodeprops.id, patch)"
            @delete-node="() => store.deleteNode(nodeprops.id)"
          />
        </template>
        <template #node-imageNode="nodeprops">
          <ImageNode
            :id="nodeprops.id"
            :data="nodeprops.data"
            :selected="nodeprops.selected"
            @patch-data="(patch) => store.patchNodeData(nodeprops.id, patch)"
            @delete-node="() => store.deleteNode(nodeprops.id)"
          />
        </template>
        <template #node-rewardNode="nodeprops">
          <RewardNode
            :id="nodeprops.id"
            :data="nodeprops.data"
            :selected="nodeprops.selected"
            @patch-data="(patch) => store.patchNodeData(nodeprops.id, patch)"
            @delete-node="() => store.deleteNode(nodeprops.id)"
            @spawn-reward="({ rewardKind }) => spawnRewardNear(nodeprops.id, rewardKind)"
          />
        </template>
        <template #node-counterNode="nodeprops">
          <CounterNode
            :id="nodeprops.id"
            :data="nodeprops.data"
            :selected="nodeprops.selected"
            @delete-node="() => store.deleteNode(nodeprops.id)"
          />
        </template>
        <template #node-frameNode="nodeprops">
          <FrameNode
            :id="nodeprops.id"
            :data="nodeprops.data"
            :selected="nodeprops.selected"
          />
        </template>
      </VueFlow>
      <!-- 对齐辅助线层：在 VueFlow 之后，屏幕空间叠加 -->
        <svg v-if="snapLines.length" class="snap-overlay">
          <line
            v-for="(l, i) in snapLines"
            :key="i"
            :x1="l.orientation === 'v' ? flowToScreen(l.pos, 'v') : 0"
            :y1="l.orientation === 'h' ? flowToScreen(l.pos, 'h') : 0"
            :x2="l.orientation === 'v' ? flowToScreen(l.pos, 'v') : 99999"
            :y2="l.orientation === 'h' ? flowToScreen(l.pos, 'h') : 99999"
            stroke="#ff4a0a"
            stroke-width="1.5"
            stroke-dasharray="6 4"
          />
        </svg>

        <!-- 框选预览层 -->
        <div
          v-if="drawRectFlow"
          class="frame-draw-preview"
          :style="{
            left: (viewport.x + drawRectFlow.x * viewport.zoom) + 'px',
            top: (viewport.y + drawRectFlow.y * viewport.zoom) + 'px',
            width: (drawRectFlow.width * viewport.zoom) + 'px',
            height: (drawRectFlow.height * viewport.zoom) + 'px'
          }"
        ></div>
    </main>
</template>

<!--前端脚本/交互逻辑-->
<script setup>
import { ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue';
//导入VueFlow核心和样式
import { VueFlow,Handle,Position, useVueFlow } from '@vue-flow/core';
const { addEdges,getEdges,getNodes,applyNodeChanges,addNodes } = useVueFlow()
import { Background } from '@vue-flow/background'
//导入其他文件
import {NODE_TYPE_TEXT,NODE_TYPE_TASK,NODE_TYPE_TABLE,
   NODE_TYPE_IMAGE, NODE_TYPE_FRAME
} from '../../data/nodeType.js'
import { loadState, saveState } from '../../data/storage.js'
import { useNoteStore } from '../../stores/noteStore.js'
import { storeToRefs } from 'pinia'
import FrameNode from '../nodes/FrameNode.vue'

const store = useNoteStore()
const { nodes, edges } = storeToRefs(store)
const { screenToFlowCoordinate, viewport, dimensions } = useVueFlow()
// 画布容器的 DOM 引用
const canvasRef = ref(null)


//引入样式
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'
import TextNode from '../nodes/TextNode.vue';
import TaskNode from '../nodes/TaskNode.vue';
import TableNode from '../nodes/TableNode.vue';
import LinkNode from '../nodes/LinkNode.vue';
import ThreeNode from '../nodes/game/ThreeNode.vue'
import ImageNode from '../nodes/ImageNode.vue'
import CounterNode from '../nodes/CounterNode.vue'
import RewardNode from '../nodes/RewardNode.vue'
/*
//初始节点(测试)
const primaryTextNode = 
  {
    id:'node_1',
    type: NODE_TYPE_TEXT,
    position:{x:100,y:100},
    data:{ 
      content:"这是一个初始化文本节点"
    }
  }
const primaryTaskNode = 
  {
    id:'node_2',
    type: NODE_TYPE_TASK,
    position:{x:200,y:200},
    data:{ 
      content:"这是一个初始化任务节点",
      done: true,
    }
  }
*/
/*
//加载数据
const saved = loadState()
*/
/*
//定义nodes和edges两个数组(三元运算完成初始化)
const nodes = ref(
  saved && Array.isArray(saved.nodes) && saved.nodes.length>0
    ?saved.nodes    
    :[primaryTextNode, primaryTaskNode]
  )
const edges = ref(
  saved && Array.isArray(saved.edges) ? saved.edges : []
  )
*/




  /*
nodes.value.push(primaryTextNode)
nodes.value.push(primaryTaskNode)
*/

//更新函数
function updateNodeContent(id,content){
  const node = nodes.value.find(n => n.id === id)
  if (node) node.data.content = content
  console.log('收到', id, content)
}

function toggleDone(id){
  const node = getNodes.value.find(n => n.id === id)
  if (node){
   node.data.done = !node.data.done
   console.log('收到', id, node.data.done)
  }else{
    console.log('节点查找报错')
  }
}

function onConnect(connection) {
  // 先检查是否已经有相同的连线，防止重复
  const exists = edges.value.some(e => 
    e.source === connection.source && 
    e.target === connection.target
  )
  if (exists) return

  edges.value.push({
    id: `edge_${crypto.randomUUID()}`,
    source: connection.source,
    target: connection.target
  })
}

/*
function onNodesChange(changes){
  //console.log('nodes change:',JSON.stringify(changes,null,2))
  //applyNodeChanges(changes)
  changes.forEach(change =>{
    if (change.type === 'position' && change.position){
      const node = nodes.value.find(n => n.id === change.id)
      if (node){
        node.position = change.position
      }
    }
  })
}
*/
/*
function addNodeBtn(type){
  const offset = nodes.value.length * 40;
  const newNode = {
    id: `node_${crypto.randomUUID()}`,
    position: { x: 100 + offset, y: 100 + offset },
    type: type === 'task' ? NODE_TYPE_TASK : NODE_TYPE_TEXT,
    data:{ 
      content:"请输入文本",
      ...(type === 'task' ? { done: false } : {})
    }
  }
  //addNodes([newNode])
  nodes.value.push(newNode)
}
*/
function deleteNode(id) {
  console.log('--- 开始删除节点 ---', id)
  console.log('删除前的边:', JSON.parse(JSON.stringify(edges.value)))
  
  nodes.value = nodes.value.filter(n => n.id !== id)
  edges.value = edges.value.filter(e => e.source !== id && e.target !== id)
  
  console.log('删除后的边:', JSON.parse(JSON.stringify(edges.value)))
}


let dimTimer = null
function onNodesChange(changes) {
  let dirty = false
  for (const change of changes) {
    if (change.type === 'position' && change.position && change.dragging === false) {
      const node = nodes.value.find(n => n.id === change.id)
      if (node) {
        node.position = change.position
        dirty = true
      }
    }
    if (change.type === 'dimensions' && change.dimensions && !change.dragging) {
      const node = nodes.value.find(n => n.id === change.id)
      if (node) {
        node.width = change.dimensions.width
        node.height = change.dimensions.height
        dirty = true
      }
    }
  }
  if (dirty) store.triggerSave()
}

function onNodeClick(event) {
  if (store.pickingTargetFor) {
    if (event.node.id !== store.pickingTargetFor) {
      store.pickTargetNode(event.node.id)
    }
    return
  }
  if (event.node.type === 'frameNode') {
    store.selectFrame(event.node.id)
    return
  }
  store.selectedNodeId = event.node.id
  store.clearEdgeSelection()
  store.clearFrameSelection()
}
function onPaneClick() {
  store.selectedNodeId = null
  store.clearEdgeSelection()
  store.clearFrameSelection()
}

function getViewportCenterFlowPos() {
  
  const el = canvasRef.value
  if (!el) {
    // 兜底：容器还没挂载，用 dimensions 中心（不带偏移，可能略偏）
    const w = dimensions.value?.width ?? 0
    const h = dimensions.value?.height ?? 0
    return screenToFlowCoordinate({ x: w / 2, y: h / 2 })
  }
  const rect = el.getBoundingClientRect()
  console.log('rect:', rect.left, rect.top, rect.width, rect.height)

  // 方案 A：视口坐标（新版本）
  const posA = screenToFlowCoordinate({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
  console.log('posA (加 left/top):', posA)

  // 方案 B：容器内坐标（老版本）
  const posB = screenToFlowCoordinate({ x: rect.width / 2, y: rect.height / 2 })
  console.log('posB (不加 left/top):', posB)
  // 视口坐标系下的容器中心
  const centerScreen = {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2
  }
  return posA
}

function spawnRewardNear(rewardNodeId, kind) {
  const src = store.findNodeById(rewardNodeId)
  const pos = src
    ? { x: src.position.x + 300, y: src.position.y + 40 }
    : null
  store.addNode(kind, pos)   // kind='three' → resolveNodeKind('three')
}

function onEdgeClick(event) {
  store.selectEdge(event.edge.id)
}

onMounted(() => {
  store.registerCenterProvider(getViewportCenterFlowPos)
})
onBeforeUnmount(() => {
  store.unregisterCenterProvider()
})

const { fitView } = useVueFlow()
function waitForNode(id, cb, tries = 40) {
  const found = getNodes.value?.some(n => n.id === id)
  if (found) return cb()
  if (tries <= 0) { console.warn('[focus] node never appeared', id); return }
  setTimeout(() => waitForNode(id, cb, tries - 1), 50)
}

watch(
  [() => store.activeCanvasId, () => store.pendingFocusNodeId],
  async ([cid, nid]) => {
    console.log('[focusWatch] canvasId =', cid, 'nodeId =', nid)
    if (!nid) return
    await nextTick()
    waitForNode(nid, () => {
      console.log('[focusWatch] fitView to', nid)
      fitView({ nodes: [nid], duration: 300, padding: 0.3 })
      store.pendingFocusNodeId = null
    })
  }
)


const KEYMAP = {
  undo: { key: 'z', shift: false },
  redo: { key: 'z', shift: true },
  redoAlt: { key: 'y', shift: false }
}

function onKeydown(e) {
  const tag = e.target?.tagName
  if (tag === 'TEXTAREA' || tag === 'INPUT' || e.target?.isContentEditable) return
  const ctrl = e.ctrlKey || e.metaKey
  if (!ctrl) return
  if (e.key.toLowerCase() === 'z') {
    e.preventDefault()
    if (e.shiftKey) store.redo()
    else store.undo()
  } else if (e.key.toLowerCase() === 'y') {
    e.preventDefault()
    store.redo()
  }
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
// ===== 对齐吸附 =====
const snapLines = ref([])
const SNAP_THRESHOLD = 5

function getNodeSize(n) {
  return {
    w: n.width || n.dimensions?.width || 0,
    h: n.height || n.dimensions?.height || 0
  }
}

function computeSnapPreview(dragged) {
  if (!store.snapEnabled) return null
  const { w, h } = getNodeSize(dragged)
  const x = dragged.position.x
  const y = dragged.position.y
  const myV = [x, x + w / 2, x + w]
  const myH = [y, y + h / 2, y + h]

  let dx = 0, dy = 0
  let bestDx = Infinity, bestDy = Infinity
  const lines = []

  for (const n of store.nodes) {
    if (n.id === dragged.id) continue
    if (n.type === NODE_TYPE_FRAME) continue
    const ns = getNodeSize(n)
    const nx = n.position.x, ny = n.position.y
    const theirV = [nx, nx + ns.w / 2, nx + ns.w]
    const theirH = [ny, ny + ns.h / 2, ny + ns.h]

    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        const ddx = theirV[j] - myV[i]
        if (Math.abs(ddx) <= SNAP_THRESHOLD && Math.abs(ddx) < Math.abs(bestDx)) {
          bestDx = ddx; dx = ddx
          lines.push({ orientation: 'v', pos: theirV[j] })
        }
        const ddy = theirH[j] - myH[i]
        if (Math.abs(ddy) <= SNAP_THRESHOLD && Math.abs(ddy) < Math.abs(bestDy)) {
          bestDy = ddy; dy = ddy
          lines.push({ orientation: 'h', pos: theirH[j] })
        }
      }
    }
  }

  const uniq = []
  const seen = new Set()
  for (const l of lines) {
    const k = `${l.orientation}:${l.pos}`
    if (!seen.has(k)) { seen.add(k); uniq.push(l) }
  }
  if (bestDx === Infinity && bestDy === Infinity) return null
  return { x: x + dx, y: y + dy, lines: uniq }
}



function onNodeDrag(event) {
  if (!store.snapEnabled) return
  // 只计算辅助线，不改 position
  const snapped = computeSnapPreview(event.node)
  snapLines.value = snapped?.lines || []
}

function onNodeDragStop(event) {
  const snapped = computeSnapPreview(event.node)
  snapLines.value = []
  if (store.snapEnabled && snapped) {
    event.node.position.x = snapped.x
    event.node.position.y = snapped.y
  }
  store.triggerSave()
}

// ===== 框选区域 =====
const drawRectFlow = ref(null)
let drawStart = null

function onCanvasMouseDown(e) {
  if (!store.frameMode || e.button !== 0) return
  if (e.target.closest('.vue-flow__node') || e.target.closest('.vue-flow__edge')) return
  e.stopPropagation()
  e.preventDefault()
  drawStart = screenToFlowCoordinate({ x: e.clientX, y: e.clientY })
  drawRectFlow.value = { x: drawStart.x, y: drawStart.y, width: 0, height: 0 }
}

function onCanvasMouseMove(e) {
  if (!drawStart) return
  const cur = screenToFlowCoordinate({ x: e.clientX, y: e.clientY })
  const x = Math.min(drawStart.x, cur.x)
  const y = Math.min(drawStart.y, cur.y)
  drawRectFlow.value = {
    x, y,
    width: Math.abs(cur.x - drawStart.x),
    height: Math.abs(cur.y - drawStart.y)
  }
}

function onCanvasMouseUp() {
  if (!drawStart) return
  const r = drawRectFlow.value
  drawStart = null
  drawRectFlow.value = null
  if (!r || r.width < 20 || r.height < 20) return

  const node = {
    id: `frame_${crypto.randomUUID()}`,
    type: 'frameNode',
    position: { x: r.x, y: r.y },
    width: r.width,
    height: r.height,
    zIndex: -1,
    data: { label: '区域', color: '#ff4a0a', opacity: 0.5, labelColor: '#f2f0e8' }
  }
  store.nodes.push(node)
  store.selectFrame(node.id)
  store.setFrameMode(false)
}
function flowToScreen(pos, orientation) {
  const z = viewport.value.zoom || 1
  const vx = viewport.value.x
  const vy = viewport.value.y
  // flow 坐标 -> 屏幕坐标（相对 canvas-area）
  const screenX = vx + pos * z
  const screenY = vy + pos * z
  return orientation === 'v' ? screenX : screenY
}
</script>

<!--类样式-->
<style>
html,body{
  margin: 0;
  padding: 0;
  width:100%;
  height: 100%;
  overflow: hidden;
  background-color: brown;
}
/*画布容器样式*/
#app {
  width: 100%;
  height: 100%;
}

.app-root {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
}
.toolbar{
  height: 48px;
  flex-shrink:0;
  background: #e0e0e0;
  width: 100%;
}

.canvas-area {
  flex: 1; 
  min-width: 0;
  position: relative;
  background-color: #f5f5f5; /* 浅灰白底 */
}

.vue-flow {
   width: 100%; height: 100%; 
   }

.jump-float-bar {
  position: absolute;
  right: 16px;
  bottom: 16px;
  z-index: 20;
  pointer-events: none;
}
.jump-back-btn {
  pointer-events: auto;
  background: #1f5f8b;
  color: #fff;
  border: 1px solid #2d7fb8;
  border-radius: 6px;
  padding: 8px 14px;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(0,0,0,.4);
}
.jump-back-btn:hover { background: #2d7fb8; }

.picking-target { cursor: crosshair; }
.snap-overlay {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 5;
  transform-origin: 0 0;
}
.frame-draw-preview {
  position: absolute;
  background: rgba(255, 74, 10, 0.18);
  border: 1px dashed #ff4a0a;
  box-sizing: border-box;
  pointer-events: none;
  z-index: 6;
}
</style>