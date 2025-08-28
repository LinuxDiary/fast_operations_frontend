<template>
  <div>
    <el-drawer v-model="drawer" :title="title" size="900px" class="cloud-host-edit-drawer" @close="cancelReplyBox">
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
              </div>
            </div>

            <!-- 回复输入框 -->

            <div class="reply-input" v-if="activeReplyId === comment.id">
              <el-input v-model="replyContent" type="textarea" :rows="2" placeholder="请输入回复内容" />
              <!-- <div class="upload-area">
                <el-upload
                  class="upload-wall"
                  action="/api/user/upload"
                  list-type="picture-card"
                  :show-file-list="true"
                  :on-preview="handlePictureCardPreview"
                  :on-success="handleReplyImageSuccess"
                  :before-upload="beforeImageUpload"
                  :headers="uploadHeaders"
                  accept="image/*"
                  multiple
                >
                  <el-icon><Plus /></el-icon>
                </el-upload>
                <el-dialog v-model="dialogVisible" title="预览图片">
                  <img w-full :src="dialogImageUrl" alt="Preview Image" style="max-width: 100%" />
                </el-dialog>
              </div> -->
              <div class="reply-actions">
                <el-button size="small" @click="cancelReply">取消</el-button>
                <el-button size="small" type="primary" @click="submitReply(comment.id)">回复</el-button>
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
          <!-- <div class="upload-area">
            <el-upload
              class="upload-wall"
              action="/api/user/upload"
              list-type="picture-card"
              :show-file-list="true"
              :on-preview="handlePictureCardPreview"
              :on-success="handleCommentImageSuccess"
              :before-upload="beforeImageUpload"
              :headers="uploadHeaders"
              :file-list="commentAttachments"
              accept="image/*"
              multiple
            >
              <el-icon><Plus /></el-icon>
            </el-upload>
            <el-dialog v-model="dialogVisible" title="预览图片">
              <img w-full :src="dialogImageUrl" alt="Preview Image" style="max-width: 100%" />
            </el-dialog>
          </div> -->
          <div class="comment-actions">
            <el-button type="primary" @click="submitComment">发表评论</el-button>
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
import { workOrder } from '@/api/internal';
// import { getCommentList, commentOrReply } from '@/api';
import { Plus } from '@element-plus/icons-vue';
import type { UploadUserFile } from 'element-plus';
const drawer = ref(false);
const title = ref('工单评论');
const comments = ref<any[]>([]);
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
// const dialogVisible = ref(false);
// const dialogImageUrl = ref('');

// const handlePictureCardPreview = uploadFile => {
//   dialogImageUrl.value = uploadFile.url;
//   dialogVisible.value = true;
// };
// const uploadHeaders = ref({});
// const commentAttachments = ref<UploadUserFile[]>([
//   // {
//   //   name: 'food.jpeg',
//   //   url: 'https://fuss10.elemecdn.com/3/63/4e7f3a15429bfda99bce42a18cdd1jpeg.jpeg?imageMogr2/thumbnail/360x360/format/webp/quality/100',
//   // },
// ]);
// const replyAttachments = ref<string[]>([]);
// 评论图片上传成功回调
// const handleCommentImageSuccess = (response: any) => {
//   if (response.code === 200) {
//     commentAttachments.value.push(response.data);
//     ElMessage.success('图片上传成功');
//   } else {
//     ElMessage.error('图片上传失败');
//   }
// };
// // 回复图片上传成功回调
// const handleReplyImageSuccess = (response: any) => {
//   if (response.code === 200) {
//     replyAttachments.value.push(response.data);
//     ElMessage.success('图片上传成功');
//   } else {
//     ElMessage.error('图片上传失败');
//   }
// };
// 开启弹框方法
const open = async (row: any) => {
  drawer.value = true;
  // TODO: 获取评论列表数据
  currentWorkOrder.value = row.ao_id;
  await getComments(row.ao_id);
};
const cancelReplyBox = () => {
  commentContent.value = '';
  replyContent.value = '';
};
// 获取评论列表
const getComments = async (workOrderId: string) => {
  try {
    const res = await workOrder.getCommentList(workOrderId);
    const commentMap = new Map();
    const rootComments: any[] = [];
    res.data.forEach((comment: any) => {
      const mappedComment = {
        id: comment.aoc_id,
        username: comment.aoc_commenter_name || 'Unknown User',
        avatar: comment.user_avatar || '',
        content: comment.aoc_content,
        create_time: comment.create_time,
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
    // TODO: 调用提交评论API
    const data: any = {
      aoc_content: commentContent.value,
      aoc_attachments: [],
    };
    await workOrder.commentOrReply(currentWorkOrder.value, data);

    ElMessage.success('评论成功');
    commentContent.value = '';
    // 刷新评论列表
    await getComments(currentWorkOrder.value);
    // emit('closeComments');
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
};
// 提交回复
const submitReply = async (commentId: string) => {
  if (!replyContent.value.trim()) {
    ElMessage.warning('请输入回复内容');
    return;
  }

  try {
    // TODO: 调用提交回复API
    const data: any = {
      aoc_content: replyContent.value,
      aoc_reply_to: commentId,
      aoc_attachments: [],
    };
    await workOrder.commentOrReply(currentWorkOrder.value, data);
    // await createReply({
    //   content: replyContent.value,
    //   commentId: commentId
    // });

    ElMessage.success('回复成功');
    cancelReply();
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
</style>
