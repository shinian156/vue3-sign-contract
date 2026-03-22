<template>
  <div class="word-viewer-container">
    <!-- 左侧：文档查看区 -->
    <div class="document-section">
      <div class="word-viewer" ref="wordViewerRef">
        <div 
          class="word-page" 
          @dragover.prevent
          @drop.prevent="handleDropOnPage"
        >
          <!-- 可编辑文档内容 -->
          <div 
            v-for="(paragraph, index) in paragraphs" 
            :key="'para-' + index"
            class="editable-paragraph"
            contenteditable="true"
            v-html="paragraph"
            @blur="updateParagraph(index, $event)"
          ></div>

          <!-- 印章层 -->
          <div 
            v-for="(seal, index) in seals" 
            :key="'seal-' + index"
            class="seal-item"
            :style="{ 
              left: seal.x + 'px', 
              top: seal.y + 'px',
              width: seal.width + 'px',
              height: seal.height + 'px'
            }"
            @mousedown="startDragSeal($event, index)"
          >
            <img :src="seal.image" alt="印章" class="seal-image" />
            <button class="seal-delete" @click.stop="removeSeal(index)">×</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 右侧：工具面板 -->
    <div class="tools-panel">
      <div class="panel-section">
        <h3>📝 文档编辑</h3>
        <div class="tool-buttons">
          <button class="tool-btn" @click="addParagraph">
            <span>➕</span>
            <span>添加段落</span>
          </button>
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
        <h3>👁️ 预览</h3>
        <div class="export-options">
          <button class="export-btn pdf-btn" @click="previewPdf" :disabled="isGenerating">
            <span>📕</span>
            <span>{{ isGenerating ? '生成中...' : '预览 PDF' }}</span>
          </button>
          <button class="export-btn image-btn" @click="previewImage" :disabled="isGenerating">
            <span>🖼️</span>
            <span>{{ isGenerating ? '生成中...' : '预览图片' }}</span>
          </button>
        </div>
      </div>

      <div class="panel-section tips">
        <h3>💡 使用提示</h3>
        <ul>
          <li>拖拽印章库中的印章到文档</li>
          <li>点击段落可直接编辑</li>
          <li>印章可拖拽到任意位置</li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import mammoth from 'mammoth'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'

const props = defineProps({
  wordFile: {
    type: File,
    required: true
  }
})

const emit = defineEmits(['export', 'preview'])

const wordViewerRef = ref(null)
const paragraphs = ref([])
const seals = ref([])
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

// 加载 Word 文档
const loadWord = async () => {
  try {
    const arrayBuffer = await props.wordFile.arrayBuffer()
    const result = await mammoth.convertToHtml({ arrayBuffer })
    
    const tempDiv = document.createElement('div')
    tempDiv.innerHTML = result.value
    
    const elements = tempDiv.children
    const paraArray = []
    
    for (let i = 0; i < elements.length; i++) {
      const element = elements[i]
      if (element.tagName === 'P' || element.tagName === 'H1' || element.tagName === 'H2' || element.tagName === 'H3') {
        paraArray.push(element.innerHTML)
      }
    }
    
    if (paraArray.length === 0) {
      paraArray.push(tempDiv.innerHTML)
    }
    
    paragraphs.value = paraArray
  } catch (error) {
    console.error('加载 Word 文档失败:', error)
    alert('加载 Word 文档失败')
  }
}

// 更新段落内容
const updateParagraph = (index, event) => {
  paragraphs.value[index] = event.target.innerHTML
}

// 添加段落
const addParagraph = () => {
  paragraphs.value.push('新段落，点击编辑')
}

// 导出前保存所有编辑内容
const saveAllEdits = () => {
  const paragraphsElements = wordViewerRef.value.querySelectorAll('.editable-paragraph')
  paragraphsElements.forEach((el, index) => {
    if (index < paragraphs.value.length) {
      paragraphs.value[index] = el.innerHTML
    }
  })
}

// 拖拽印章
let dragIndex = null
let offsetX = 0
let offsetY = 0

const startDragSeal = (e, index) => {
  e.preventDefault()
  dragIndex = index
  const rect = e.target.getBoundingClientRect()
  offsetX = e.clientX - rect.left
  offsetY = e.clientY - rect.top
  
  document.addEventListener('mousemove', onDragSeal)
  document.addEventListener('mouseup', stopDrag)
}

const onDragSeal = (e) => {
  if (dragIndex === null) return
  const container = wordViewerRef.value.querySelector('.word-page')
  if (!container) return
  
  const rect = container.getBoundingClientRect()
  const x = e.clientX - rect.left - offsetX
  const y = e.clientY - rect.top - offsetY
  
  seals.value[dragIndex].x = Math.max(0, Math.min(x, rect.width - seals.value[dragIndex].width))
  seals.value[dragIndex].y = Math.max(0, Math.min(y, rect.height - seals.value[dragIndex].height))
}

const stopDrag = () => {
  dragIndex = null
  document.removeEventListener('mousemove', onDragSeal)
  document.removeEventListener('mouseup', stopDrag)
}

// 移除印章
const removeSeal = (index) => {
  seals.value.splice(index, 1)
}

// 拖拽印章库中的印章
const handleDragStartSeal = (e, type) => {
  e.dataTransfer.setData('sealType', type)
}

// 处理页面拖放
const handleDropOnPage = (e) => {
  const sealType = e.dataTransfer.getData('sealType')
  const files = e.dataTransfer.files
  
  if (sealType) {
    // 从印章库拖放的印章
    const container = wordViewerRef.value.querySelector('.word-page')
    if (container) {
      const rect = container.getBoundingClientRect()
      seals.value.push({
        id: Date.now(),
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
        const container = wordViewerRef.value.querySelector('.word-page')
        if (container) {
          const rect = container.getBoundingClientRect()
          seals.value.push({
            id: Date.now(),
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

  // 导出前先保存所有编辑内容
  saveAllEdits()

  const page = wordViewerRef.value.querySelector('.word-page')
  if (!page) return

  isGenerating.value = true

  try {
    const canvas = await html2canvas(page, {
      scale: 2,
      backgroundColor: '#ffffff'
    })

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    })

    const imgData = canvas.toDataURL('image/png')
    const imgWidth = 210 // A4 宽度 (mm)
    const imgHeight = (canvas.height * imgWidth) / canvas.width
    const pageHeight = 297 // A4 高度 (mm)

    // 计算需要分成几页
    const totalPages = Math.ceil(imgHeight / pageHeight)

    for (let i = 0; i < totalPages; i++) {
      if (i > 0) {
        pdf.addPage()
      }

      const yOffset = i * pageHeight
      const remainingHeight = imgHeight - yOffset
      const pageImageHeight = Math.min(pageHeight, remainingHeight)

      // 计算在原始canvas上的对应位置
      const sourceY = (yOffset / imgHeight) * canvas.height
      const sourceHeight = (pageImageHeight / imgHeight) * canvas.height

      // 创建临时canvas来裁剪图片
      const tempCanvas = document.createElement('canvas')
      tempCanvas.width = canvas.width
      tempCanvas.height = sourceHeight
      const tempCtx = tempCanvas.getContext('2d')

      tempCtx.drawImage(
        canvas,
        0, sourceY,
        canvas.width, sourceHeight,
        0, 0,
        canvas.width, sourceHeight
      )

      const croppedImgData = tempCanvas.toDataURL('image/png')
      pdf.addImage(croppedImgData, 'PNG', 0, 0, imgWidth, pageImageHeight)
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
  // 导出前先保存所有编辑内容
  saveAllEdits()

  const page = wordViewerRef.value.querySelector('.word-page')
  if (!page) return

  try {
    const canvas = await html2canvas(page, {
      scale: 2,
      backgroundColor: '#ffffff'
    })

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    })

    const imgData = canvas.toDataURL('image/png')
    const imgWidth = 210 // A4 宽度 (mm)
    const imgHeight = (canvas.height * imgWidth) / canvas.width
    const pageHeight = 297 // A4 高度 (mm)

    // 计算需要分成几页
    const totalPages = Math.ceil(imgHeight / pageHeight)

    for (let i = 0; i < totalPages; i++) {
      if (i > 0) {
        pdf.addPage()
      }

      const yOffset = i * pageHeight
      const remainingHeight = imgHeight - yOffset
      const pageImageHeight = Math.min(pageHeight, remainingHeight)

      // 计算在原始canvas上的对应位置
      const sourceY = (yOffset / imgHeight) * canvas.height
      const sourceHeight = (pageImageHeight / imgHeight) * canvas.height

      // 创建临时canvas来裁剪图片
      const tempCanvas = document.createElement('canvas')
      tempCanvas.width = canvas.width
      tempCanvas.height = sourceHeight
      const tempCtx = tempCanvas.getContext('2d')

      tempCtx.drawImage(
        canvas,
        0, sourceY,
        canvas.width, sourceHeight,
        0, 0,
        canvas.width, sourceHeight
      )

      const croppedImgData = tempCanvas.toDataURL('image/png')
      pdf.addImage(croppedImgData, 'PNG', 0, 0, imgWidth, pageImageHeight)
    }

    pdf.save(`已签署_${props.wordFile.name.replace('.docx', '')}.pdf`)

    alert('PDF 导出成功！')
    emit('export', 'pdf')
  } catch (error) {
    console.error('导出 PDF 失败:', error)
    alert('导出 PDF 失败')
  }
}

// 预览图片
const previewImage = async () => {
  if (isGenerating.value) return

  // 导出前先保存所有编辑内容
  saveAllEdits()

  const page = wordViewerRef.value.querySelector('.word-page')
  if (!page) return

  isGenerating.value = true

  try {
    const canvas = await html2canvas(page, {
      scale: 2,
      backgroundColor: '#ffffff'
    })

    // 发送预览事件
    const imgData = canvas.toDataURL('image/png')
    emit('preview', { type: 'image', data: [imgData] })
  } catch (error) {
    console.error('预览图片失败:', error)
    alert('预览图片失败')
  } finally {
    isGenerating.value = false
  }
}

// 导出为图片
const exportImage = async () => {
  // 导出前先保存所有编辑内容
  saveAllEdits()

  const page = wordViewerRef.value.querySelector('.word-page')
  if (!page) return

  try {
    const canvas = await html2canvas(page, {
      scale: 2,
      backgroundColor: '#ffffff'
    })

    const link = document.createElement('a')
    link.download = `已签署_${props.wordFile.name.replace('.docx', '')}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()

    alert('图片导出成功！')
    emit('export', 'image')
  } catch (error) {
    console.error('导出图片失败:', error)
    alert('导出图片失败')
  }
}

onMounted(() => {
  loadWord()
})
</script>

<style scoped>
.word-viewer-container {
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

.word-viewer {
  position: relative;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.word-page {
  position: relative;
  width: 100%;
  max-width: 800px;
  min-height: 800px;
  background: #fff;
  padding: 40px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  margin: 20px 0;
  overflow: hidden;
  padding-bottom: 100px;
}

.editable-paragraph {
  margin-bottom: 12px;
  line-height: 1.8;
  font-size: 14px;
  color: #333;
  outline: none;
  padding: 4px;
  border-radius: 4px;
  border: 1px solid transparent;
  transition: all 0.2s;
  cursor: text;
}

.editable-paragraph:hover {
  background: #f9fafb;
  border-color: #e5e7eb;
}

.editable-paragraph:focus {
  background: #fff;
  border-color: #4f46e5;
  box-shadow: 0 0 0 2px rgba(79, 70, 229, 0.1);
}

.editable-paragraph:empty:before {
  content: '点击输入内容...';
  color: #9ca3af;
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
  .word-viewer-container {
    flex-direction: column;
  }
  
  .tools-panel {
    width: 100%;
    position: static;
  }
}
</style>
