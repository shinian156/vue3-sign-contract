<template>
  <div class="app-container">


    <!-- 预览页面 -->
    <Preview
      v-if="currentView === 'preview'"
      :type="previewType"
      :data="previewData"
      @back="goBack"
    />

    <!-- 主应用页面 -->
    <template v-else>
      <header class="app-header">
        <h1>电子文档签署系统</h1>
        <div class="header-actions">
          <button class="btn btn-secondary" @click="goBack" v-if="currentFile">返回</button>
          <button class="btn btn-secondary" @click="resetDocument" v-if="currentFile">重置</button>
        </div>
      </header>

      <main class="main-content">
        <!-- 文件上传界面 -->
        <div v-if="!currentFile" class="upload-section">
          <FileUpload @file-dropped="handleFileDropped" />

          <div class="upload-features">
            <div class="feature-card">
              <div class="feature-icon">📄</div>
              <h3>支持 PDF</h3>
              <p>上传 PDF 文档进行签署</p>
            </div>
            <div class="feature-card">
              <div class="feature-icon">📝</div>
              <h3>支持 Word</h3>
              <p>上传 Word 文档进行签署</p>
            </div>
            <div class="feature-card">
              <div class="feature-icon">🔴</div>
              <h3>拖拽盖章</h3>
              <p>印章可拖拽到任意位置</p>
            </div>
            <div class="feature-card">
              <div class="feature-icon">✏️</div>
              <h3>内容编辑</h3>
              <p>双击文本即可编辑内容</p>
            </div>
          </div>
        </div>

        <!-- 文档查看界面 -->
        <div v-else class="document-section">
          <div class="document-viewer">
            <PdfViewer
              v-if="fileType === 'pdf'"
              :pdfFile="currentFile"
              @export="handleExport"
              @preview="handlePreview"
            />
            <WordViewer
              v-else
              :wordFile="currentFile"
              @export="handleExport"
              @preview="handlePreview"
            />
          </div>
        </div>
      </main>
    </template>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { Button, Input, Card } from 'vue3-ui-library'
import 'vue3-ui-library/dist/index.css'

import FileUpload from './components/FileUpload.vue'
import PdfViewer from './components/PdfViewer.vue'
import WordViewer from './components/WordViewer.vue'
import Preview from './components/Preview.vue'

const currentFile = ref(null)
const fileType = ref('')
const currentView = ref('app') // 'app' 或 'preview'
const previewType = ref('')
const previewData = ref(null)

// 处理文件拖放
const handleFileDropped = (file) => {
  currentFile.value = file
  const fileName = file.name.toLowerCase()

  if (fileName.endsWith('.pdf')) {
    fileType.value = 'pdf'
  } else if (fileName.endsWith('.docx')) {
    fileType.value = 'word'
  } else {
    alert('不支持的文件格式')
    goBack()
  }
}

// 返回
const goBack = () => {
  currentView.value = 'app'
  currentFile.value = null
  fileType.value = ''
}

// 重置文档
const resetDocument = () => {
  if (confirm('确定要重置当前文档吗？所有更改将丢失。')) {
    goBack()
  }
}

// 处理导出
const handleExport = (imageData) => {
  console.log('文档导出成功', imageData)
}

// 处理预览
const handlePreview = (data) => {
  previewType.value = data.type
  previewData.value = data.data
  currentView.value = 'preview'
}

// 全局拖拽处理 - 支持在任意位置拖放文件
const setupGlobalDragDrop = () => {
  document.addEventListener('dragover', (e) => {
    e.preventDefault()
  })

  document.addEventListener('drop', (e) => {
    e.preventDefault()

    if (!currentFile.value) {
      const files = e.dataTransfer.files
      if (files.length > 0) {
        const file = files[0]
        const fileName = file.name.toLowerCase()

        if (fileName.endsWith('.pdf') || fileName.endsWith('.docx')) {
          handleFileDropped(file)
        } else {
          alert('仅支持 PDF 和 Word 文档！')
        }
      }
    }
  })
}

setupGlobalDragDrop()
</script>

<style scoped>
.app-container {
  min-height: 100vh;
  background: #f5f7fa;
}

.app-header {
  background: #fff;
  padding: 16px 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.app-header h1 {
  font-size: 20px;
  color: #333;
  font-weight: 600;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.btn {
  padding: 8px 20px;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  border: none;
  transition: all 0.2s;
}

.btn-primary {
  background: #4f46e5;
  color: #fff;
}

.btn-primary:hover {
  background: #4338ca;
}

.btn-secondary {
  background: #f3f4f6;
  color: #374151;
}

.btn-secondary:hover {
  background: #e5e7eb;
}

.main-content {
  padding: 20px;
  max-width: 1400px;
  margin: 0 auto;
}

.upload-section {
  display: flex;
  flex-direction: column;
  gap: 40px;
}

.upload-features {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
  margin-top: 20px;
}

.feature-card {
  background: #fff;
  padding: 24px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  text-align: center;
  transition: transform 0.2s;
}

.feature-card:hover {
  transform: translateY(-4px);
}

.feature-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.feature-card h3 {
  font-size: 16px;
  color: #1f2937;
  margin-bottom: 8px;
}

.feature-card p {
  font-size: 14px;
  color: #6b7280;
}

.document-section {
  width: 100%;
}

.document-viewer {
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  min-height: 600px;
}
</style>
