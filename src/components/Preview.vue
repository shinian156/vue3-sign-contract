<template>
  <div class="preview-container">
    <!-- 预览PDF -->
    <div v-if="type === 'pdf' && pdfUrl" class="pdf-preview">
      <iframe :src="pdfUrl" class="pdf-iframe"></iframe>
      <div class="preview-header">
        <h2>📄 PDF 预览</h2>
        <button class="back-btn" @click="goBack">← 返回编辑</button>
      </div>
    </div>

    <!-- 预览图片 -->
    <div v-else-if="type === 'image' && images.length > 0" class="image-preview">
      <div class="preview-header">
        <h2>🖼️ 图片预览</h2>
        <button class="back-btn" @click="goBack">← 返回编辑</button>
      </div>
      <div class="images-list">
        <div v-for="(image, index) in images" :key="'img-' + index" class="image-item">
          <div class="image-title">第 {{ index + 1 }} 页</div>
          <img :src="image" class="preview-image" />
        </div>
      </div>
    </div>

    <!-- 加载中 -->
    <div v-else class="loading">
      <div class="spinner"></div>
      <p>正在生成预览...</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

const type = ref('')
const pdfUrl = ref('')
const images = ref([])

onMounted(() => {
  // 从路由参数获取数据
  const previewType = route.query.type
  const previewData = route.query.data

  if (previewType && previewData) {
    type.value = previewType

    if (previewType === 'pdf') {
      // PDF预览
      pdfUrl.value = previewData
    } else if (previewType === 'image') {
      // 图片预览
      images.value = JSON.parse(decodeURIComponent(previewData))
    }
  } else {
    // 没有预览数据，返回首页
    goBack()
  }
})

const goBack = () => {
  router.push('/')
}
</script>

<style scoped>
.preview-container {
  min-height: 100vh;
  background: #f5f5f5;
  padding: 20px;
}

.preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  padding: 20px 30px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.preview-header h2 {
  margin: 0;
  font-size: 24px;
  color: #1f2937;
}

.back-btn {
  padding: 10px 20px;
  background: #4f46e5;
  color: #fff;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.back-btn:hover {
  background: #4338ca;
}

/* PDF预览 */
.pdf-preview {
  max-width: 1200px;
  margin: 0 auto;
}

.pdf-iframe {
  width: 100%;
  height: calc(100vh - 140px);
  border: none;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  background: #fff;
}

/* 图片预览 */
.image-preview {
  max-width: 1200px;
  margin: 0 auto;
}

.images-list {
  display: flex;
  flex-direction: column;
  gap: 40px;
}

.image-item {
  background: #fff;
  padding: 40px;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.image-title {
  text-align: center;
  font-size: 18px;
  color: #374151;
  margin-bottom: 20px;
  font-weight: 600;
}

.preview-image {
  max-width: 100%;
  display: block;
  margin: 0 auto;
}

/* 加载状态 */
.loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 60vh;
  gap: 20px;
}

.spinner {
  width: 50px;
  height: 50px;
  border: 4px solid #e5e7eb;
  border-top-color: #4f46e5;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.loading p {
  color: #6b7280;
  font-size: 16px;
  margin: 0;
}

@media (max-width: 768px) {
  .preview-header {
    flex-direction: column;
    gap: 15px;
    align-items: stretch;
  }

  .back-btn {
    width: 100%;
  }
}
</style>
