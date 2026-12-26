<template>
    <div class="Topbar">
        <div class="line1">
            <CuteWolfIcon></CuteWolfIcon>
            Cute-Note
            <button
              class="icon-btn undo-btn"
              :disabled="!store.canUndo"
              @click="store.undo"
              title="撤销 (Ctrl+Z)"
            >↶</button>
            <button
              class="icon-btn redo-btn"
              :disabled="!store.canRedo"
              @click="store.redo"
              title="重做 (Ctrl+Shift+Z)"
            >↷</button>        </div>
        <div class="line2">
            <button class="default-btn" 
            @click="activeMenu = 'file'" 
            :class="{ active: activeMenu === 'file' }"
            >文件</button>
            <button class="default-btn" 
            @click="activeMenu = 'start'"
            :class="{ active: activeMenu === 'start' }"
            >开始</button>
            <button class="default-btn" 
            @click="activeMenu = 'insert'"
            :class="{ active: activeMenu === 'insert' }"
            >插入</button>
            <button class="default-btn" 
            @click="activeMenu = 'tool'"
            :class="{ active: activeMenu === 'tool' }"
            >工具</button>
             <button class="default-btn" 
            @click="activeMenu = 'user'"
            :class="{ active: activeMenu === 'user' }"
            >用户</button>
            <button class="default-btn" 
            @click="activeMenu = 'setting'"
            :class="{ active: activeMenu === 'setting' }"
            >设置</button>
        </div>
        <div class="line3">
            <div v-if="activeMenu === 'file'" class="menu-row">
              <button class="default-btn" @click="exportData">另存为 / 导出笔记库 (.json)</button>
              <input
                type="file"
                accept=".json"
                ref="fileInput"
                style="display: none"
                @change="importData"
              />
              <button class="default-btn" @click="fileInput?.click()">导入笔记库</button>
              </div>
            <div v-if="activeMenu === 'start'">
                <!--这里放工具-->
                <button class="default-btn" @click="store.addNodeAtViewportCenter('text')">新建文本节点</button>
                <button class="default-btn" @click="store.addNodeAtViewportCenter('task')">新建任务节点</button>
                <button class="default-btn" @click="store.addNodeAtViewportCenter('link')">新建超连接节点</button>
            </div>
            <div v-if="activeMenu === 'insert'">
                <button class="default-btn" @click="store.addNodeAtViewportCenter('table')">插入表格节点</button>
                <button class="default-btn" @click="store.addNodeAtViewportCenter('image')">插入图片节点</button>
            </div>
             <div v-if="activeMenu === 'tool'">
                <div v-if="activeMenu === 'tool'">
                  <label class="tool-check">
                    <input type="checkbox"
                      :checked="store.snapEnabled"
                      @change="store.setSnapEnabled($event.target.checked)" />
                    对齐吸附
                  </label>
                  <button class="default-btn"
                    :class="{ active: store.frameMode }"
                    @click="store.toggleFrameMode()">
                    {{ store.frameMode ? '退出框选模式' : '框选新建区域' }}
                  </button>
                </div>
            </div>
            <div v-if="activeMenu === 'user'">
                <button class="default-btn" @click="store.addNodeAtViewportCenter('counter')">新建计数器节点</button>
                <button class="default-btn" @click="store.addNodeAtViewportCenter('reward')">新建奖励计数节点</button>
                <button class="default-btn" @click="store.addNodeAtViewportCenter('three')">插入 3D 模型节点</button>
            </div>
            <div v-if="activeMenu === 'setting'">
                
            </div>
        </div>
  </div>
</template>

<script setup>
import CuteWolfIcon from '../icons/cute-note-icons/svg/CuteWolf.svg'
import { ref } from 'vue'
import { useNoteStore } from '../../stores/noteStore.js'
import { buildExportFileName } from '../../utils/fileName.js'

const activeMenu = ref('start')
const store = useNoteStore()
const fileInput = ref(null)

// 导出 / 另存为：生成带时间戳文件名并下载
async function exportData() {
  const payload = JSON.parse(JSON.stringify({
    version: 1,
    exportedAt: Date.now(),
    items: store.items,
    canvases: store.canvases
  }))
  const name = buildExportFileName()
  const text = JSON.stringify(payload, null, 2)

  // 优先：真正的“另存为”对话框（Chromium）
  if (window.showSaveFilePicker) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: name,
        types: [{ description: 'JSON 文件', accept: { 'application/json': ['.json'] } }]
      })
      const writable = await handle.createWritable()
      await writable.write(text)
      await writable.close()
      return
    } catch (err) {
      if (err.name === 'AbortError') return // 用户取消，不报错
      console.warn('showSaveFilePicker 失败，回退下载', err)
    }
  }

  // 回退：普通下载（Firefox/Safari 或不支持时）
  const blob = new Blob([text], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

// 导入：确认 → 读取 → 校验 → 交给 store.importState
function importData(event) {
  const file = event.target.files?.[0]
  if (!file) return

  store.showConfirm('覆盖警告', '导入将覆盖当前所有笔记，确定继续吗？', () => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result)
        // 校验：必须是本软件导出的结构
        if (!parsed || !parsed.items || !parsed.canvases) {
          alert('导入失败：文件格式不正确，必须是本软件导出的 JSON。')
          return
        }
        // 关键：走 store action，而不是直接赋值 store.items = ...
        store.importState({ items: parsed.items, canvases: parsed.canvases })
        alert('笔记库导入成功！')
      } catch (err) {
        console.error(err)
        alert('解析失败，文件可能已损坏。')
      } finally {
        event.target.value = '' // 允许重复选同一文件
      }
    }
    reader.readAsText(file, 'utf-8')
  })
}
</script>

<style scoped>
.Topbar {
    width: 100%;
    height: 120px;
    background-color: #2b2b2b;
    color: #fff;
    border-bottom: 3px solid #D8D8D8;
    flex-direction: column;
    flex-shrink: 0;
}
.line1, .line2, .line3 {
  height: 40px;
  display: flex;
  align-items: center;
  padding: 0 16px;
}
.line2 {
  background-color: #222;
  border-bottom: 1px solid #444;
}
.line3{
    background-color: #4E4E4E;
    border-bottom: 1px solid #444;
    border-radius: 5px;
}


.default-btn {
  background: transparent;
  color: #ccc;
  border: none;
  padding: 4px 12px;
  cursor: pointer;
}
.default-btn:hover {
  background: #444;
}
.default-btn.active {
  background: #555;
  color: #c6dff0;
  border-bottom: 2px solid #007acc;
}
.icon-btn.undo-btn,
.icon-btn.redo-btn {
  width: 30px;
  height: 30px;
  background: #0a0a0a;
  color: #f2f0e8;
  border: 1px solid #f2f0e8;
  border-radius: 0;
  font-size: 15px;
  font-weight: 700;
  font-family: 'JetBrains Mono', 'IBM Plex Mono', monospace;
  line-height: 1;
  transition: background-color 120ms ease, color 120ms ease, transform 120ms ease;
}
.icon-btn.undo-btn:hover:not(:disabled),
.icon-btn.redo-btn:hover:not(:disabled) {
  background: #9b9b9b;
  color: #0a0a0a;
  border-color: #0a0a0a;
  transform: translateY(-1px);
}
.icon-btn.undo-btn:active:not(:disabled),
.icon-btn.redo-btn:active:not(:disabled) {
  transform: translateY(0);
}
.icon-btn.undo-btn:disabled,
.icon-btn.redo-btn:disabled {
  background: #0a0a0a;
  color: #3a3a3a;
  border-color: #3a3a3a;
  cursor: not-allowed;
  opacity: 1;
}

.tool-check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #ccc;
  font-size: 13px;
  padding: 4px 12px;
  cursor: pointer;
}
</style>