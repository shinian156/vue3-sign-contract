<template>
  <div class="file-upload" :class="{ 'drag-over': isDragOver }">
    <div class="upload-area" @dragover.prevent="handleDragOver" @dragleave.prevent="handleDragLeave" @drop.prevent="handleDrop">
      <div class="upload-icon">📁</div>
      <div class="upload-text">
        <h3>拖拽文件到此处</h3>
        <p>支持 PDF 和 Word 文档</p>
      </div>
      <div class="upload-hint">或将文件拖拽到任意位置</div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const emit = defineEmits(['file-dropped'])

const isDragOver = ref(false)

const handleDragOver = (e) => {
  isDragOver.value = true
}

const handleDragLeave = (e) => {
  isDragOver.value = false
}

const handleDrop = (e) => {
  isDragOver.value = false
  const files = e.dataTransfer.files
  
  if (files.length > 0) {
    const file = files[0]
    const fileType = file.name.toLowerCase()
    
    if (fileType.endsWith('.pdf') || fileType.endsWith('.docx')) {
      emit('file-dropped', file)
    } else {
      alert('仅支持 PDF 和 Word 文档！')
    }
  }
}
</script>

<style scoped>
.file-upload {
  width: 100%;
  height: 100%;
  min-height: 400px;
}

.upload-area {
  height: 100%;
  border: 2px dashed #d1d5db;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #fafafa;
  transition: all 0.3s;
  padding: 40px;
}

.file-upload.drag-over .upload-area {
  border-color: #4f46e5;
  background: #eef2ff;
}

.upload-icon {
  font-size: 64px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.upload-text {
  text-align: center;
  margin-bottom: 8px;
}

.upload-text h3 {
  font-size: 18px;
  color: #374151;
  margin-bottom: 4px;
}

.upload-text p {
  font-size: 14px;
  color: #6b7280;
}

.upload-hint {
  font-size: 12px;
  color: #9ca3af;
  margin-top: 16px;
}
</style>
