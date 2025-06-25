<template>
  <div class="login-container">
    <div class="login-wrapper">
      <div class="login-card">
        <!-- 登录头部 -->
        <div class="login-header">
          <div class="logo">
            <img src="@/assets/logo.png" alt="Logo" class="logo-img" />
          </div>
          <h2 class="login-title">快速部署</h2>
          <!-- <p class="login-subtitle">欢迎回来，请登录您的账户</p> -->
        </div>

        <!-- 登录表单 -->
        <el-form ref="loginFormRef" :model="loginForm" :rules="loginRules" class="login-form"
          @keyup.enter="handleLogin">
          <el-form-item prop="username">
            <el-input v-model="loginForm.username" placeholder="请输入用户名" size="large" prefix-icon="User" clearable />
          </el-form-item>

          <el-form-item prop="password">
            <el-input v-model="loginForm.password" type="password" placeholder="请输入密码" size="large" prefix-icon="Lock"
              show-password clearable />
          </el-form-item>

          <el-form-item>
            <div class="login-options">
              <el-checkbox v-model="loginForm.rememberMe">
                记住密码
              </el-checkbox>
              <!-- <el-link type="primary" :underline="false">
                忘记密码？
              </el-link> -->
            </div>
          </el-form-item>

          <el-form-item>
            <el-button type="primary" size="large" class="login-button" :loading="loading" @click="handleLogin">
              {{ loading ? '登录中...' : '登录' }}
            </el-button>
          </el-form-item>
        </el-form>

        <!-- 登录底部 -->
        <!-- <div class="login-footer">
          <p class="register-text">
            还没有账户？
            <el-link type="primary" :underline="false">
              立即注册
            </el-link>
          </p>
        </div> -->
      </div>
    </div>

    <!-- 背景装饰 -->
    <div class="background-decoration">
      <div class="decoration-circle circle-1"></div>
      <div class="decoration-circle circle-2"></div>
      <div class="decoration-circle circle-3"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { useRouter } from 'vue-router'
import { Login } from '@/api'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const loginFormRef = ref<FormInstance>()
const loading = ref(false)

// 登录表单数据
const loginForm = reactive({
  username: '',
  password: '',
  rememberMe: false
})

// 表单验证规则
const loginRules: FormRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '用户名长度在 3 到 20 个字符', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度在 6 到 20 个字符', trigger: 'blur' }
  ]
}
const userStore = useUserStore()
/**
 * 处理登录逻辑
 */
const handleLogin = async () => {
  if (!loginFormRef.value) return

  try {
    // 表单验证
    await loginFormRef.value.validate()

    loading.value = true
    // 模拟登录API调用
    const res = await Login(loginForm)

    userStore.setToken(res.token)

    ElMessage.success('登录成功！')

    // 跳转到主页面
    router.push('/project')

  } catch (error) {
    console.error('登录失败:', error)
  } finally {
    loading.value = false
  }
}

/**
 * 模拟登录API调用
 */
const simulateLogin = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      // 简单的用户名密码验证
      if (loginForm.username === 'admin' && loginForm.password === '123456') {
        // 如果选择记住密码，可以在这里保存到localStorage
        if (loginForm.rememberMe) {
          localStorage.setItem('rememberedUsername', loginForm.username)
        }
        resolve()
      } else {
        ElMessage.error('用户名或密码错误！')
        reject(new Error('用户名或密码错误'))
      }
    }, 1500)
  })
}

// 页面加载时检查是否有记住的用户名
const checkRememberedUser = () => {
  const rememberedUsername = localStorage.getItem('rememberedUsername')
  if (rememberedUsername) {
    loginForm.username = rememberedUsername
    loginForm.rememberMe = true
  }
}

// 初始化
checkRememberedUser()
</script>

<style scoped lang="scss">
.login-container {
  position: relative;
  width: 100vw;
  height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.login-wrapper {
  position: relative;
  z-index: 10;
}

.login-card {
  width: 420px;
  padding: 40px;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 20px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.login-header {
  text-align: center;
  margin-bottom: 30px;

  .logo {
    margin-bottom: 20px;

    .logo-img {
      width: 60px;
      height: 60px;
    }
  }

  .login-title {
    font-size: 28px;
    font-weight: 600;
    color: #2c3e50;
    margin: 0 0 10px 0;
  }

  .login-subtitle {
    font-size: 14px;
    color: #7f8c8d;
    margin: 0;
  }
}

.login-form {
  .el-form-item {
    margin-bottom: 20px;

    :deep(.el-input__wrapper) {
      border-radius: 12px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
      border: 1px solid #e1e8ed;
      transition: all 0.3s ease;

      &:hover {
        border-color: #409eff;
        box-shadow: 0 4px 12px rgba(64, 158, 255, 0.15);
      }

      &.is-focus {
        border-color: #409eff;
        box-shadow: 0 4px 12px rgba(64, 158, 255, 0.2);
      }
    }
  }
}

.login-options {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;

  .el-checkbox {
    :deep(.el-checkbox__label) {
      color: #606266;
      font-size: 14px;
    }
  }

  .el-link {
    font-size: 14px;
  }
}

.login-button {
  width: 100%;
  height: 48px;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 500;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  transition: all 0.3s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 20px rgba(102, 126, 234, 0.4);
  }

  &:active {
    transform: translateY(0);
  }
}

.login-footer {
  text-align: center;
  margin-top: 30px;

  .register-text {
    font-size: 14px;
    color: #7f8c8d;
    margin: 0;

    .el-link {
      font-size: 14px;
      margin-left: 5px;
    }
  }
}

// 背景装饰
.background-decoration {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: hidden;
}

.decoration-circle {
  position: absolute;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.1);
  animation: float 6s ease-in-out infinite;

  &.circle-1 {
    width: 200px;
    height: 200px;
    top: 10%;
    left: 10%;
    animation-delay: 0s;
  }

  &.circle-2 {
    width: 150px;
    height: 150px;
    top: 60%;
    right: 10%;
    animation-delay: 2s;
  }

  &.circle-3 {
    width: 100px;
    height: 100px;
    bottom: 20%;
    left: 20%;
    animation-delay: 4s;
  }
}

@keyframes float {

  0%,
  100% {
    transform: translateY(0px) rotate(0deg);
  }

  50% {
    transform: translateY(-20px) rotate(180deg);
  }
}

// 响应式设计
@media (max-width: 768px) {
  .login-card {
    width: 90vw;
    padding: 30px 20px;
    margin: 20px;
  }

  .login-header {
    .login-title {
      font-size: 24px;
    }
  }

  .decoration-circle {
    &.circle-1 {
      width: 120px;
      height: 120px;
    }

    &.circle-2 {
      width: 100px;
      height: 100px;
    }

    &.circle-3 {
      width: 80px;
      height: 80px;
    }
  }
}
</style>