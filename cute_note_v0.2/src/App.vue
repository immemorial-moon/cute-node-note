<template>
  <div class="workspace">
    <TopBar></TopBar>
    <div class="main-content">
      <!--
      <SideBarLeft 
        v-show="isLeftOpen" 
        class="sidebar-wrapper" 
        @close="isLeftOpen = false" 
      />-->
      <SideBarLeft></SideBarLeft>
      <!-- 侧边栏收起时的边缘悬浮展开按钮 
      <div v-if="!isLeftOpen" class="edge-btn left-edge" @click="isLeftOpen = true">
        ▶
      </div>-->
      <CanvasArea></CanvasArea>
      <!--
      <div v-if="!isRightOpen" class="edge-btn right-edge" @click="isRightOpen = true">
        ◀
      </div>-->
      <SideBarRight></SideBarRight>
      <!-- 右侧栏：根据 isRightOpen 决定是否占位 
      <SideBarRight 
        v-show="isRightOpen" 
        class="sidebar-wrapper" 
        @close="isRightOpen = false" 
      />-->
    </div>
      <ConfirmDialog></ConfirmDialog>
    
  </div>
</template>

<script setup>
// 所有的引入都基于当前文件(src/App.vue)的位置，所以是 ./components/layout/...
import TopBar from './components/layout/TopBar.vue'
import SideBarLeft from './components/layout/SideBarLeft.vue'
import CanvasArea from './components/layout/CanvasArea.vue'
import SideBarRight from './components/layout/SideBarRight.vue'
import ConfirmDialog from './components/layout/ConfirmDialog.vue'
import { ref } from 'vue'

const isLeftOpen = ref(true)
const isRightOpen = ref(true)
</script>

<style>
/* 全局重置样式保留 */
html, body, #app {
  margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden;
}

/* 布局骨架 */
.workspace {
  display: flex;
  flex-direction: column;
  height: 100vh;
}
.main-content {
  display: flex;
  flex: 1;
  min-height: 0; /* 必须加，防止画布撑破高度 */
}

/* 侧边栏占位尺寸，具体样式之后在各自组件内写 */
/* 这里可以先用类名或者让子组件自己撑开 */
/* 给画布加上平滑的伸缩动画 */
.canvas-container {
  transition: width 0.3s ease;
}

/* 侧边栏收起时的悬浮小按钮 */
.edge-btn {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 16px;
  height: 48px;
  background: #333;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 10;
  font-size: 12px;
  user-select: none;
}
.left-edge { left: 0; border-radius: 0 4px 4px 0; }
.left-edge:hover { background: #444; }
.right-edge { right: 0; border-radius: 4px 0 0 4px; }
.right-edge:hover { background: #444; }
</style>