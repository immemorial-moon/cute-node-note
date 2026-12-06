<template>
  <Teleport to="body">
    <div v-if="store.confirmDialog.visible" class="modal-overlay">
      <div class="modal-content">
        <h3 class="modal-title">{{ store.confirmDialog.title }}</h3>
        <p class="modal-message">{{ store.confirmDialog.message }}</p>
        
        <div class="modal-actions">
          <button class="btn-cancel" @click="store.closeConfirm()">取消</button>
          <button class="btn-confirm" @click="handleConfirm">确定删除</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { useNoteStore } from '../../stores/noteStore.js'
const store = useNoteStore()

function handleConfirm() {
  if (store.confirmDialog.onConfirm) {
    store.confirmDialog.onConfirm() // 执行传进来的删除逻辑
  }
  store.closeConfirm() // 关闭弹窗
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 9999;
  backdrop-filter: blur(2px);
}
.modal-content {
  background: #2b2b2b;
  border: 1px solid #444;
  border-radius: 8px;
  padding: 24px;
  width: 320px;
  box-shadow: 0 8px 32px rgba(0,0,0,0.5);
  color: #eee;
}
.modal-title {
  margin: 0 0 12px 0;
  font-size: 18px;
  color: #ff4d4f;
}
.modal-message {
  margin: 0 0 24px 0;
  font-size: 14px;
  color: #aaa;
  line-height: 1.5;
}
.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
button {
  padding: 6px 16px;
  border-radius: 4px;
  border: none;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
}
.btn-cancel {
  background: #444;
  color: #ccc;
}
.btn-cancel:hover { background: #555; }
.btn-confirm {
  background: #ff4d4f;
  color: #fff;
}
.btn-confirm:hover { background: #ff7875; }
</style>