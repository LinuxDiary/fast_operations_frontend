import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import { nextTick, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useGuideStore } from '@/stores/guide';

/**
 * 操作指引管理器
 * 为每个页面提供首次访问的操作指引
 */
export function useGuide() {
  const router = useRouter();
  const isGuideActive = ref(false);
  const guideStore = useGuideStore();

  /**
   * 检查是否应该显示指引
   * @returns 是否显示指引
   */
  const shouldShowGuide = (): boolean => {
    return guideStore.getGuideEnabled();
  };

  /**
   * 创建driver实例
   */
  const createDriver = (config: any) => {
    return driver({
      showProgress: true,
      showButtons: ['next', 'previous', 'close'],
      nextBtnText: '下一步 →',
      prevBtnText: '← 上一步',
      doneBtnText: '完成',
      closeBtnText: '跳过',
      progressText: '{{current}} / {{total}}',
      ...config,
    });
  };

  /**
   * 服务器管理页面指引
   */
  const serverManageGuide = () => {
    // 检查全局指引开关
    if (!shouldShowGuide()) {
      return;
    }

    const driverObj = createDriver({
      steps: [
        {
          element: '.page_client_config',
          popover: {
            title: '欢迎使用服务器管理',
            description: '这里是服务器管理中心，您可以创建、配置、监控和管理所有服务器资源，支持批量操作和标签分类。',
          },
        },
        {
          element: '.server-actions',
          popover: {
            title: '服务器操作区',
            description: '这里提供了服务器的主要操作功能：创建新服务器和批量管理已有服务器。',
          },
        },
        {
          element: '#create-server-btn',
          popover: {
            title: '创建服务器',
            description: '点击此按钮可以添加新的服务器配置，支持设置服务器名称、IP地址、端口、认证方式等详细信息。',
          },
        },
        {
          element: '.server-batch-actions',
          popover: {
            title: '批量操作功能',
            description:
              '选择多台服务器后，可以进行批量操作：\n• 批量发送命令：同时向多台服务器执行相同命令\n• 批量发送文件：一次性向多台服务器传输文件',
          },
        },
        {
          element: '.server-filters',
          popover: {
            title: '服务器筛选',
            description:
              '使用筛选功能快速找到目标服务器：\n• 全部匹配：显示所有服务器\n• 标签筛选：按标签分类查看服务器',
          },
        },
        {
          element: '.server-table',
          popover: {
            title: '服务器列表',
            description:
              '这里显示所有已配置的服务器信息，包括ID、名称、IP地址、端口、标签、类型和备注。支持多选和展开终端功能。',
          },
        },
        {
          element: '.server-operation-buttons',
          popover: {
            title: '服务器操作功能',
            description:
              '每台服务器都提供丰富的操作选项：\n• 删除：移除服务器配置\n• 修改：编辑服务器信息\n• 克隆：快速复制服务器配置\n• Shell：打开终端连接\n• 打标签：为服务器添加分类标签',
          },
        },
      ],
    });
    driverObj.drive();
  };

  /**
   * 项目管理页面指引
   */
  const projectGuide = () => {
    // 检查全局指引开关
    if (!shouldShowGuide()) {
      return;
    }

    const driverObj = createDriver({
      steps: [
        {
          element: '.page-container',
          popover: {
            title: '欢迎使用项目管理',
            description: '这里是项目管理中心，您可以创建、配置、管理和监控所有项目，支持项目的完整生命周期管理。',
          },
        },
        {
          element: '.project-actions',
          popover: {
            title: '项目操作区',
            description: '这里提供了项目的主要操作功能：创建新项目和导入已有项目配置。',
          },
        },
        {
          element: '#create-project-btn',
          popover: {
            title: '创建项目',
            description: '点击此按钮可以创建新的项目，支持设置项目名称、描述、关联服务器、分组等详细配置信息。',
          },
        },
        {
          element: '#import-project-btn',
          popover: {
            title: '导入项目',
            description: '点击导入按钮可以上传已有的项目配置文件，快速添加项目到系统中。',
          },
        },
        {
          element: '.project-table',
          popover: {
            title: '项目列表',
            description:
              '这里显示所有已创建的项目信息，包括项目ID、名称等详细信息。您可以双击项目行查看详情，或点击ID标签快速复制。',
          },
        },
        {
          element: '.project-operation-buttons',
          popover: {
            title: '项目操作功能',
            description:
              '每个项目都提供丰富的操作选项：\n• 删除：移除不需要的项目\n• 修改：编辑项目配置\n• 克隆：快速复制项目配置\n• 导出：下载项目配置文件\n• 详情：查看项目完整信息',
          },
        },
        {
          element: '.project-pagination',
          popover: {
            title: '分页导航',
            description: '当项目数量较多时，可以使用分页功能浏览所有项目，支持跳转到指定页面和调整每页显示数量。',
          },
        },
      ],
    });
    driverObj.drive();
  };

  /**
   * 模板管理页面指引
   */
  const templateGuide = () => {
    // 检查全局指引开关
    if (!shouldShowGuide()) {
      return;
    }

    const driverObj = createDriver({
      steps: [
        {
          element: '.template-container',
          popover: {
            title: '欢迎使用模板管理',
            description: '这里是客户端配置模板的管理中心，您可以创建、编辑、导入导出配置模板，提高配置效率。',
          },
        },
        {
          element: '.template-actions',
          popover: {
            title: '模板操作区',
            description: '这里提供了模板的主要操作功能：添加新模板和导入已有模板文件。',
          },
        },
        {
          element: '#add-template-btn',
          popover: {
            title: '添加模板',
            description: '点击此按钮可以创建新的配置模板，支持自定义模板名称、版本和配置内容。',
          },
        },
        {
          element: '#import-template-btn',
          popover: {
            title: '导入模板',
            description: '点击导入按钮可以上传已有的模板文件，快速添加模板配置。',
          },
        },
        {
          element: '.template-table',
          popover: {
            title: '模板列表',
            description:
              '这里显示所有已创建的模板，包括模板ID、名称、版本、类型等详细信息。您可以查看每个模板的基本属性。',
          },
        },
        {
          element: '.template-operation-buttons',
          popover: {
            title: '模板操作功能',
            description:
              '每个模板都提供丰富的操作选项：\n• 删除：移除不需要的模板\n• 修改：编辑模板配置\n• 克隆：快速复制模板\n• 导出：下载模板文件',
          },
        },
        {
          element: '.template-pagination',
          popover: {
            title: '分页导航',
            description: '当模板数量较多时，可以使用分页功能浏览所有模板，支持跳转到指定页面和调整每页显示数量。',
          },
        },
      ],
    });
    driverObj.drive();
  };

  /**
   * 云主机页面指引
   */
  const cloudHostGuide = () => {
    // 检查全局指引开关
    if (!shouldShowGuide()) {
      return;
    }

    const driverObj = createDriver({
      steps: [
        {
          element: '.cloud-host-container',
          popover: {
            title: '欢迎使用云主机管理',
            description: '这里是云主机管理中心，您可以创建、配置、监控和管理所有云主机实例，支持批量操作和终端连接。',
          },
        },
        {
          element: '.host-actions',
          popover: {
            title: '云主机操作区',
            description: '这里提供了云主机的主要操作功能：创建新的云主机实例和批量发送命令到多个主机。',
          },
        },
        {
          element: '#create-host-btn',
          popover: {
            title: '创建云主机',
            description: '点击此按钮可以创建新的云主机实例，支持选择不同的系统类型、实例规格和网络配置。',
          },
        },
        {
          element: '#batch-command-btn',
          popover: {
            title: '批量发送命令',
            description: '选择多个云主机后，可以使用此功能向所有选中的主机同时发送命令，提高运维效率。',
          },
        },
        {
          element: '.host-table',
          popover: {
            title: '云主机列表',
            description:
              '这里显示所有云主机的详细信息，包括实例ID、状态、IP地址、系统类型等。您可以展开行查看终端或选择多个主机进行批量操作。',
          },
        },
        {
          element: '.host-operation-buttons',
          popover: {
            title: '主机操作功能',
            description:
              '每个云主机都提供完整的管理操作：\n• 终止：删除云主机实例\n• 修改：编辑主机配置\n• 启动/关闭：控制主机运行状态\n• 重启：重新启动主机\n• 刷新：更新主机状态\n• Shell：打开终端连接',
          },
        },
        {
          element: '.host-pagination',
          popover: {
            title: '分页导航',
            description: '当云主机数量较多时，可以使用分页功能浏览所有主机，支持跳转到指定页面和调整每页显示数量。',
          },
        },
      ],
    });
    driverObj.drive();
  };

  /**
   * 云打包页面指引
   */
  const cloudBuildGuide = () => {
    // 检查全局指引开关
    if (!shouldShowGuide()) {
      return;
    }

    const driverObj = createDriver({
      steps: [
        {
          element: '.build-container',
          popover: {
            title: '欢迎使用云打包服务',
            description: '这里是云打包管理中心，您可以选择合适的打包服务器进行项目构建，查看打包任务和管理构建流程。',
          },
        },
        {
          element: '.build-search',
          popover: {
            title: '服务器搜索',
            description: '使用搜索功能可以快速找到指定名称的打包服务器，支持模糊匹配服务器主机名。',
          },
        },
        {
          element: '#build-search-input',
          popover: {
            title: '搜索输入框',
            description: '在此输入服务器名称进行搜索，系统会实时过滤显示匹配的服务器列表。',
          },
        },
        {
          element: '.build-servers',
          popover: {
            title: '打包服务器列表',
            description:
              '这里显示所有可用的打包服务器，每个服务器卡片展示了主机名、IP地址、系统类型、CPU使用率、内存和磁盘信息。',
          },
        },
        {
          element: '.build-server-card',
          popover: {
            title: '服务器信息卡片',
            description: '点击服务器卡片可以查看该服务器的打包任务列表，卡片显示了服务器的详细配置信息和实时状态。',
          },
        },
        {
          element: '.build-task-container',
          popover: {
            title: '任务管理区域',
            description: '选择服务器后进入任务管理界面，可以查看该服务器上的所有打包任务，监控构建进度和结果。',
          },
        },
        {
          element: '#back-to-list-btn',
          popover: {
            title: '返回服务器列表',
            description: '点击此按钮可以返回到服务器选择界面，重新选择其他打包服务器。',
          },
        },
      ],
    });
    driverObj.drive();
  };

  /**
   * 域名解析页面指引
   */
  const dnsGuide = () => {
    // 检查全局指引开关
    if (!shouldShowGuide()) {
      return;
    }

    const driverObj = createDriver({
      steps: [
        {
          element: '.dns-container',
          popover: {
            title: '欢迎使用域名解析管理',
            description: '这里是域名解析管理中心，您可以管理所有域名的DNS配置，包括A记录、CNAME记录等各种解析类型。',
          },
        },
        {
          element: '.dns-actions',
          popover: {
            title: '域名操作区',
            description: '这里提供了域名解析的主要操作功能，可以创建新的域名解析配置。',
          },
        },
        {
          element: '#create-dns-btn',
          popover: {
            title: '创建域名解析',
            description: '点击此按钮可以添加新的域名解析记录，支持配置各种类型的DNS记录。',
          },
        },
        {
          element: '.dns-table',
          popover: {
            title: '域名解析列表',
            description:
              '这里显示所有已配置的域名信息，包括域名名称、DNS服务器、注册时间、到期时间、注册商、域名状态和分组信息。',
          },
        },
        {
          element: '.dns-operation-buttons',
          popover: {
            title: '域名操作功能',
            description:
              '每个域名都提供便捷的管理操作：\n• 修改：编辑域名解析配置\n• 详情：查看域名的完整信息和解析记录',
          },
        },
        {
          element: '.dns-pagination',
          popover: {
            title: '分页导航',
            description: '当域名数量较多时，可以使用分页功能浏览所有域名，支持跳转到指定页面和调整每页显示数量。',
          },
        },
      ],
    });
    driverObj.drive();
  };

  /**
   * 日志管理页面指引
   */
  const logGuide = () => {
    // 检查全局指引开关
    if (!shouldShowGuide()) {
      return;
    }

    const driverObj = createDriver({
      steps: [
        {
          element: '.log-container',
          popover: {
            title: '欢迎使用日志管理',
            description: '这里是日志管理中心，您可以查看和分析系统运行日志，监控命令执行状态，追踪系统操作记录。',
          },
        },
        {
          element: '.log-table',
          popover: {
            title: '日志记录列表',
            description:
              '这里显示所有的系统日志记录，包括命令ID、执行的命令内容、开始时间、结束时间等详细信息。您可以双击行查看详情。',
          },
        },
        {
          element: '.log-operation-buttons',
          popover: {
            title: '日志操作功能',
            description: '点击详情按钮可以查看日志的完整信息，包括命令输出、错误信息和执行时间等详细内容。',
          },
        },
        {
          element: '.log-pagination',
          popover: {
            title: '分页导航',
            description:
              '当日志记录较多时，可以使用分页功能浏览所有日志，支持跳转到指定页面和调整每页显示数量，便于查找特定时间段的日志。',
          },
        },
      ],
    });
    driverObj.drive();
  };

  /**
   * 使用说明页面指引
   */
  const manualGuide = () => {
    // 检查全局指引开关
    if (!shouldShowGuide()) {
      return;
    }

    const driverObj = createDriver({
      steps: [
        {
          element: '.manual-container',
          popover: {
            title: '使用说明',
            description: '这里提供了详细的系统使用说明和帮助文档。',
          },
        },
        {
          element: '.manual-content',
          popover: {
            title: '文档内容',
            description: '浏览各个功能模块的详细使用说明。',
          },
        },
      ],
    });
    driverObj.drive();
  };

  /**
   * 根据路由启动对应的指引
   */
  const startGuideByRoute = (routeName: string) => {
    const guideMap: Record<string, () => void> = {
      serverManage: serverManageGuide,
      project: projectGuide,
      clientConfigTemplate: templateGuide,
      cloudHost: cloudHostGuide,
      cloudBuild: cloudBuildGuide,
      cloudDns: dnsGuide,
      log: logGuide,
      manual: manualGuide,
    };

    const guide = guideMap[routeName];
    if (guide) {
      isGuideActive.value = true;
      guide();
    }
  };

  /**
   * 检查是否需要显示指引
   */
  const checkAndStartGuide = (routeName: string) => {
    // 首先检查全局指引开关
    if (!shouldShowGuide()) {
      return;
    }

    const visitedKey = `guide_visited_${routeName}`;
    const hasVisited = localStorage.getItem(visitedKey);

    if (!hasVisited) {
      // 延迟执行，确保页面元素已渲染
      // setTimeout(() => {
      nextTick(() => {
        startGuideByRoute(routeName);
        localStorage.setItem(visitedKey, 'true');
      });
      // }, 500)
    }
  };

  /**
   * 项目创建抽屉指引
   */
  const projectCreateDrawerGuide = () => {
    // 检查全局指引开关
    if (!shouldShowGuide()) {
      return;
    }

    const driverObj = createDriver({
      steps: [
        {
          element: '.create-project .el-drawer__header',
          popover: {
            title: '欢迎使用项目创建功能',
            description:
              '这里是项目创建界面，您可以基于预定义的模板快速创建项目配置。项目创建包括基本信息设置、服务器关联、分组管理和配置参数等步骤，帮助您高效管理项目部署。',
          },
        },
        {
          element: '.create-project .project-template-field',
          popover: {
            title: '选择配置模板',
            description:
              '首先选择项目使用的配置模板。模板定义了项目的配置结构、字段类型和验证规则。不同的模板适用于不同类型的项目（如Web应用、API服务、数据库等）。选择合适的模板可以大大简化后续配置工作。',
          },
        },
        {
          element: '.create-project .project-name-field',
          popover: {
            title: '设置项目名称',
            description:
              '输入项目的配置名称，这将作为项目的唯一标识符。建议使用有意义的名称，如"生产环境-用户服务"、"测试环境-订单系统"等，便于在项目列表中快速识别和管理。',
          },
        },
        {
          element: '.create-project .project-path-field',
          popover: {
            title: '配置项目路径',
            description:
              '设置项目在服务器上的部署路径。这个路径将作为项目文件的根目录，确保路径的正确性和权限。例如：/var/www/myapp 或 /home/user/projects/myproject。路径应该是绝对路径且服务器上存在。',
          },
        },
        {
          element: '.create-project .project-hosts-field',
          popover: {
            title: '关联服务器主机',
            description:
              '选择项目需要部署的服务器主机，支持多选。您可以选择：\n• 单个服务器：适用于简单部署\n• 多个服务器：适用于负载均衡或多环境部署\n• 集群服务器：适用于分布式应用\n确保选择的服务器已正确配置且可访问。',
          },
        },
        {
          element: '.create-project .project-groups-field',
          popover: {
            title: '服务器分组管理',
            description:
              '创建和管理服务器分组，实现精细化的部署控制。您可以：\n• 按环境分组（开发、测试、生产）\n• 按功能分组（前端、后端、数据库）\n• 按地域分组（北京、上海、广州）\n每个分组可以配置不同的执行指令和部署策略。',
          },
        },
        {
          element: '.create-project .el-drawer__footer',
          popover: {
            title: '完成项目创建',
            description:
              '确认所有配置信息无误后，点击"确定"按钮保存项目设置。项目创建成功后，您可以在项目列表中查看和管理，也可以进行部署、监控等操作。如需修改配置，可随时编辑项目信息。',
          },
        },
      ],
    });
    driverObj.drive();
  };

  /**
   * 模板创建抽屉指引
   */
  const templateCreateDrawerGuide = () => {
    // 检查全局指引开关
    if (!shouldShowGuide()) {
      return;
    }

    const driverObj = createDriver({
      steps: [
        {
          element: '.tmp-drawer .el-drawer__header',
          popover: {
            title: '欢迎使用模板创建功能',
            description:
              '这里是配置模板创建界面。通过创建模板，您可以定义标准化的配置结构，提高项目配置的效率和一致性。模板支持自定义字段、全局变量和文件管理等功能。',
          },
        },
        {
          element: '.tmp-drawer .template-name-field',
          popover: {
            title: '设置模板名称',
            description:
              '请输入模板的名称，建议使用具有描述性的名称，如"Web应用模板"、"数据库配置模板"等，便于后续识别和使用。名称应该简洁明了，体现模板的用途。',
          },
        },
        {
          element: '.tmp-drawer .template-version-field',
          popover: {
            title: '版本管理',
            description:
              '设置模板的版本号，推荐使用语义化版本号格式（如1.0.0）。版本号有助于跟踪模板的更新历史，便于版本控制和回滚操作。',
          },
        },
        {
          element: '.tmp-drawer .template-type-field',
          popover: {
            title: '选择模板类型',
            description:
              '选择适合的模板类型。不同类型的模板具有不同的特性和适用场景：\n• 基础模板：适用于简单配置\n• 高级模板：支持复杂的嵌套配置\n• 专用模板：针对特定技术栈优化',
          },
        },
        {
          element: '.tmp-drawer .template-global-vars-field',
          popover: {
            title: '配置全局变量',
            description:
              '定义模板中可以使用的全局变量，如环境配置、通用路径、默认值等。这些变量可以在整个模板中引用，提高配置的灵活性和可维护性。支持JSON格式的变量定义。',
          },
        },
        {
          element: '.tmp-drawer .template-field-builder',
          popover: {
            title: '字段构建器',
            description:
              '这是核心的字段配置区域。您可以：\n• 添加各种类型的表单字段（文本、数字、选择器等）\n• 设置字段的验证规则和默认值\n• 配置字段间的依赖关系\n• 预览字段效果\n拖拽字段可以调整顺序，点击字段可以编辑属性。',
          },
        },

        {
          element: '.tmp-drawer .template-action-header',
          popover: {
            title: '指令管理',
            description:
              '这里是模板的指令管理区域。指令是模板执行时的核心逻辑，您可以创建多个指令组，每个指令组包含多个脚本。点击"添加"按钮可以创建新的指令组。',
          },
        },
        {
          element: '.tmp-drawer .template-action-menu',
          popover: {
            title: '指令列表',
            description:
              '左侧显示所有已创建的指令组。每个指令组都有名称和描述，点击可以查看该指令组下的脚本列表。您可以编辑或删除不需要的指令组。',
          },
        },
        {
          element: '.tmp-drawer .template-script-header',
          popover: {
            title: '脚本管理',
            description:
              '选择指令组后，可以在此区域管理该指令组下的脚本。点击"添加脚本"可以为当前指令组创建新的执行脚本，支持多种脚本类型（shell、javascript、ansible等）。',
          },
        },
        {
          element: '.tmp-drawer .template-script-card',
          popover: {
            title: '脚本详情',
            description:
              '每个脚本卡片显示脚本的基本信息，包括执行顺序、名称和描述。您可以：\n• 编辑脚本：修改脚本内容、参数和配置\n• 删除脚本：移除不需要的脚本\n• 调整顺序：通过排序字段控制执行顺序',
          },
        },
        {
          element: '.tmp-drawer .template-file-list-title',
          popover: {
            title: '文件管理',
            description:
              '管理模板相关的文件资源，如配置文件、脚本文件、文档等。支持文件上传、下载和删除操作。这些文件可以作为模板的一部分，在项目创建时自动应用。',
          },
        },
        {
          element: '.tmp-drawer .template-footer-actions',
          popover: {
            title: '保存模板',
            description:
              '确认所有配置无误后，点击"确定"按钮保存模板。保存后的模板可以在项目创建时选择使用，也可以在模板管理页面进行编辑和维护。',
          },
        },
      ],
    });
    driverObj.drive();
  };

  /**
   * 服务器编辑抽屉指引
   */
  const serverEditDrawerGuide = () => {
    // 检查全局指引开关
    if (!shouldShowGuide()) {
      return;
    }

    const driverObj = createDriver({
      steps: [
        {
          element: '.server-edit-drawer',
          popover: {
            title: '欢迎使用服务器编辑',
            description: '这里是服务器编辑界面，您可以配置服务器的基本信息、连接参数和认证方式。',
          },
        },
        {
          element: '.server-edit-drawer .server-name-field',
          popover: {
            title: '服务器名称',
            description: '为您的服务器设置一个易于识别的名称，便于后续管理和查找。',
          },
        },
        {
          element: '.server-edit-drawer .server-user-field',
          popover: {
            title: '用户名',
            description: '输入用于SSH连接的用户名，通常为root或其他管理员账户。',
          },
        },
        {
          element: '.server-edit-drawer .server-auth-field',
          popover: {
            title: '认证方式',
            description: '选择服务器认证方式：密码认证或密钥认证，推荐使用密钥认证提高安全性。',
          },
        },
        {
          element: '.server-edit-drawer .server-ip-field',
          popover: {
            title: '服务器IP地址',
            description: '输入服务器的IP地址，这是连接服务器的关键信息。',
          },
        },
        {
          element: '.server-edit-drawer .server-port-field',
          popover: {
            title: 'SSH端口',
            description: '设置SSH连接端口，默认为22，根据服务器配置进行调整。',
          },
        },
        {
          element: '.server-edit-drawer .el-drawer__footer',
          popover: {
            title: '保存配置',
            description: '确认所有服务器配置无误后，点击确定按钮保存服务器信息。',
          },
        },
      ],
    });
    driverObj.drive();
  };

  /**
   * 重置所有指引状态（用于测试）
   * 包括页面指引和抽屉指引状态
   */
  const resetAllGuides = () => {
    // 重置页面指引状态
    const routes = [
      'serverManage',
      'project',
      'clientConfigTemplate',
      'cloudHost',
      'cloudBuild',
      'cloudDns',
      'log',
      'manual',
    ];
    routes.forEach(route => {
      localStorage.removeItem(`guide_visited_${route}`);
    });

    // 重置抽屉指引状态
    const drawerGuides = [
      'server_edit_drawer',
      'cloud_host_edit_drawer',
      'dns_edit_drawer',
      'project_create_drawer',
      'template_create_drawer',
    ];
    drawerGuides.forEach(drawer => {
      localStorage.removeItem(`${drawer}_guide_visited`);
    });

    // 重置服务器编辑抽屉指引状态（使用不同的key格式）
    localStorage.removeItem('server_edit_drawer_guide_visited');

    console.log('所有指引状态已重置，包括页面指引和抽屉指引');
  };

  return {
    isGuideActive,
    startGuideByRoute,
    checkAndStartGuide,
    resetAllGuides,
    createDriver,
    projectCreateDrawerGuide,
    templateCreateDrawerGuide,
    serverEditDrawerGuide,
  };
}
