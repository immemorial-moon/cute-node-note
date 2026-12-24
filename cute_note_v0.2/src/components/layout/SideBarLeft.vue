<!-- components/layout/SideBarLeft.vue -->
<template>
  <div class="sidebar-left" :class="{ 'is-collapsed': isCollapsed }">
    <!-- 极窄状态栏 -->
    <div class="sidebar-icon-bar">
      <button class="icon-btn toggle-btn" @click="isCollapsed = !isCollapsed">
        {{ isCollapsed ? '▶' : '◀' }}
      </button>
      <button class="icon-btn" @click="store.addTreeItem('note')">+</button>
      <div class="icon-btn active">
        <NoteIcon class="my-icon" />
      </div>
    </div>

    <!-- 展开的目录树 -->
    <div class="sidebar-tree-area" v-show="!isCollapsed">
      
      <div class="sidebar-header">笔记目录</div>
      <!-- 添加收起按钮 -->
      <!--<button class="collapse-sidebar-btn" @click="$emit('close')">⟨</button>-->
      <div class="tree-content">
        <!-- 第一层：笔记 -->
        <div v-for="note in store.treeData" :key="note.id" class="tree-node">
          <div class="tree-item folder">
            <!-- 折叠按钮 -->
            <span class="collapse-btn" @click.stop="toggleCollapse(note.id, 'note')">
              {{ collapsedNotes.includes(note.id) ? '▸' : '▾' }}
            </span>
            <!-- 标题：双击重命名 -->
            <span 
              v-if="editingId !== note.id" 
              @dblclick.stop="startEdit(note.id)"
              style="flex: 1; cursor: pointer;"
            >
              <FolderIcon></FolderIcon> {{ note.title }}
            </span>
            <input 
              v-else 
              type="text" 
              :value="note.title" 
              @blur="saveEdit(note.id, $event)"
              @keyup.enter="$event.target.blur()"
              v-focus
              class="rename-input"
            />
            <!-- 悬浮操作按钮 -->
            <div class="item-actions">
              <button @click.stop="store.addTreeItem('group', note.id)">+</button>
              <button @click.stop="store.showConfirm(
                '删除笔记', 
                '确定要删除该笔记吗？它包含的所有组、小节和画布数据都将被永久删除。', 
                () => store.deleteTreeItem(note.id)
              )">×</button>
            </div>
          </div>
          
          <!-- 第二层：组 (受笔记折叠状态控制) -->
          <div class="tree-children" v-show="!collapsedNotes.includes(note.id)">
            <div v-for="group in note.children" :key="group.id" class="tree-node">
              
              <div class="tree-item page">
                <!-- 折叠按钮 -->
                <span class="collapse-btn" @click.stop="toggleCollapse(group.id, 'group')">
                  {{ collapsedGroups.includes(group.id) ? '▸' : '▾' }}
                </span>
                <!-- 标题：双击重命名 -->
                <span 
                  v-if="editingId !== group.id" 
                  @dblclick.stop="startEdit(group.id)"
                  style="flex: 1; cursor: pointer;"
                >
                  <FolderIcon></FolderIcon> {{ group.title }}
                </span>
                <input 
                  v-else 
                  type="text" 
                  :value="group.title" 
                  @blur="saveEdit(group.id, $event)"
                  @keyup.enter="$event.target.blur()"
                  v-focus
                  class="rename-input"
                />
                <!-- 悬浮操作按钮 -->
                <div class="item-actions">
                  <button @click.stop="store.addTreeItem('section', group.id)">+</button>
                  <button @click.stop="store.showConfirm(
                    '删除组', 
                    '确定要删除该组吗？它包含的所有小节和画布数据都将被永久删除。', 
                    () => store.deleteTreeItem(group.id)
                  )">×</button>
                </div>
              </div>
              
              <!-- 第三层：小节 (受组折叠状态控制) -->
              <div class="tree-children" v-show="!collapsedGroups.includes(group.id)">
                <div 
                  v-for="section in group.children" 
                  :key="section.id" 
                  class="tree-item section"
                  :class="{ active: store.activeSectionId === section.id }"
                  @click="store.setActiveSection(section.id)"
                >
                  <!-- 标题：双击重命名 -->
                  <span 
                    v-if="editingId !== section.id" 
                    @dblclick.stop="startEdit(section.id)"
                    style="flex: 1; cursor: pointer;"
                  >
                    <PageIcon></PageIcon> {{ section.title }}
                  </span>
                  <input 
                    v-else 
                    type="text" 
                    :value="section.title" 
                    @blur="saveEdit(section.id, $event)"
                    @keyup.enter="$event.target.blur()" 
                    v-focus
                    class="rename-input"
                  />
                  <!-- 悬浮操作按钮 -->
                  <div class="item-actions">
                    <button @click.stop="store.showConfirm(
                      '删除小节', 
                      '确定要删除该小节吗？它包含的所有画布数据都将被永久删除。', 
                      () => store.deleteTreeItem(section.id)
                    )">×</button>
                  </div>
                </div>
              </div>
              
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<script setup>
import NoteIcon from '../icons/cute-note-icons/svg/note.svg'
import FolderIcon from '../icons/cute-note-icons/svg/Folder.svg'
import PageIcon from '../icons/cute-note-icons/svg/Page.svg'
import { useNoteStore } from '../../stores/noteStore.js'
const store = useNoteStore()
import { ref } from 'vue'

const editingId = ref(null)
//折叠状态定义
const collapsedNotes = ref([])
const collapsedGroups = ref([])

const emit = defineEmits(['close'])
const isCollapsed = ref(false) // 控制左侧栏是否收起

function startEdit(id){
  editingId.value = id
}

function saveEdit(id,event){
  const newTitle = event.target.value.trim()
  if(newTitle){
    store.updateItemTitle(id,newTitle)
  }
  editingId.value = null
}
//v专注事件定义
const vFocus = {
  mounted: (el) => {
    el.focus()
    el.select() // 自动全选旧标题
  }
}

// 切换折叠状态的方法
function toggleCollapse(id, type) {
  if (type === 'note') {
    if (collapsedNotes.value.includes(id)) {
      collapsedNotes.value = collapsedNotes.value.filter(item => item !== id)
    } else {
      collapsedNotes.value.push(id)
    }
  } else if (type === 'group') {
    if (collapsedGroups.value.includes(id)) {
      collapsedGroups.value = collapsedGroups.value.filter(item => item !== id)
    } else {
      collapsedGroups.value.push(id)
    }
  }
}
</script>


<style scoped>
.sidebar-left {
  display: flex;
  height: 100%;
  /* 这里不要写死 width: 280px，而是给展开和收起做过渡 */
  width: 280px;
  transition: width 0.3s ease;
  background-color: #2b2b2b;
  color: #ccc;
  flex-shrink: 0;
  border-right: 1px solid #444;
}
/* 收起状态 */
.sidebar-left.is-collapsed {
  width: 48px; /* 只保留极窄状态栏的宽度 */
}
/* 极窄图标栏 */
.sidebar-icon-bar {
  width: 48px;
  background-color: #1e1e1e;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 10px;
  gap: 10px;
  border-right: 1px solid #333;
}

.icon-btn {
  width: 32px;
  height: 32px;
  background: #333;
  border: none;
  border-radius: 4px;
  color: #fff;
  cursor: pointer;
  display: flex;
  justify-content: center;
  align-items: center;
}
.icon-btn.active {
    color:#007acc;
    background: #007acc;
}

.icon-btn:hover {color: #007acc;}

/* 目录树区域 */
.sidebar-tree-area {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.sidebar-header {
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 10px;
  font-weight: bold;
  font-size: 14px;
  border-bottom: 1px solid #444;
}

.collapse-btn {
  background: transparent;
  border: none;
  color: #ccc;
  cursor: pointer;
}

/* 树形节点 */
.tree-content {
  padding: 10px;
  font-size: 13px;
  overflow-y: auto;
}





/* 缩进控制 */
.tree-children {
  padding-left: 16px;
  border-left: 1px solid #444;
  margin-left: 8px;
}

/*图标*/ 
.my-icon {
  width: 24px;
  height: 24px;
  /*fill: currentColor; /* 如果 SVG 代码里用的是 fill="currentColor"，它会继承父级的文字颜色 */
  color: #fff;        /* 配合上面那行，控制图标颜色 */
}



.tree-item {
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
}
.tree-item:hover { background-color: #3a3a3a; }
.tree-item.active { background-color: #094771; color: #fff; }
.tree-children { padding-left: 16px; border-left: 1px solid #444; margin-left: 8px; }

.tree-item {
  display: flex;
  justify-content: space-between; /* 文字在左，按钮在右 */
  align-items: center;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
  color: #ccc;
}
.tree-item:hover { background-color: #3a3a3a; }
.tree-item.active { background-color: #094771; color: #fff; }
.tree-children { padding-left: 16px; border-left: 1px solid #444; margin-left: 8px; }

/* 悬浮控制按钮 */
.item-actions {
  display: none; /* 默认隐藏 */
  gap: 4px;
}
.tree-item:hover .item-actions {
  display: flex; /* 鼠标悬浮时显示 */
}

.item-actions button {
  background: transparent;
  border: none;
  color: #888;
  cursor: pointer;
  padding: 0 4px;
  font-size: 14px;
}
.item-actions button:hover {
  color: #fff;
}

.rename-input {
  background: #1e1e1e;
  border: 1px solid #007acc;
  color: #fff;
  font-size: inherit;
  font-family: inherit;
  padding: 2px 4px;
  border-radius: 3px;
  width: 100%;
  outline: none;
}

.collapse-btn {
  width: 16px;
  text-align: center;
  font-size: 12px;
  color: #888;
  cursor: pointer;
  user-select: none;
}
.collapse-btn:hover {
  color: #fff;
}

.sidebar-header {
  display: flex;
  justify-content: space-between; /* 让文字和按钮分居两端 */
  align-items: center;
  /* ... */
}
.collapse-sidebar-btn {
  background: transparent;
  border: none;
  color: #888;
  cursor: pointer;
  font-size: 16px;
}
.collapse-sidebar-btn:hover { color: #fff; }
/* 那个切换按钮的样式 */
.toggle-btn {
  background: transparent;
  border: none;
  color: #aaa;
  cursor: pointer;
  font-size: 16px;
  padding: 4px;
}
.toggle-btn:hover { color: #fff; }


</style>

<!--
计划的JSON文件结构v0.2.1
{
  "notes": [
    { "id": "n1", "title": "第一篇笔记", "pages": [{ "id": "p1", "title": "页1", "sections": [{ "id": "s1", "title": "小节1" }] }] }
  ]
}

-->