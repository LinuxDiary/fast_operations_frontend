<template>
  <div class="login-container">
    <div class="login-home-header">
      <img src="@/assets/login/login-logo.png" alt="" />
      <div class="login-home-header-right">
        <!-- 线路管理组件 - 仅在Electron环境中显示 -->
        <el-icon
          size="24"
          color="#67c23a"
          title="设置"
          style="margin-right: 12px; cursor: pointer; -webkit-app-region: no-drag"
          @click="openSettings"
        >
          <img style="width: 36px; height: 36px" :src="home_set" alt="" />
        </el-icon>
        <el-divider direction="vertical" />
        <RouteManager />
        <WindowControls />
      </div>
    </div>
    <div class="login-body">
      <div class="login-lottie">
        <LottieWeb :animationData="loginLottie" :width="930" :height="797" />
      </div>
      <div class="login-wrapper">
        <div class="login-card">
          <!-- 登录头部 -->
          <div class="login-header">
            <div class="logo">
              <img src="@/assets/login/login-title.png" alt="Logo" class="logo-img" />
            </div>
            <div class="login-title">
              <img src="@/assets/login/login-v.png" alt="Logo" class="logo-img" />
            </div>
          </div>

          <!-- 登录表单 -->
          <el-form
            ref="loginFormRef"
            :model="loginForm"
            :rules="loginRules"
            class="login-form"
            @keyup.enter="handleLogin"
          >
            <span class="login-form-title"> 账号 </span>
            <el-form-item prop="username">
              <GlowBorder :glow-color="'#00d4aa'" :glow-radius="120">
                <el-input
                  v-model="loginForm.username"
                  placeholder="请输入账号"
                  size="large"
                  clearable
                  style="width: 100%"
                >
                  <template #prefix>
                    <div class="input-prefix">
                      <el-icon size="20">
                        <User />
                      </el-icon>
                    </div>
                  </template>
                </el-input>
                <!-- <input type="text" v-model="loginForm.username" placeholder="请输入账号" size="large" prefix-icon="User" clearable /> -->
              </GlowBorder>
            </el-form-item>
            <span class="login-form-title"> 密码 </span>
            <el-form-item prop="password">
              <GlowBorder :glow-color="'#00d4aa'" :glow-radius="120">
                <el-input
                  v-model="loginForm.password"
                  type="password"
                  placeholder="请输入密码"
                  size="large"
                  show-password
                  clearable
                >
                  <template #prefix>
                    <div class="input-prefix">
                      <el-icon size="20">
                        <Lock />
                      </el-icon>
                    </div>
                  </template>
                </el-input>
              </GlowBorder>
            </el-form-item>
            <span class="login-form-title"> 验证码 </span>
            <el-form-item prop="code">
              <GlowBorder :glow-color="'#00d4aa'" :glow-radius="120">
                <el-input v-model="loginForm.code" placeholder="请输入验证码" size="large" clearable>
                  <template #prefix>
                    <div class="input-prefix">
                      <el-icon size="20">
                        <Iphone />
                      </el-icon>
                    </div>
                  </template>
                </el-input>
              </GlowBorder>
            </el-form-item>

            <el-form-item>
              <div class="login-options">
                <el-checkbox v-model="loginForm.rememberMe"> 记住密码 </el-checkbox>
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
    </div>
  </div>
  <SettingsWindow v-model:visible="showSettings" />
</template>

<script setup lang="ts">
import { reactive, ref, watch, computed } from 'vue';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import { useRouter } from 'vue-router';
import { Login } from '@/api';
import { useUserStore } from '@/stores/user';
import { useRoutesStore } from '@/stores/routes';
import { socketInitializer } from '@/utils/socketInit';
import loginLottie from '@/assets/login/login-animate.json';
import LottieWeb from '@/components/LottieWeb/index.vue';
import GlowBorder from '@/components/GlowBorder/index.vue';
import WindowControls from '@/components/WindowControls/index.vue';
import RouteManager from '@/components/RouteManager/index.vue';
import SettingsWindow from '@/components/SettingsWindow/index.vue';

const router = useRouter();
const loginFormRef = ref<FormInstance>();
const loading = ref(false);
import home_set from '@/assets/home/home_set.png';
// 设置窗口显示状态
const showSettings = ref(false);
// 打开设置窗口
const openSettings = () => {
  showSettings.value = true;
};
// 登录表单数据
const loginForm = reactive({
  username: '',
  password: '',
  code: '',
  rememberMe: false,
});

// 表单验证规则
const loginRules: FormRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
};
const userStore = useUserStore();
const routesStore = useRoutesStore();

/**
 * 处理登录逻辑
 */
const handleLogin = async () => {
  if (!loginFormRef.value) return;

  try {
    // 表单验证
    await loginFormRef.value.validate();

    loading.value = true;

    const res = await Login(loginForm);

    const activeId = routesStore.activeRoute.value?.id ?? localStorage.getItem('activeRouteId') ?? 'default';
    userStore.setTokenForRoute(activeId, res.token);
    userStore.useTokenForRoute(activeId);
    userStore.setUsername(res.username);

    // 保存与线路绑定的第三方登录凭据（仅保存有值的）
    userStore.setAuthArtifactsForRoute(activeId, {
      openObserveAuthToken: res.cookies?.auth_tokens ?? '',
      rainbondToken: res.cookies?.token ?? '',
      userInfo:
        typeof res.localStorage?.userInfo === 'string'
          ? (res.localStorage?.userInfo ?? '')
          : JSON.stringify(res.localStorage?.userInfo ?? {}),
    });

    // 登录成功后处理记住密码
    handleRememberPassword();

    // 登录成功后初始化Socket连接
    await socketInitializer.checkTokenAndInitialize();

    // 登录后强制刷新一次用户信息（pages/is_super），确保菜单与权限立刻生效
    await userStore.getUserInfo();

    ElMessage.success('登录成功！');

    // 跳转到主页面
    router.push('/');
  } catch (error) {
    console.error('登录失败:', error);
  } finally {
    loading.value = false;
  }
};

/**
 * 处理记住密码功能
 */
const handleRememberPassword = () => {
  if (loginForm.rememberMe) {
    // 保存用户名和密码到localStorage
    localStorage.setItem('rememberedUsername', loginForm.username);
    localStorage.setItem('rememberedPassword', loginForm.password);
    localStorage.setItem('rememberMe', 'true');
  } else {
    // 清除保存的用户名和密码
    localStorage.removeItem('rememberedUsername');
    localStorage.removeItem('rememberedPassword');
    localStorage.removeItem('rememberMe');
  }
};

// 页面加载时检查是否有记住的用户信息
const checkRememberedUser = () => {
  const rememberMe = localStorage.getItem('rememberMe');
  const rememberedUsername = localStorage.getItem('rememberedUsername');
  const rememberedPassword = localStorage.getItem('rememberedPassword');

  if (rememberMe === 'true' && rememberedUsername && rememberedPassword) {
    loginForm.username = rememberedUsername;
    loginForm.password = rememberedPassword;
    loginForm.rememberMe = true;
  }
};

// 监听记住密码选项的变化
watch(
  () => loginForm.rememberMe,
  newValue => {
    if (!newValue) {
      // 当用户取消勾选记住密码时，立即清除保存的信息
      localStorage.removeItem('rememberedUsername');
      localStorage.removeItem('rememberedPassword');
      localStorage.removeItem('rememberMe');
    }
  }
);

// 初始化
checkRememberedUser();
</script>

<style scoped lang="scss">
.login-container {
  position: relative;
  width: 100vw;
  height: 100vh;
  // background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  flex-direction: column;
  // align-items: center;
  // justify-content: center;
  overflow: hidden;

  .login-home-header {
    height: 58px;
    background: #fff;
    display: flex;
    justify-content: space-between;
    align-items: center;
    -webkit-app-region: drag;

    img {
      height: 58px;
    }

    .login-home-header-right {
      display: flex;
      align-items: center;
    }
  }

  .login-body {
    flex: 1;
    background-image: url('@/assets/login/login-back.png');
    background-size: 100% 100%;
    background-position: center;
    display: flex;
    justify-content: center;
    align-items: center;
    padding-top: 5vh;
    min-height: calc(100vh - 58px);
    overflow: hidden;
  }
}

.login-lottie {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}
@media (max-width: 1200px) {
  .login-lottie {
    display: none;
  }
}
.login-wrapper {
  position: relative;
  z-index: 10;
  flex-shrink: 0;
}

.login-card {
  width: 448px;
  padding: 30px;
  margin-top: 2vh;
  margin-right: 80px;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 16px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.login-header {
  // text-align: center;
  // margin-bottom: 30px;
  margin-top: 40px;

  .logo {
    // margin-bottom: 20px;

    .logo-img {
      width: 128px;
      // height: 60px;
    }
  }

  .login-title {
    display: flex;
    margin-top: 14px;

    img {
      width: 80px;
    }
  }

  .login-subtitle {
    font-size: 14px;
    color: #7f8c8d;
    margin: 0;
  }
}

.login-form {
  margin-top: 40px;

  .login-form-title {
    font-family:
      PingFang SC,
      PingFang SC;
    font-weight: 500;
    font-size: 16px;
    color: #000000;
    display: inline-block;
    margin-bottom: 8px;
  }

  .el-form-item {
    margin-bottom: 20px;

    :deep(.el-input__wrapper) {
      border-radius: 10px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
      border: 1px solid #e1e8ed;
      transition: all 0.3s ease;

      &:hover {
        border-color: #e1e8ed;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
      }

      &.is-focus {
        border-color: #e1e8ed;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        outline: none;
      }
    }

    :deep(.el-input__inner) {
      outline: none;

      &:focus {
        outline: none;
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
  height: 40px;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 500;
  margin-bottom: 30px;
  // background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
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

.input-prefix {
  display: flex;
  align-items: center;
  border-right: 1px solid #e1e8ed;
  padding-right: 10px;
  margin-right: 10px;
}

// 背景装饰

// 响应式设计
// Electron桌面端适配
@media (min-width: 1400px) and (min-height: 900px) {
  .login-body {
    padding-top: 3vh;
  }

  .login-card {
    margin-right: 120px;
    padding: 35px;
  }

  .login-lottie {
    :deep(.lottie-container) {
      transform: scale(0.9);
    }
  }
}

// 中等桌面端适配
@media (min-width: 1200px) and (max-width: 1399px) {
  .login-body {
    padding-top: 2vh;
  }

  .login-card {
    margin-right: 60px;
    padding: 25px;
    width: 400px;
  }

  .login-lottie {
    :deep(.lottie-container) {
      transform: scale(0.8);
    }
  }
}

// 小桌面端适配
@media (min-width: 1000px) and (max-width: 1199px) {
  .login-body {
    padding-top: 1vh;
    flex-direction: column;
    align-items: center;
  }

  .login-lottie {
    margin-bottom: 20px;

    :deep(.lottie-container) {
      transform: scale(0.6);
    }
  }

  .login-card {
    margin-right: 0;
    margin-top: 0;
    width: 380px;
    padding: 25px;
  }
}

// 移动端适配
@media (max-width: 768px) {
  .login-body {
    flex-direction: column;
    padding-top: 2vh;
    align-items: center;
  }

  .login-lottie {
    display: none; // 移动端隐藏动画
  }

  .login-card {
    width: 90vw;
    padding: 30px 20px;
    margin: 20px 0;
  }

  .login-header {
    .login-title {
      font-size: 24px;
    }
  }
}

// 超小屏幕适配
@media (max-height: 700px) {
  .login-body {
    padding-top: 1vh;
  }

  .login-card {
    margin-top: 1vh;
    padding: 20px;
  }

  .login-header {
    margin-top: 20px;
  }

  .login-form {
    margin-top: 20px;
  }
}
</style>
