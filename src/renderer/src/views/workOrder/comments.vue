<template>
  <div>
    <el-drawer v-model="drawer" :title="title" size="900px" class="cloud-host-edit-drawer">
      <div class="comments-container">
        <!-- 评论列表 -->
        <div class="comments-list" v-if="comments.length > 0">
          <div v-for="comment in comments" :key="comment.id" class="comment-item">
            <div class="comment-header">
              <el-avatar :size="32" :src="comment.avatar">{{ comment.username.charAt(0) }}</el-avatar>
              <div class="comment-info">
                <div class="comment-author">{{ comment.username }}</div>
                <div class="comment-time">{{ formatTime(Number(comment.create_time)) }}</div>
              </div>
            </div>
            <div class="comment-content">{{ comment.content }}</div>
            <!-- 评论图片展示 -->
            <div class="comment-images" v-if="comment.aoc_attachments && comment.aoc_attachments.length > 0">
              <div class="image-list">
                <img
                  v-for="(attachment, index) in comment.aoc_attachments"
                  :key="index"
                  :src="`${routeInterceptor.getBaseURL()}/resource/${attachment}`"
                  class="comment-image"
                  @click="previewImage(`${routeInterceptor.getBaseURL()}/resource/${attachment}`)"
                  @error="handleImageError"
                />
              </div>
            </div>

            <!-- 回复列表 -->
            <div class="replies-list" v-if="comment.replies && comment.replies.length > 0">
              <div v-for="reply in comment.replies" :key="reply.id" class="reply-item">
                <div class="reply-header">
                  <el-avatar :size="24" :src="reply.avatar">{{ reply.username.charAt(0) }}</el-avatar>
                  <div class="reply-info">
                    <div class="reply-author">{{ reply.username }}</div>
                    <div class="reply-time">{{ formatTime(Number(reply.create_time)) }}</div>
                  </div>
                </div>
                <div class="reply-content">{{ reply.content }}</div>
                <!-- 回复图片展示 -->
                <div class="reply-images" v-if="reply.aoc_attachments && reply.aoc_attachments.length > 0">
                  <div class="image-list">
                    <img
                      v-for="(attachment, index) in reply.aoc_attachments"
                      :key="index"
                      :src="`${routeInterceptor.getBaseURL()}/resource/${attachment}`"
                      class="reply-image"
                      @click="previewImage(`${routeInterceptor.getBaseURL()}/resource/${attachment}`)"
                      @error="handleImageError"
                    />
                  </div>
                </div>
              </div>
            </div>

            <!-- 回复输入框 -->

            <div class="reply-input" v-if="activeReplyId === comment.id">
              <el-input v-model="replyContent" type="textarea" :rows="2" placeholder="请输入回复内容" />
              <div class="upload-area">
                <el-upload
                  class="upload-wall"
                  list-type="picture-card"
                  :show-file-list="true"
                  :on-preview="handlePictureCardPreview"
                  :before-upload="beforeImageUpload"
                  :file-list="replyAttachments"
                  :on-change="handleReplyFileChange"
                  :on-remove="handleReplyFileRemove"
                  accept="image/*"
                  multiple
                  :auto-upload="false"
                >
                  <el-icon><Plus /></el-icon>
                </el-upload>
                <div v-if="replyAttachments.length > 0">
                  <el-button size="small" @click="clearReplyFiles" :disabled="replyAttachments.length === 0">
                    清空图片
                  </el-button>
                </div>
                <el-dialog v-model="dialogVisible" title="预览图片" width="auto">
                  <div style="text-align: center">
                    <img
                      w-full
                      :src="dialogImageUrl"
                      alt="Preview Image"
                      style="max-width: 100%; display: inline-block"
                    />
                  </div>
                </el-dialog>
              </div>
              <div class="reply-actions">
                <el-button size="small" @click="cancelReply">取消</el-button>
                <el-button size="small" type="primary" @click="submitReply(comment.id)" :loading="replyUploading"
                  >回复</el-button
                >
              </div>
            </div>

            <!-- 回复按钮 -->
            <div class="comment-actions" v-else>
              <el-button type="text" @click="showReplyInput(comment.id)" style="padding: 0 5px">回复</el-button>
            </div>
          </div>
        </div>

        <!-- 无评论提示 -->
        <el-empty v-else description="暂无评论"></el-empty>

        <!-- 评论输入框 -->
        <div class="comment-input">
          <el-input v-model="commentContent" type="textarea" :rows="3" placeholder="请输入评论内容" />
          <div class="upload-area">
            <el-upload
              class="upload-wall"
              list-type="picture-card"
              :show-file-list="true"
              :on-preview="handlePictureCardPreview"
              :before-upload="beforeImageUpload"
              :file-list="commentAttachments"
              :on-change="handleCommentFileChange"
              :on-remove="handleCommentFileRemove"
              accept="image/*"
              multiple
              :auto-upload="false"
            >
              <el-icon><Plus /></el-icon>
            </el-upload>
            <div v-if="commentAttachments.length > 0">
              <el-button size="small" @click="clearCommentFiles" :disabled="commentAttachments.length === 0">
                清空图片
              </el-button>
            </div>
            <el-dialog v-model="dialogVisible" title="预览图片">
              <div style="text-align: center">
                <el-image
                  :src="dialogImageUrl"
                  :preview-src-list="[dialogImageUrl]"
                  fit="contain"
                  style="
                    max-width: 100%;
                    max-height: 80vh;
                    display: inline-block;
                    margin: 0 auto;
                    image-rendering: -webkit-optimize-contrast;
                  "
                />
              </div>
              <template #footer>
                <div class="dialog-footer">
                  <el-button type="primary" @click="downloadImage(dialogImageUrl)">下载图片</el-button>
                </div>
              </template>
            </el-dialog>
          </div>
          <div class="comment-actions">
            <el-button type="primary" @click="submitComment" :loading="commentUploading">发表评论</el-button>
          </div>
        </div>
      </div>

      <template #footer>
        <el-button @click="drawer = false">关闭</el-button>
      </template>
    </el-drawer>
  </div>
</template>
<script setup lang="ts">
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import { workOrder, resourceSpace } from '@/api/internal';
import { routeInterceptor } from '@/utils/routeInterceptor';
// import { getCommentList, commentOrReply, uploadWorkOrderAttachment } from '@/api';
import { Plus } from '@element-plus/icons-vue';
import type { UploadProps, UploadUserFile } from 'element-plus';
const drawer = ref(false);
const title = ref('工单评论');
const comments = ref<any[]>([
  // {
  //   id: '1',
  //   username: '张三',
  //   avatar: '',
  //   content: '这是第一条评论',
  //   create_time: new Date().getTime(),
  //   replies: [
  //     {
  //       id: '1-1',
  //       username: '李四',
  //       avatar: '',
  //       content: '回复第一条评论',
  //       create_time: new Date().getTime(),
  //     },
  //   ],
  // },
  // {
  //   id: '2',
  //   username: '王五',
  //   avatar: '',
  //   content: '这是第二条评论',
  //   create_time: new Date().getTime(),
  //   replies: [],
  // },
]);
const commentContent = ref('');
const replyContent = ref('');
const currentWorkOrder = ref('');
const activeReplyId = ref<string | null>(null);
// 图片上传前的验证
const beforeImageUpload = (file: File) => {
  const isImage = file.type.startsWith('image/');
  const isLt2M = file.size / 1024 / 1024 < 2;
  if (!isImage) {
    ElMessage.error('只能上传图片文件!');
    return false;
  }
  if (!isLt2M) {
    ElMessage.error('图片大小不能超过 2MB!');
    return false;
  }
  return true;
};
// 上传相关
const dialogVisible = ref(false);
const dialogImageUrl = ref('');

const handlePictureCardPreview = (uploadFile: { url: string }) => {
  dialogImageUrl.value = uploadFile.url;
  dialogVisible.value = true;
};

// 预览图片
const previewImage = (imageUrl: string) => {
  dialogImageUrl.value = imageUrl;
  dialogVisible.value = true;
};

const getFilenameFromUrl = (url: string): string => {
  try {
    const u = new URL(url);
    const name = u.pathname.split('/').pop() || 'image';
    return decodeURIComponent(name);
  } catch {
    const parts = url.split('/');
    const last = parts[parts.length - 1] || 'image';
    return decodeURIComponent(last);
  }
};

const downloadImage = async (url: string) => {
  if (!url) return;
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = getFilenameFromUrl(url) || 'image';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(objectUrl);
  } catch {
    ElMessage.error('下载失败');
  }
};

// 图片加载错误处理
const handleImageError = (event: Event) => {
  const target = event.target as HTMLImageElement;
  target.src = '/src/assets/action-empty.png'; // 使用默认图片
  console.error('图片加载失败:', target.src);
};
const commentAttachments = ref<UploadUserFile[]>([]);
const replyAttachments = ref<UploadUserFile[]>([]);
const commentUploadedAttachments = ref<string[]>([]); // 评论上传成功的rs_id
const replyUploadedAttachments = ref<string[]>([]); // 回复上传成功的rs_id
const commentUploading = ref(false);
const replyUploading = ref(false);
// 评论文件变化处理
const handleCommentFileChange = (file: any, fileListParam: any) => {
  commentAttachments.value = fileListParam;
};

// 评论文件移除处理
const handleCommentFileRemove = (file: any, fileListParam: any) => {
  commentAttachments.value = fileListParam;
};

// 回复文件变化处理
const handleReplyFileChange = (file: any, fileListParam: any) => {
  replyAttachments.value = fileListParam;
};

// 回复文件移除处理
const handleReplyFileRemove = (file: any, fileListParam: any) => {
  replyAttachments.value = fileListParam;
};

// 清空评论文件
const clearCommentFiles = () => {
  commentAttachments.value = [];
  commentUploadedAttachments.value = [];
};

// 清空回复文件
const clearReplyFiles = () => {
  replyAttachments.value = [];
  replyUploadedAttachments.value = [];
};

// 开启弹框方法
const open = async (row: any) => {
  drawer.value = true;
  // TODO: 获取评论列表数据
  currentWorkOrder.value = row.ao_id;

  // 清空所有上传相关状态
  commentAttachments.value = [];
  replyAttachments.value = [];
  commentUploadedAttachments.value = [];
  replyUploadedAttachments.value = [];
  commentUploading.value = false;
  replyUploading.value = false;

  await getComments(row.ao_id);
};

// 获取评论列表
const getComments = async (workOrderId: string) => {
  try {
    const res = await workOrder.getCommentList(workOrderId);
    const commentMap = new Map();
    const rootComments: any[] = [];
    res.forEach((comment: any) => {
      const mappedComment = {
        id: comment.aoc_id,
        username: comment.aoc_commenter_name || 'Unknown User',
        avatar: comment.user_avatar || '',
        content: comment.aoc_content,
        create_time: comment.create_time,
        aoc_attachments: comment.aoc_attachments,
        replies: [],
        aoc_id: comment.aoc_id,
        aoc_reply_to: comment.aoc_reply_to,
      };
      commentMap.set(comment.aoc_id, mappedComment);
    });

    console.log(commentMap, '55');

    commentMap.forEach(comment => {
      if (comment.aoc_reply_to) {
        // 查找父评论
        const parentComment = commentMap.get(comment.aoc_reply_to);

        // 将当前评论添加到父评论的回复列表中
        if (parentComment) {
          parentComment.replies.push(comment);
        }
      } else {
        // 没有父评论,作为根评论
        rootComments.push(comment);
      }
    });
    comments.value = rootComments;
  } catch (error) {
    console.error('获取评论列表失败:', error);
    ElMessage.error('获取评论列表失败');
  }
};
// 提交评论
const submitComment = async () => {
  if (!commentContent.value.trim()) {
    ElMessage.warning('请输入评论内容');
    return;
  }

  try {
    // 如果有选择的图片，先上传图片
    const uploadedAttachments: string[] = [];
    if (commentAttachments.value.length > 0) {
      commentUploading.value = true;
      try {
        for (const file of commentAttachments.value) {
          if (file.raw) {
            const formData = new FormData();
            formData.append('file', file.raw);

            const response = await workOrder.uploadWorkOrderAttachment(formData);
            // console.log(response);
            if (response[0].rs_id) {
              uploadedAttachments.push(response[0].rs_id);
            }
          }
        }
      } catch (uploadError) {
        console.error('图片上传失败:', uploadError);
        ElMessage.error('图片上传失败');
        return;
      } finally {
        commentUploading.value = false;
      }
    }

    const data: any = {
      aoc_content: commentContent.value,
      // 如果有上传的图片，则添加aoc_attachments参数
      ...(uploadedAttachments.length > 0 && { aoc_attachments: uploadedAttachments }),
    };
    console.log(data);

    await workOrder.commentOrReply(currentWorkOrder.value, data);

    ElMessage.success('评论成功');
    commentContent.value = '';
    // 清空评论相关的上传状态
    commentAttachments.value = [];
    commentUploadedAttachments.value = [];

    // 刷新评论列表
    await getComments(currentWorkOrder.value);
  } catch (error) {
    console.error('提交评论失败:', error);
    ElMessage.error('提交评论失败');
  }
};
// 显示回复输入框
const showReplyInput = (commentId: string) => {
  activeReplyId.value = commentId;
  replyContent.value = '';
};
// 取消回复
const cancelReply = () => {
  activeReplyId.value = null;
  replyContent.value = '';
  // 清空回复相关的上传状态
  replyAttachments.value = [];
  replyUploadedAttachments.value = [];
};
// 提交回复
const submitReply = async (commentId: string) => {
  if (!replyContent.value.trim()) {
    ElMessage.warning('请输入回复内容');
    return;
  }

  try {
    // 如果有选择的图片，先上传图片
    const uploadedAttachments: string[] = [];
    if (replyAttachments.value.length > 0) {
      replyUploading.value = true;
      try {
        for (const file of replyAttachments.value) {
          if (file.raw) {
            const formData = new FormData();
            formData.append('file', file.raw);
            const response = await workOrder.uploadWorkOrderAttachment(formData);
            if (response[0].rs_id) {
              uploadedAttachments.push(response[0].rs_id);
            }
          }
        }
      } catch (uploadError) {
        console.error('图片上传失败:', uploadError);
        ElMessage.error('图片上传失败');
        return;
      } finally {
        replyUploading.value = false;
      }
    }

    const data: any = {
      aoc_content: replyContent.value,
      aoc_reply_to: commentId,
      // 如果有上传的图片，则添加aoc_attachments参数
      ...(uploadedAttachments.length > 0 && { aoc_attachments: uploadedAttachments }),
    };

    await workOrder.commentOrReply(currentWorkOrder.value, data);

    ElMessage.success('回复成功');
    cancelReply();
    // 清空回复相关的上传状态
    replyAttachments.value = [];
    replyUploadedAttachments.value = [];

    // 刷新评论列表
    await getComments(currentWorkOrder.value);
  } catch (error) {
    console.error('提交回复失败:', error);
    ElMessage.error('提交回复失败');
  }
};
// 格式化时间
const formatTime = (timestamp: number) => {
  return new Date(timestamp).toLocaleString();
};
const emit = defineEmits(['closeComments']);
defineExpose({
  open,
});
</script>
<style lang="scss" scoped>
.upload-wall {
  :deep(.el-upload--picture-card) {
    width: 100px;
    height: 100px;
    margin: 0 8px 8px 0;
  }

  :deep(.el-upload-list--picture-card) {
    display: flex;
    flex-wrap: wrap;
  }
}
.comments-container {
  padding: 20px;
  height: calc(100vh - 200px);
  display: flex;
  flex-direction: column;
}
.upload-area {
  margin: 10px 0;

  .image-uploader {
    :deep(.el-upload) {
      width: 100%;
    }

    :deep(.el-upload-list) {
      margin-top: 10px;
    }
  }
}
.comment-input,
.reply-input {
  .upload-area {
    border-top: 1px solid #eee;
    padding-top: 10px;
  }
}
.comments-list {
  flex: 1;
  overflow-y: auto;
  margin-bottom: 20px;
}
.comment-item {
  margin-bottom: 24px;
  padding: 16px;
  background: #f8f9fa;
  border-radius: 8px;

  &:last-child {
    margin-bottom: 0;
  }
}
.comment-header {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
}
.comment-info {
  margin-left: 12px;
}
.comment-author {
  font-weight: 500;
  font-size: 14px;
  color: #333;
}
.comment-time {
  font-size: 12px;
  color: #999;
  margin-top: 2px;
}
.comment-content {
  font-size: 14px;
  line-height: 1.6;
  color: #333;
  margin-bottom: 12px;
}

.comment-images {
  margin-bottom: 12px;

  .image-list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .comment-image {
    width: 100px;
    height: 100px;
    object-fit: cover;
    border-radius: 6px;
    cursor: pointer;
    border: 1px solid #e0e0e0;
    transition: all 0.3s ease;

    &:hover {
      transform: scale(1.05);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    }
  }
}
.replies-list {
  margin-left: 44px;
  margin-top: 12px;
}
.reply-item {
  margin-bottom: 12px;
  padding: 12px;
  background: #fff;
  border-radius: 6px;

  &:last-child {
    margin-bottom: 0;
  }
}
.reply-header {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
}
.reply-info {
  margin-left: 8px;
}
.reply-author {
  font-weight: 500;
  font-size: 13px;
  color: #333;
}
.reply-time {
  font-size: 12px;
  color: #999;
  margin-top: 2px;
}
.reply-content {
  font-size: 13px;
  line-height: 1.6;
  color: #333;
}

.reply-images {
  margin-top: 8px;

  .image-list {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .reply-image {
    width: 80px;
    height: 80px;
    object-fit: cover;
    border-radius: 4px;
    cursor: pointer;
    border: 1px solid #e0e0e0;
    transition: all 0.3s ease;

    &:hover {
      transform: scale(1.05);
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
    }
  }
}
.reply-input {
  margin-top: 12px;

  .reply-actions {
    margin-top: 8px;
    text-align: right;
  }
}
.comment-input {
  margin-top: auto;
  padding-top: 20px;
  border-top: 1px solid #eee;

  .comment-actions {
    margin-top: 12px;
    text-align: right;
  }
}
.comment-actions {
  margin-top: 8px;
}
.dialog-footer {
  display: flex;
  justify-content: flex-end;
}
</style>
