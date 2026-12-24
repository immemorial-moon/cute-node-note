<template>
  <div class="custom-node">
    <NodeResizer
      :is-visible="selected"
      color="#ff4d4f"
      :min-width="220"
      :min-height="180"
      :line-style="{ strokeWidth: 2, strokeDasharray: '4 4' }"
    />
    <div v-if="selected" class="resize-hint">缩放模式</div>

    <div class="node-inner"
    :class="{ 'node-enter-active': entering }"
    @animationend="onAnimationEnd"
    >
      <div class="node-header node-drag-handle">
        <span class="node-title">3D 节点</span>
        <div class="node-color-tag"></div>
      </div>

      <div class="node-toolbar">
        <div class="node-actions">
          <button class="action-btn">⚙</button>
          <button class="action-btn delete" @click.stop="emit('delete-node')">×</button>
        </div>
      </div>

      <!-- 行3：Three.js 画布容器 -->
      <div class="node-body three-body">
        <div ref="canvasContainer" class="three-canvas-wrap"></div>
        <div v-if="loading" class="three-loading">加载模型中…</div>
        <div v-if="loadError" class="three-error">模型加载失败</div>
      </div>

      <Handle type="target" :position="Position.Left" class="custom-handle" />
      <Handle type="source" :position="Position.Right" class="custom-handle" />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { Handle, Position } from '@vue-flow/core'
import { NodeResizer } from '@vue-flow/node-resizer'
import '@vue-flow/node-resizer/dist/style.css'

import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// Vite 的 ?url 导入：构建时会把 glb 复制到产物目录并返回最终 URL
import modelUrl from '../../../assets/models_src/maxwell_cat.glb?url'

import { useNodeEnter } from '../../../composables/useNodeEnter.js'
const props = defineProps({
  id: { type: String, required: true },
  data: { type: Object, required: true },
  selected: { type: Boolean, default: false }
})
const { entering, onAnimationEnd } = useNodeEnter(props.id)
const emit = defineEmits(['delete-node'])

// ---------- DOM 与 Three.js 实例引用 ----------
const canvasContainer = ref(null)
const loading = ref(true)
const loadError = ref(false)

let scene, camera, renderer, model, animationId
let resizeObserver = null

// 模型初始尺寸校准参数（在 onMounted 中计算）
let fitScale = 1
let baseY = 0

// ---------- 初始化 Three.js ----------
function initThree() {
  const el = canvasContainer.value
  const width = el.clientWidth || 200
  const height = el.clientHeight || 150

  // 场景：背景透明通过 renderer.setClearAlpha(0) 实现
  scene = new THREE.Scene()

  // 相机：透视相机，aspect 初始值随后由 ResizeObserver 修正
  camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000)
  camera.position.set(0, 1.5, 4)
  camera.lookAt(0, 0.5, 0)

  // 渲染器
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setSize(width, height)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  // 背景透明关键：alpha: true + setClearAlpha(0)
  renderer.setClearAlpha(0)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  el.appendChild(renderer.domElement)

  // 灯光：环境光 + 平行光（初学者务必注意，没有灯光模型会看不见）[citation:4][citation:10]
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.8)
  scene.add(ambientLight)

  const dirLight = new THREE.DirectionalLight(0xffffff, 2)
  dirLight.position.set(3, 5, 4)
  scene.add(dirLight)

  // 可选的辅助光，让暗部细节更清楚
  const backLight = new THREE.DirectionalLight(0xffffff, 0.6)
  backLight.position.set(-3, 1, -2)
  scene.add(backLight)
}

// ---------- 加载 GLB ----------
function loadModel() {
  const loader = new GLTFLoader()

  loader.load(
    modelUrl,
    (gltf) => {
      model = gltf.scene

      // 自动适配模型尺寸：很多 Blender 导出的模型单位巨大或极小，直接渲染可能“看不见”[citation:4][citation:10]
      const box = new THREE.Box3().setFromObject(model)
      const size = box.getSize(new THREE.Vector3())
      const center = box.getCenter(new THREE.Vector3())
      const maxSide = Math.max(size.x, size.y, size.z) || 1

      // 把模型最大边缩放到约 1.8 个单位，适配相机视野
      fitScale = 1.8 / maxSide
      model.scale.setScalar(fitScale)

      // 把模型中心移到原点附近（Y 轴保留一半高度，让模型“站在”画面中间）
      model.position.sub(center.multiplyScalar(fitScale))
      baseY = size.y * fitScale * 0.5
      model.position.y += baseY

      scene.add(model)
      loading.value = false
    },
    undefined,
    (err) => {
      console.error('GLB 加载失败：', err)
      loading.value = false
      loadError.value = true
    }
  )
}

// ---------- 动画循环：绕 Y 轴缓慢旋转 ----------
function animate() {
  animationId = requestAnimationFrame(animate)

  if (model) {
    // 每帧旋转 0.005 弧度，约 0.29 度/帧；60fps 下约 17 度/秒，足够缓慢
    model.rotation.y += 0.005
  }

  renderer.render(scene, camera)
}

// ---------- 尺寸自适应（NodeResizer 拖动时触发） ----------
function setupResizeObserver() {
  const el = canvasContainer.value
  if (!el) return

  resizeObserver = new ResizeObserver(() => {
    if (!renderer || !camera) return

    const w = el.clientWidth
    const h = el.clientHeight
    // 极小尺寸保护：避免 aspect 为 0 或负数导致渲染异常
    if (w === 0 || h === 0) return

    camera.aspect = w / h
    camera.updateProjectionMatrix()   // 修改 aspect 后必须调用此方法，否则画面比例不对[citation:14]
    renderer.setSize(w, h)
  })

  resizeObserver.observe(el)
}

// ---------- 资源释放 ----------
function disposeThree() {
  // 1. 取消动画循环
  if (animationId) {
    cancelAnimationFrame(animationId)
    animationId = null
  }

  // 2. 断开 ResizeObserver
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }

  // 3. 释放模型中的 geometry / material / texture
  //    注意：Three.js 的 GC 管不到 GPU 显存，必须手动 dispose[citation:5]
  if (model) {
    model.traverse((child) => {
      if (child.isMesh) {
        child.geometry?.dispose()

        const materials = Array.isArray(child.material)
          ? child.material
          : [child.material]

        materials.forEach((mat) => {
          // 释放材质上的所有贴图
          Object.keys(mat).forEach((key) => {
            const val = mat[key]
            if (val && val.isTexture) {
              val.dispose()
            }
          })
          mat.dispose()
        })
      }
    })
    scene.remove(model)
    model = null
  }

  // 4. 释放渲染器并移除 canvas DOM
  if (renderer) {
    renderer.dispose()
    if (renderer.domElement.parentNode) {
      renderer.domElement.parentNode.removeChild(renderer.domElement)
    }
    renderer = null
  }

  scene = null
  camera = null
}

// ---------- 生命周期 ----------
onMounted(() => {
  initThree()
  loadModel()
  setupResizeObserver()
  animate()
})

onBeforeUnmount(() => {
  disposeThree()
})
</script>

<style scoped>
/* ===== 与现有节点保持一致的外壳结构 ===== */
.custom-node {
  width: 100%;
  height: 100%;
  position: relative;
  display: flex;
}

.node-inner {
  margin: 8px;
  background-color: #2b2b2b;
  color: #e0e0e0;
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
  box-sizing: border-box;
  border: 1px solid #444;
  font-size: 13px;
  font-family: sans-serif;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  flex: 1;
}

.node-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 10px;
  background-color: #960057;
  border-bottom: 1px solid #111;
}

.node-toolbar {
  display: flex;
  justify-content: flex-end;
  padding: 4px 8px;
  background-color: #252525;
  border-bottom: 1px solid #111;
}

.action-btn {
  background: transparent;
  border: none;
  color: #888;
  cursor: pointer;
  padding: 2px 6px;
  font-size: 14px;
}
.action-btn:hover { color: #fff; }
.action-btn.delete:hover { color: #ff5555; }

/* ===== 3D 画布区域 ===== */
.node-body.three-body {
  padding: 0;
  flex: 1;
  min-height: 0;
  position: relative;
  overflow: hidden;
  background: #1a1a1a;
}

.three-canvas-wrap {
    background-color: #d3d3d3;
  width: 100%;
  height: 100%;
  /* canvas 由 Three.js 动态插入，这里只需保证容器有确定尺寸 */
}

.three-canvas-wrap canvas {
  display: block;
  width: 100% !important;
  height: 100% !important;
}

.three-loading,
.three-error {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: #aaa;
  pointer-events: none;
  background: rgba(26, 26, 26, 0.7);
}

.three-error {
  color: #ff5555;
}

/* ===== Handle 与 Resize 提示（沿用现有风格） ===== */
:deep(.custom-handle) {
  width: 10px;
  height: 10px;
  background-color: #888;
  border: 2px solid #1e1e1e;
  z-index: 10;
}
:deep(.custom-handle:hover) {
  background-color: #007acc;
  width: 12px;
  height: 12px;
}

.resize-hint {
  position: absolute;
  top: -24px;
  right: 0;
  font-size: 12px;
  color: #ff4d4f;
  border: 1px solid #ff4d4f;
  background: rgba(0, 0, 0, 0);
  padding: 2px 6px;
  pointer-events: none;
  z-index: 10;
}
</style>