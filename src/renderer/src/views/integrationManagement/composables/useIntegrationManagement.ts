import { onMounted, reactive, ref } from 'vue';
import { Delete, Edit, Message, Plus } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { integration } from '@/api';
import emailIcon from '@/assets/icon/integration/email.png';
import linkIcon from '@/assets/icon/integration/link.png';
import messageIcon from '@/assets/icon/integration/message.png';
import telegramIcon from '@/assets/icon/integration/telegram.png';
import type { Param } from '@/types/indexApi';

type Option = { label: string; value: string };

const channelOptions: Option[] = [
  { label: '邮件', value: 'email' },
  { label: '短信', value: 'sms' },
  { label: '飞书 Webhook', value: 'feishu_webhook' },
  { label: 'Telegram', value: 'telegram' },
];
const ownerOptions: Option[] = [
  { label: '用户', value: 'user' },
  { label: '管理员', value: 'admin' },
];
const roleOptions: Option[] = [
  { label: '服务器', value: 'server' },
  { label: 'K8s', value: 'k8s' },
  { label: '发布', value: 'release' },
  { label: '告警', value: 'alarm' },
];
const scopeOptions: Option[] = [
  { label: '项目', value: 'project' },
  { label: 'K8s 集群', value: 'kubernetes_cluster' },
  { label: '云主机', value: 'cloud_instance' },
  { label: '主机', value: 'host' },
  { label: '服务器', value: 'server' },
];
const serviceIcons: Record<string, string> = {
  email: emailIcon,
  sms: messageIcon,
  feishu_webhook: linkIcon,
  telegram: telegramIcon,
};

const compact = <T extends Record<string, any>>(data: T) =>
  Object.fromEntries(
    Object.entries(data).filter(([, value]) => value !== '' && value !== undefined && value !== null)
  ) as T;

const toArray = (res: any) => (Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : []);

const assignForm = (target: any, source: Record<string, any>) => {
  Object.keys(target).forEach(key => delete target[key]);
  Object.assign(target, source);
};

export const useIntegrationManagement = () => {
  const activeTab = ref('services');
  const tableLoading = ref(false);
  const contactLoading = ref(false);
  const responsibilityLoading = ref(false);
  const policyLoading = ref(false);
  const dispatchLoading = ref(false);
  const editRef = ref();
  const listData = ref<any[]>([]);
  const contactList = ref<any[]>([]);
  const responsibilityList = ref<any[]>([]);
  const policyList = ref<any[]>([]);
  const dispatchResult = ref('');
  const dispatchPayloadText = ref('{"message":"测试通知"}');
  const gitlabWebhookPath = '/integration/webhook/gitlab';

  const searchForm = reactive<{ name: string; enabled?: boolean }>({ name: '', enabled: undefined });
  const contactQuery = reactive<Param.integrationContactListReq>({ ownerType: 'user', ownerId: 1 });
  const responsibilityQuery = reactive<Param.integrationResponsibilityListReq>({});
  const policyQuery = reactive<Param.integrationPolicyListReq>({});
  const dispatchForm = reactive<Param.integrationDispatchTestReq>({ eventKey: 'release.failed', projectId: 1 });

  const contactDialogVisible = ref(false);
  const responsibilityDialogVisible = ref(false);
  const policyDialogVisible = ref(false);
  const contactForm = reactive<any>({});
  const responsibilityForm = reactive<any>({});
  const policyForm = reactive<any>({});

  const getServiceIcon = (type: string) => serviceIcons[type] || linkIcon;
  const maskConfigValue = (key: string, value: unknown) =>
    /password|secret|token/i.test(key) ? '******' : String(value ?? '');

  const getData = async () => {
    tableLoading.value = true;
    try {
      const res = await integration.getList(compact({ keyword: searchForm.name, enabled: searchForm.enabled }));
      listData.value = toArray(res);
    } finally {
      tableLoading.value = false;
    }
  };

  const loadContacts = async () => {
    contactLoading.value = true;
    try {
      contactList.value = toArray(
        await integration.getContacts({ ...contactQuery, ownerId: Number(contactQuery.ownerId) })
      );
    } finally {
      contactLoading.value = false;
    }
  };

  const loadResponsibilities = async () => {
    responsibilityLoading.value = true;
    try {
      responsibilityList.value = toArray(await integration.getResponsibilities(compact({ ...responsibilityQuery })));
    } finally {
      responsibilityLoading.value = false;
    }
  };

  const loadPolicies = async () => {
    policyLoading.value = true;
    try {
      policyList.value = toArray(await integration.getPolicies(compact({ ...policyQuery })));
    } finally {
      policyLoading.value = false;
    }
  };

  const createIntegrationHandler = () => editRef.value.open();
  const editIntegrationHandler = (item: any) => editRef.value.open(item);
  const bindEditRef = (instance: any) => {
    editRef.value = instance;
  };
  const getCloseCallBack = () => getData();
  const handleSearchClick = () => getData();
  const handleNestedReset = () => {
    searchForm.name = '';
    searchForm.enabled = undefined;
    getData();
  };
  const handleSwitchChange = async (item: any) => {
    await integration.update({ isc_id: item.isc_id, isc_config: item.isc_config, isc_enabled: item.isc_enabled });
    ElMessage.success('操作成功');
    getData();
  };
  const deleteIntegrationHandler = async (item: any) => {
    await ElMessageBox.confirm(`确认删除集成服务「${item.isc_name}」吗？`, '删除确认');
    await integration.delete(item.isc_id);
    ElMessage.success('删除成功');
    getData();
  };
  const testIntegrationHandler = async (item: any) => {
    const { value } = await ElMessageBox.prompt('请输入测试消息', '测试通知', { inputValue: '集成服务测试通知' });
    const res = await integration.test(item.isc_id, { message: value });
    ElMessage.success(Array.isArray(res) ? '测试请求已发送' : res?.message || '测试请求已发送');
  };

  const openContactDialog = (row?: any) => {
    assignForm(
      contactForm,
      row
        ? {
            ce_id: row.ce_id,
            ownerType: row.owner_type,
            ownerId: row.owner_id,
            channelType: row.channel_type,
            address: row.address,
            isVerified: row.is_verified,
            isEnabled: row.is_enabled,
            isPrimary: row.is_primary,
            remark: row.remark,
          }
        : {
            ...contactQuery,
            channelType: 'email',
            address: '',
            isVerified: false,
            isEnabled: true,
            isPrimary: false,
            remark: '',
          }
    );
    contactDialogVisible.value = true;
  };
  const submitContact = async () => {
    if (!contactForm.ownerType || !contactForm.ownerId || !contactForm.channelType || !contactForm.address) {
      ElMessage.warning('请完善联系人信息');
      return;
    }
    const data = { ...contactForm, ownerId: Number(contactForm.ownerId) };
    contactForm.ce_id ? await integration.updateContact(data) : await integration.createContact(data);
    ElMessage.success('保存成功');
    contactDialogVisible.value = false;
    await loadContacts();
  };
  const deleteContact = async (row: any) => {
    await ElMessageBox.confirm('确认删除该联系人接收端吗？', '删除确认');
    await integration.deleteContact(row.ce_id);
    ElMessage.success('删除成功');
    loadContacts();
  };

  const resetResponsibilityQuery = () => {
    assignForm(responsibilityQuery, {});
    loadResponsibilities();
  };
  const openResponsibilityDialog = (row?: any) => {
    assignForm(
      responsibilityForm,
      row
        ? {
            rb_id: row.rb_id,
            scopeType: row.scope_type,
            scopeId: row.scope_id,
            roleKey: row.role_key,
            principalType: row.principal_type,
            principalId: row.principal_id,
          }
        : { scopeType: 'project', scopeId: '', roleKey: 'release', principalType: 'user', principalId: 1 }
    );
    responsibilityDialogVisible.value = true;
  };
  const submitResponsibility = async () => {
    if (
      !responsibilityForm.scopeType ||
      !responsibilityForm.scopeId ||
      !responsibilityForm.roleKey ||
      !responsibilityForm.principalType ||
      !responsibilityForm.principalId
    ) {
      ElMessage.warning('请完善职责绑定信息');
      return;
    }
    const data = { ...responsibilityForm, principalId: Number(responsibilityForm.principalId) };
    responsibilityForm.rb_id
      ? await integration.updateResponsibility(data)
      : await integration.createResponsibility(data);
    ElMessage.success('保存成功');
    responsibilityDialogVisible.value = false;
    await loadResponsibilities();
  };
  const deleteResponsibility = async (row: any) => {
    await ElMessageBox.confirm('确认删除该职责绑定吗？', '删除确认');
    await integration.deleteResponsibility(row.rb_id);
    ElMessage.success('删除成功');
    loadResponsibilities();
  };

  const resetPolicyQuery = () => {
    assignForm(policyQuery, {});
    loadPolicies();
  };
  const openPolicyDialog = (row?: any) => {
    assignForm(
      policyForm,
      row
        ? {
            np_id: row.np_id,
            eventKey: row.event_key,
            roleKey: row.role_key,
            channelTypes: row.channel_types || [],
            isEnabled: row.is_enabled,
            description: row.description,
          }
        : { eventKey: '', roleKey: 'release', channelTypes: ['feishu_webhook'], isEnabled: true, description: '' }
    );
    policyDialogVisible.value = true;
  };
  const submitPolicy = async () => {
    if (!policyForm.eventKey || !policyForm.roleKey || !policyForm.channelTypes?.length) {
      ElMessage.warning('请完善通知策略信息');
      return;
    }
    policyForm.np_id ? await integration.updatePolicy(policyForm) : await integration.createPolicy(policyForm);
    ElMessage.success('保存成功');
    policyDialogVisible.value = false;
    await loadPolicies();
  };
  const deletePolicy = async (row: any) => {
    await ElMessageBox.confirm('确认删除该通知策略吗？', '删除确认');
    await integration.deletePolicy(row.np_id);
    ElMessage.success('删除成功');
    loadPolicies();
  };

  const testDispatch = async () => {
    if (!dispatchForm.eventKey || !dispatchForm.projectId) {
      ElMessage.warning('请填写事件键和项目 ID');
      return;
    }
    try {
      dispatchLoading.value = true;
      const payload = dispatchPayloadText.value ? JSON.parse(dispatchPayloadText.value) : {};
      const res = await integration.testDispatch(
        compact({ ...dispatchForm, projectId: Number(dispatchForm.projectId), payload })
      );
      dispatchResult.value = JSON.stringify(res, null, 2);
      ElMessage.success('分发测试完成');
    } catch (error: any) {
      if (error instanceof SyntaxError) ElMessage.warning('载荷 JSON 格式不正确');
    } finally {
      dispatchLoading.value = false;
    }
  };

  onMounted(() => {
    getData();
    loadContacts();
    loadResponsibilities();
    loadPolicies();
  });

  return {
    Delete,
    Edit,
    Message,
    Plus,
    activeTab,
    bindEditRef,
    channelOptions,
    contactDialogVisible,
    contactForm,
    contactList,
    contactLoading,
    contactQuery,
    createIntegrationHandler,
    deleteContact,
    deleteIntegrationHandler,
    deletePolicy,
    deleteResponsibility,
    dispatchForm,
    dispatchLoading,
    dispatchPayloadText,
    dispatchResult,
    editIntegrationHandler,
    getCloseCallBack,
    getServiceIcon,
    gitlabWebhookPath,
    handleNestedReset,
    handleSearchClick,
    handleSwitchChange,
    listData,
    loadContacts,
    loadPolicies,
    loadResponsibilities,
    maskConfigValue,
    openContactDialog,
    openPolicyDialog,
    openResponsibilityDialog,
    ownerOptions,
    policyDialogVisible,
    policyForm,
    policyList,
    policyLoading,
    policyQuery,
    principalOptions: ownerOptions,
    resetPolicyQuery,
    resetResponsibilityQuery,
    responsibilityDialogVisible,
    responsibilityForm,
    responsibilityList,
    responsibilityLoading,
    responsibilityQuery,
    roleOptions,
    scopeOptions,
    searchForm,
    submitContact,
    submitPolicy,
    submitResponsibility,
    tableLoading,
    testDispatch,
    testIntegrationHandler,
  };
};
