<template>
  <div class="pdf-viewer-container">
    <!-- 左侧：文档查看区 -->
    <div class="document-section">
      <div class="pdf-viewer" ref="pdfViewerRef">
        <!-- 多页 PDF 显示 -->
        <div 
          v-for="(page, pageIndex) in pages" 
          :key="'page-' + pageIndex"
          class="pdf-page" 
          :style="{ 
            height: page.height + 'px',
            backgroundImage: `url(${page.image})`,
            backgroundSize: 'contain',
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'center'
          }"
          @dragover.prevent
          @drop.prevent="(e) => handleDropOnPage(e, pageIndex)"
        >
          <!-- 可编辑文本覆盖层 -->
          <div 
            v-for="(text, index) in editableTexts.filter(t => t.page === pageIndex)" 
            :key="'text-' + pageIndex + '-' + index"
            class="editable-text"
            :style="{ 
              left: text.x + 'px', 
              top: text.y + 'px',
              width: text.width + 'px',
              height: text.height + 'px'
            }"
            @mousedown.stop="startDragText($event, pageIndex, index)"
          >
            <div 
              v-if="!text.editing" 
              @dblclick.stop="startEditText(pageIndex, index)"
              :style="{ fontSize: text.fontSize + 'px', color: text.color }"
              style="cursor: pointer;"
            >
              {{ text.content }}
            </div>
            <textarea 
              v-else
              v-model="text.content"
              ref="textAreaRefs"
              :style="{ 
                width: '100%', 
                height: '100%',
                fontSize: text.fontSize + 'px',
                color: text.color
              }"
              @blur="endEditText(pageIndex, index)"
              @keydown.enter.prevent="endEditText(pageIndex, index)"
              @mousedown.stop
            ></textarea>
          </div>

          <!-- 印章层 -->
          <div 
            v-for="(seal, index) in seals.filter(s => s.page === pageIndex)" 
            :key="'seal-' + pageIndex + '-' + index"
            class="seal-item"
            :style="{ 
              left: seal.x + 'px', 
              top: seal.y + 'px',
              width: seal.width + 'px',
              height: seal.height + 'px'
            }"
            @mousedown="startDragSeal($event, pageIndex, index)"
          >
            <img :src="seal.image" alt="印章" class="seal-image" />
            <button class="seal-delete" @click.stop="removeSeal(pageIndex, index)">×</button>
          </div>

          <!-- 页码标签 -->
          <div class="page-number">第 {{ pageIndex + 1 }} 页</div>
        </div>
      </div>
    </div>

    <!-- 右侧：工具面板 -->
    <div class="tools-panel">
      <div class="panel-section">
        <h3>📄 文档信息</h3>
        <div class="info-item">
          <span>总页数：</span>
          <span>{{ pages.length }} 页</span>
        </div>
      </div>

      <div class="panel-section">
        <h3>🔴 印章库</h3>
        <div class="seal-library">
          <div 
            class="seal-option" 
            draggable="true"
            @dragstart="(e) => handleDragStartSeal(e, 'official')"
          >
            <div class="seal-preview official-seal">合同专用章</div>
          </div>
          <div 
            class="seal-option" 
            draggable="true"
            @dragstart="(e) => handleDragStartSeal(e, 'finance')"
          >
            <div class="seal-preview finance-seal">财务专用章</div>
          </div>
          <div 
            class="seal-option" 
            draggable="true"
            @dragstart="(e) => handleDragStartSeal(e, 'company')"
          >
            <div class="seal-preview company-seal">公司公章</div>
          </div>
        </div>
      </div>

      <div class="panel-section">
        <h3>✏️ 编辑工具</h3>
        <div class="tool-buttons">
          <button class="tool-btn" @click="addText">
            <span>📝</span>
            <span>添加文本</span>
          </button>
        </div>
      </div>

      <div class="panel-section">
        <h3>👁️ 预览</h3>
        <div class="export-options">
          <button class="export-btn pdf-btn" @click="previewPdf" :disabled="isGenerating">
            <span>📕</span>
            <span>{{ isGenerating ? '生成中...' : '预览 PDF' }}</span>
          </button>
          <button class="export-btn image-btn" @click="previewImages" :disabled="isGenerating">
            <span>🖼️</span>
            <span>{{ isGenerating ? '生成中...' : '预览图片' }}</span>
          </button>
        </div>
      </div>

      <div class="panel-section tips">
        <h3>💡 使用提示</h3>
        <ul>
          <li>拖拽印章库中的印章到文档</li>
          <li>双击文本可编辑内容</li>
          <li>印章可拖拽到任意位置</li>
          <li>支持多页文档编辑</li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import * as pdfjsLib from 'pdfjs-dist'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'

const props = defineProps({
  pdfFile: {
    type: File,
    required: true
  }
})

const emit = defineEmits(['export', 'preview'])

const pdfViewerRef = ref(null)
const pages = ref([])
const editableTexts = ref([])
const seals = ref([])
const textAreaRefs = ref([])
const isGenerating = ref(false)

// 印章图片（SVG）
const sealImages = {
  official: `data:image/svg+xml,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="45" fill="none" stroke="#d32f2f" stroke-width="3"/>
      <circle cx="50" cy="50" r="38" fill="none" stroke="#d32f2f" stroke-width="1"/>
      <text x="50" y="45" text-anchor="middle" fill="#d32f2f" font-size="12" font-weight="bold">合同专用</text>
      <text x="50" y="62" text-anchor="middle" fill="#d32f2f" font-size="10">有限公司</text>
    </svg>
  `)}`,
  finance: `data:image/svg+xml,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="45" fill="none" stroke="#1976d2" stroke-width="3"/>
      <circle cx="50" cy="50" r="38" fill="none" stroke="#1976d2" stroke-width="1"/>
      <text x="50" y="48" text-anchor="middle" fill="#1976d2" font-size="12" font-weight="bold">财务专用</text>
      <text x="50" y="65" text-anchor="middle" fill="#1976d2" font-size="10">有限公司</text>
    </svg>
  `)}`,
  company: `data:image/svg+xml,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="45" fill="none" stroke="#388e3c" stroke-width="3"/>
      <circle cx="50" cy="50" r="38" fill="none" stroke="#388e3c" stroke-width="1"/>
      <text x="50" y="48" text-anchor="middle" fill="#388e3c" font-size="12" font-weight="bold">公司公章</text>
      <text x="50" y="65" text-anchor="middle" fill="#388e3c" font-size="10">有限公司</text>
    </svg>
  `)}`
}

// 加载 PDF（多页）
const loadPdf = async () => {
  try {
    const arrayBuffer = await props.pdfFile.arrayBuffer()
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
    const numPages = pdf.numPages

    const pageDataArray = []

    for (let i = 1; i <= numPages; i++) {
      const page = await pdf.getPage(i)
      const scale = 2
      const viewport = page.getViewport({ scale })
      
      const canvas = document.createElement('canvas')
      const context = canvas.getContext('2d')
      canvas.width = viewport.width
      canvas.height = viewport.height
      
      await page.render({ canvasContext: context, viewport }).promise
      
      pageDataArray.push({
        image: canvas.toDataURL('image/png'),
        height: viewport.height / scale,
        width: viewport.width / scale
      })
    }

    pages.value = pageDataArray
  } catch (error) {
    console.error('加载 PDF 失败:', error)
    alert('加载 PDF 失败')
  }
}

// 添加可编辑文本
const addText = () => {
  const newId = Date.now()
  editableTexts.value.push({
    id: newId,
    page: 0,
    x: 100,
    y: 100,
    width: 200,
    height: 40,
    content: '点击编辑文本',
    fontSize: 14,
    color: '#000000',
    editing: false
  })
  
  setTimeout(() => {
    const textIndex = editableTexts.value.findIndex(t => t.id === newId)
    if (textIndex !== -1) {
      editableTexts.value[textIndex].editing = true
      setTimeout(() => {
        const textarea = textAreaRefs.value[textIndex]
        if (textarea) {
          textarea.focus()
          textarea.select()
        }
      }, 10)
    }
  }, 10)
}

// 开始编辑文本
const startEditText = (pageIndex, index) => {
  const text = editableTexts.value.filter(t => t.page === pageIndex)[index]
  if (text) {
    text.editing = true
    const globalIndex = editableTexts.value.indexOf(text)
    setTimeout(() => {
      const textarea = textAreaRefs.value[globalIndex]
      if (textarea) {
        textarea.focus()
        textarea.select()
      }
    }, 10)
  }
}

// 结束编辑文本
const endEditText = (pageIndex, index) => {
  const text = editableTexts.value.filter(t => t.page === pageIndex)[index]
  if (text) {
    text.editing = false
  }
}

// 拖拽文本
let dragTarget = null
let dragIndex = null
let dragPage = null
let offsetX = 0
let offsetY = 0

const startDragText = (e, pageIndex, index) => {
  const text = editableTexts.value.filter(t => t.page === pageIndex)[index]
  if (text && !text.editing) {
    e.preventDefault()
    dragPage = pageIndex
    dragIndex = index
    const rect = e.target.getBoundingClientRect()
    offsetX = e.clientX - rect.left
    offsetY = e.clientY - rect.top
    
    document.addEventListener('mousemove', onDragText)
    document.addEventListener('mouseup', stopDrag)
  }
}

const onDragText = (e) => {
  if (dragPage === null || dragIndex === null) return
  const container = pdfViewerRef.value.querySelectorAll('.pdf-page')[dragPage]
  if (!container) return
  
  const text = editableTexts.value.filter(t => t.page === dragPage)[dragIndex]
  if (!text) return
  
  const rect = container.getBoundingClientRect()
  const x = e.clientX - rect.left - offsetX
  const y = e.clientY - rect.top - offsetY
  
  text.x = Math.max(0, Math.min(x, rect.width - text.width))
  text.y = Math.max(0, Math.min(y, rect.height - text.height))
}

// 拖拽印章
const startDragSeal = (e, pageIndex, index) => {
  e.preventDefault()
  dragPage = pageIndex
  dragIndex = index
  const rect = e.target.getBoundingClientRect()
  offsetX = e.clientX - rect.left
  offsetY = e.clientY - rect.top
  
  document.removeEventListener('mousemove', onDragText)
  document.addEventListener('mousemove', onDragSeal)
  document.addEventListener('mouseup', stopDrag)
}

const onDragSeal = (e) => {
  if (dragPage === null || dragIndex === null) return
  const container = pdfViewerRef.value.querySelectorAll('.pdf-page')[dragPage]
  if (!container) return
  
  const seal = seals.value.filter(s => s.page === dragPage)[dragIndex]
  if (!seal) return
  
  const rect = container.getBoundingClientRect()
  const x = e.clientX - rect.left - offsetX
  const y = e.clientY - rect.top - offsetY
  
  seal.x = Math.max(0, Math.min(x, rect.width - seal.width))
  seal.y = Math.max(0, Math.min(y, rect.height - seal.height))
}

const stopDrag = () => {
  dragPage = null
  dragIndex = null
  document.removeEventListener('mousemove', onDragText)
  document.removeEventListener('mousemove', onDragSeal)
  document.removeEventListener('mouseup', stopDrag)
}

// 移除印章
const removeSeal = (pageIndex, index) => {
  const seal = seals.value.filter(s => s.page === pageIndex)[index]
  if (seal) {
    const globalIndex = seals.value.indexOf(seal)
    seals.value.splice(globalIndex, 1)
  }
}

// 拖拽印章库中的印章
const handleDragStartSeal = (e, type) => {
  e.dataTransfer.setData('sealType', type)
}

// 处理页面拖放
const handleDropOnPage = (e, pageIndex) => {
  const sealType = e.dataTransfer.getData('sealType')
  const files = e.dataTransfer.files
  
  if (sealType) {
    // 从印章库拖放的印章
    const container = pdfViewerRef.value.querySelectorAll('.pdf-page')[pageIndex]
    if (container) {
      const rect = container.getBoundingClientRect()
      seals.value.push({
        id: Date.now(),
        page: pageIndex,
        image: sealImages[sealType],
        x: e.clientX - rect.left - 50,
        y: e.clientY - rect.top - 50,
        width: 100,
        height: 100
      })
    }
  } else if (files.length > 0) {
    // 拖放的图片文件
    const file = files[0]
    if (file.name.toLowerCase().endsWith('.png') || file.name.toLowerCase().endsWith('.jpg')) {
      const reader = new FileReader()
      reader.onload = (event) => {
        const container = pdfViewerRef.value.querySelectorAll('.pdf-page')[pageIndex]
        if (container) {
          const rect = container.getBoundingClientRect()
          seals.value.push({
            id: Date.now(),
            page: pageIndex,
            image: event.target.result,
            x: e.clientX - rect.left - 50,
            y: e.clientY - rect.top - 50,
            width: 100,
            height: 100
          })
        }
      }
      reader.readAsDataURL(file)
    }
  }
}

// 预览 PDF
const previewPdf = async () => {
  if (isGenerating.value) return

  isGenerating.value = true

  try {
    // 创建新的 PDF
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    })

    // 渲染每一页
    const pageElements = pdfViewerRef.value.querySelectorAll('.pdf-page')

    for (let i = 0; i < pageElements.length; i++) {
      const canvas = await html2canvas(pageElements[i], {
        scale: 2,
        backgroundColor: '#ffffff'
      })

      // 获取页面尺寸
      const imgData = canvas.toDataURL('image/png')
      const imgWidth = 210 // A4 宽度 (mm)
      const imgHeight = (canvas.height * imgWidth) / canvas.width

      if (i > 0) {
        pdf.addPage()
      }

      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight)
    }

    // 生成PDF URL，发送预览事件
    const pdfBlob = pdf.output('blob')
    const pdfUrl = URL.createObjectURL(pdfBlob)
    emit('preview', { type: 'pdf', data: pdfUrl })
  } catch (error) {
    console.error('预览 PDF 失败:', error)
    alert('预览 PDF 失败')
  } finally {
    isGenerating.value = false
  }
}

// 导出为 PDF
const exportPdf = async () => {
  try {
    // 创建新的 PDF
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    })

    // 渲染每一页
    const pageElements = pdfViewerRef.value.querySelectorAll('.pdf-page')

    for (let i = 0; i < pageElements.length; i++) {
      const canvas = await html2canvas(pageElements[i], {
        scale: 2,
        backgroundColor: '#ffffff'
      })

      // 获取页面尺寸
      const imgData = canvas.toDataURL('image/png')
      const imgWidth = 210 // A4 宽度 (mm)
      const imgHeight = (canvas.height * imgWidth) / canvas.width

      if (i > 0) {
        pdf.addPage()
      }

      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight)
    }

    // 下载 PDF
    pdf.save(`已签署_${props.pdfFile.name.replace('.pdf', '')}.pdf`)
    alert('PDF 导出成功！')
    emit('export', 'pdf')
  } catch (error) {
    console.error('导出 PDF 失败:', error)
    alert('导出 PDF 失败')
  }
}

// 预览图片
const previewImages = async () => {
  if (isGenerating.value) return

  isGenerating.value = true

  try {
    const pageElements = pdfViewerRef.value.querySelectorAll('.pdf-page')
    const allImages = []

    for (let i = 0; i < pageElements.length; i++) {
      const canvas = await html2canvas(pageElements[i], {
        scale: 2,
        backgroundColor: '#ffffff'
      })
      allImages.push(canvas.toDataURL('image/png'))
    }

    // 发送预览事件
    emit('preview', { type: 'image', data: allImages })
  } catch (error) {
    console.error('预览图片失败:', error)
    alert('预览图片失败')
  } finally {
    isGenerating.value = false
  }
}

// 导出为图片
const exportImages = async () => {
  try {
    const pageElements = pdfViewerRef.value.querySelectorAll('.pdf-page')

    for (let i = 0; i < pageElements.length; i++) {
      const canvas = await html2canvas(pageElements[i], {
        scale: 2,
        backgroundColor: '#ffffff'
      })

      const link = document.createElement('a')
      link.download = `已签署_${props.pdfFile.name.replace('.pdf', '')}_第${i + 1}页.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
      
      if (i < pageElements.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 500))
      }
    }
    
    alert(`已导出 ${pageElements.length} 页图片`)
    emit('export', 'images')
  } catch (error) {
    console.error('导出图片失败:', error)
    alert('导出图片失败')
  }
}

onMounted(() => {
  loadPdf()
})
</script>

<style scoped>
.pdf-viewer-container {
  display: flex;
  gap: 20px;
  padding: 20px;
  max-width: 100%;
  margin: 0 auto;
}

.document-section {
  flex: 1;
  overflow-x: auto;
}

.pdf-viewer {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 30px;
  padding-bottom: 20px;
}

.pdf-page {
  position: relative;
  width: 100%;
  max-width: 800px;
  background: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.page-number {
  position: absolute;
  bottom: 10px;
  right: 10px;
  background: rgba(0, 0, 0, 0.5);
  color: #fff;
  padding: 4px 12px;
  border-radius: 4px;
  font-size: 12px;
  pointer-events: none;
}

.editable-text {
  position: absolute;
  cursor: move;
  border: 1px dashed transparent;
  padding: 4px;
  border-radius: 4px;
  transition: border-color 0.2s;
}

.editable-text:hover {
  border-color: #4f46e5;
  background: rgba(79, 70, 229, 0.05);
}

.editable-text textarea {
  border: none;
  background: #fff;
  resize: none;
  font-family: inherit;
  outline: none;
  border-radius: 4px;
  padding: 4px;
  cursor: text;
}

.editable-text textarea:focus {
  background: #fff;
  box-shadow: 0 0 0 2px rgba(79, 70, 229, 0.2);
}

.seal-item {
  position: absolute;
  cursor: move;
  user-select: none;
}

.seal-image {
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.seal-delete {
  position: absolute;
  top: -8px;
  right: -8px;
  width: 20px;
  height: 20px;
  background: #ef4444;
  color: #fff;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  font-size: 14px;
  line-height: 1;
}

.tools-panel {
  width: 300px;
  background: #fff;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  height: fit-content;
  position: sticky;
  top: 20px;
}

.panel-section {
  margin-bottom: 24px;
}

.panel-section h3 {
  font-size: 14px;
  color: #1f2937;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid #e5e7eb;
}

.info-item {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  font-size: 14px;
  color: #6b7280;
}

.info-item span:last-child {
  font-weight: 600;
  color: #1f2937;
}

.seal-library {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.seal-option {
  cursor: move;
}

.seal-preview {
  width: 100%;
  height: 100px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  border-radius: 50%;
  text-align: center;
  padding: 8px;
  border: 2px solid transparent;
  transition: all 0.2s;
  aspect-ratio: 1;
}

.seal-option:hover .seal-preview {
  transform: scale(1.05);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.official-seal {
  background: #fef2f2;
  border-color: #d32f2f;
  color: #d32f2f;
}

.finance-seal {
  background: #eff6ff;
  border-color: #1976d2;
  color: #1976d2;
}

.company-seal {
  background: #f0fdf4;
  border-color: #388e3c;
  color: #388e3c;
}

.tool-buttons {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.tool-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  font-size: 14px;
}

.tool-btn:hover {
  background: #f3f4f6;
  border-color: #d1d5db;
}

.export-options {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.export-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  font-size: 14px;
  border: none;
}

.export-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.pdf-btn {
  background: #4f46e5;
  color: #fff;
}

.pdf-btn:hover {
  background: #4338ca;
}

.image-btn {
  background: #f9fafb;
  color: #374151;
  border: 1px solid #e5e7eb;
}

.image-btn:hover {
  background: #f3f4f6;
  border-color: #d1d5db;
}

.tips ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.tips li {
  font-size: 12px;
  color: #6b7280;
  padding: 4px 0;
  padding-left: 16px;
  position: relative;
}

.tips li::before {
  content: '•';
  position: absolute;
  left: 4px;
  color: #9ca3af;
}

@media (max-width: 1024px) {
  .pdf-viewer-container {
    flex-direction: column;
  }
  
  .tools-panel {
    width: 100%;
    position: static;
  }
}
</style>
