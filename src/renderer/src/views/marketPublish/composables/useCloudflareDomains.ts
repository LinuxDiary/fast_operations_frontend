import { computed, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import type { AmplifyAppSnapshot } from '@/types/market-publish';
import type { DnsDomain, DnsRecord } from '@/types/dns';
import { account, cloudflare } from '@/api';
import type { AppSlotKey, SlotOperationStatus } from '../types';

type CfAccountOption = { id: number; name: string; email: string };
type CreateDomainBindTarget = string;
type CreateDomainItem = { name: string; bind_target: CreateDomainBindTarget };
type UpdateSlotOperation = (slot: AppSlotKey, message: string, status?: SlotOperationStatus, progress?: number) => void;
type BoundAmplifyApp = { slot: AppSlotKey; app: AmplifyAppSnapshot } | null;

interface UseCloudflareDomainsOptions {
  getAppForBindTarget: (bindTarget: string) => BoundAmplifyApp;
  getBindIp: () => string;
  createAmplifyCustomDomainForSlot: (
    slot: AppSlotKey,
    app: AmplifyAppSnapshot,
    domainName: string,
    subdomain: string
  ) => Promise<void>;
  onAmplifyCustomDomainCreated?: (slot: AppSlotKey, app: AmplifyAppSnapshot) => Promise<void> | void;
  updateSlotOperation: UpdateSlotOperation;
}

const normalizeDnsRecord = (raw: unknown): DnsRecord => {
  const obj = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const getString = (key: string): string => (typeof obj[key] === 'string' ? (obj[key] as string) : '');
  const getNumber = (key: string): number => (typeof obj[key] === 'number' ? (obj[key] as number) : 0);
  const getBoolean = (key: string): boolean => (typeof obj[key] === 'boolean' ? (obj[key] as boolean) : false);
  const getRecord = (key: string): Record<string, unknown> => {
    const v = obj[key];
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  };
  const getStringArray = (key: string): string[] => {
    const v = obj[key];
    return Array.isArray(v) ? (v.filter(x => typeof x === 'string') as string[]) : [];
  };
  return {
    id: getString('id'),
    ttl: getNumber('ttl'),
    meta: getRecord('meta'),
    name: getString('name'),
    tags: getStringArray('tags'),
    type: getString('type'),
    comment: obj.comment === null ? null : typeof obj.comment === 'string' ? obj.comment : null,
    content: getString('content'),
    proxied: getBoolean('proxied'),
    settings: getRecord('settings'),
    proxiable: getBoolean('proxiable'),
    created_on: getString('created_on'),
    modified_on: getString('modified_on'),
    priority: typeof obj.priority === 'number' ? obj.priority : undefined,
  };
};

export const normalizeCloudflareDomain = (domain: Record<string, unknown>, accountId?: number): DnsDomain => {
  const getString = (key: string, altKey?: string): string => {
    const value = domain[key] ?? (altKey ? domain[altKey] : undefined);
    return typeof value === 'string' ? value : '';
  };
  const getNumber = (key: string, altKey?: string): number => {
    const value = domain[key] ?? (altKey ? domain[altKey] : undefined);
    return typeof value === 'number' ? value : 0;
  };
  const getStringArray = (key: string, altKey?: string): string[] => {
    const value = domain[key] ?? (altKey ? domain[altKey] : undefined);
    return Array.isArray(value) ? value.filter(item => typeof item === 'string') : [];
  };
  const getAnyArray = (key: string, altKey?: string): unknown[] => {
    const value = domain[key] ?? (altKey ? domain[altKey] : undefined);
    return Array.isArray(value) ? value : [];
  };

  return {
    account_id: Number(getNumber('account_id') || accountId || 0),
    id: getString('id', 'zone_id'),
    cfid: getString('cfid', 'id') || getString('zone_id'),
    name: getString('name'),
    status: getString('status') || 'active',
    name_servers: getStringArray('name_servers'),
    original_name_servers: getStringArray('original_name_servers'),
    create_time: getString('create_time', 'created_on'),
    update_time: getString('update_time', 'modified_on'),
    records: getAnyArray('records') as DnsRecord[],
    account_name: getString('account_name'),
    type: getString('type'),
  };
};

const parseCnameVerificationRecord = (record: string): { name: string; content: string } | null => {
  const raw = String(record || '').trim();
  if (!raw) return null;
  const match = raw.match(/^(.+?)\s+CNAME\s+(.+?)\s*$/i);
  if (!match) return null;
  const left = String(match[1] || '')
    .trim()
    .replace(/\.$/, '');
  const right = String(match[2] || '')
    .trim()
    .replace(/\.$/, '');
  if (!left || !right) return null;
  return { name: left, content: right };
};

export const useCloudflareDomains = (options: UseCloudflareDomainsOptions) => {
  const cfAccountList = ref<CfAccountOption[]>([]);
  const cfAccountLoading = ref(false);
  const selectedCfAccountIds = ref<number[]>([]);
  const createdDomains = ref<DnsDomain[]>([]);
  const domainLoading = ref(false);

  const selectedCfAccounts = computed(() => cfAccountList.value.filter(a => selectedCfAccountIds.value.includes(a.id)));

  const dnsRecordsVisibleMap = ref<Record<string, boolean>>({});
  const inlineDnsSubmitting = ref(false);
  const inlineDnsRecordForm = reactive({
    account_id: 0,
    zone_id: '',
    type: 'CNAME',
    name: '',
    content: '',
    ttl: 300,
    proxied: false,
  });

  const createDomainVisible = ref(false);
  const creatingDomain = ref(false);
  const createDomainForm = reactive({
    account_id: undefined as number | undefined,
    domains: [{ name: '', bind_target: '' }] as CreateDomainItem[],
  });

  const isDnsRecordsVisible = (domainId: string): boolean => Boolean(dnsRecordsVisibleMap.value[domainId]);

  const toggleDnsRecords = (domainId: string) => {
    dnsRecordsVisibleMap.value[domainId] = !dnsRecordsVisibleMap.value[domainId];
  };

  const loadDomainsBySelectedAccounts = async () => {
    if (selectedCfAccountIds.value.length === 0) {
      createdDomains.value = [];
      return;
    }
    domainLoading.value = true;
    try {
      const domainGroups = await Promise.all(
        selectedCfAccountIds.value.map(async accountId => {
          const res = await cloudflare.getList({ account_id: accountId, page: 1, size: 999 });
          const list = Array.isArray(res?.list) ? res.list : [];
          return list.map((domain: Record<string, unknown>) => normalizeCloudflareDomain(domain, accountId));
        })
      );
      const domainMap = new Map<string, DnsDomain>();
      domainGroups.flat().forEach(domain => {
        if (domain.id) domainMap.set(`${domain.account_id}:${domain.id}`, domain);
      });
      createdDomains.value = Array.from(domainMap.values());
    } catch {
      ElMessage.error('加载账号下域名失败');
    } finally {
      domainLoading.value = false;
    }
  };

  const loadCfAccounts = async () => {
    cfAccountLoading.value = true;
    try {
      const res = await account.getList({ page: 1, page_size: 999, type: 'cloudflare' });
      cfAccountList.value = (res.list || []).map((a: { id: number; name: string; email: string }) => ({
        id: a.id,
        name: a.name,
        email: a.email,
      }));
    } catch {
      ElMessage.error('加载 Cloudflare 账号列表失败');
    } finally {
      cfAccountLoading.value = false;
    }
  };

  const addCreateDomainRow = () => {
    createDomainForm.domains.push({ name: '', bind_target: '' });
  };

  const openCreateDomainDialog = () => {
    if (selectedCfAccounts.value.length === 0) {
      ElMessage.warning('请先选择 Cloudflare 账号');
      return;
    }
    createDomainForm.account_id = selectedCfAccounts.value[0].id;
    createDomainForm.domains = [{ name: '', bind_target: '' }];
    createDomainVisible.value = true;
  };

  const handleCreateDomain = async () => {
    const accountId = createDomainForm.account_id;
    const items = createDomainForm.domains
      .map(d => ({
        name: String(d.name || '')
          .trim()
          .replace(/\.$/, ''),
        bind_target: d.bind_target,
      }))
      .filter(d => d.name.length > 0);
    const uniqueNames = Array.from(new Set(items.map(d => d.name)));
    if (!accountId || uniqueNames.length === 0) {
      ElMessage.warning('请填写完整信息');
      return;
    }
    creatingDomain.value = true;
    try {
      const failed: string[] = [];
      for (const rawName of uniqueNames) {
        try {
          const res = await cloudflare.createDomain({ account_id: accountId, name: rawName });
          const domain = res && typeof res === 'object' && !Array.isArray(res) ? (res as Record<string, unknown>) : {};
          const domainRaw =
            domain.domain && typeof domain.domain === 'object' && !Array.isArray(domain.domain)
              ? (domain.domain as Record<string, unknown>)
              : domain;
          createdDomains.value.push(normalizeCloudflareDomain({ ...domainRaw, name: rawName, records: [] }, accountId));

          const bindTarget = items
            .filter(d => d.name === rawName && d.bind_target)
            .map(d => d.bind_target)
            .find(x => Boolean(x));
          if (bindTarget) {
            const target = options.getAppForBindTarget(bindTarget);
            if (!target) {
              ElMessage.warning(`域名 ${rawName} 已创建，但未选择对应应用，跳过添加自定义域`);
            } else {
              await options.createAmplifyCustomDomainForSlot(target.slot, target.app, rawName, '');
              await options.onAmplifyCustomDomainCreated?.(target.slot, target.app);
            }
          }
        } catch {
          failed.push(rawName);
        }
      }
      if (failed.length) {
        ElMessage.error(`部分域名创建失败：${failed.join(', ')}`);
      } else {
        ElMessage.success(`已创建 ${uniqueNames.length} 个域名`);
        createDomainVisible.value = false;
      }
    } catch {
      ElMessage.error('创建域名解析失败');
    } finally {
      creatingDomain.value = false;
    }
  };

  const removeDomain = async (domain: DnsDomain) => {
    try {
      await ElMessageBox.confirm(`确定要移除域名 "${domain.name}" 吗？此操作会删除 Cloudflare 中的域。`, '删除确认', {
        confirmButtonText: '确定删除',
        cancelButtonText: '取消',
        type: 'warning',
        confirmButtonClass: 'el-button--danger',
      });
      await cloudflare.deleteDomain({ account_id: Number(domain.account_id), domain_id: domain.id });
      ElMessage.success('域名删除成功');
      await loadDomainsBySelectedAccounts();
    } catch (error) {
      if (error !== 'cancel') ElMessage.error('域名删除失败');
    }
  };

  const startInlineDnsRecord = (domain: { id: string; account_id: number }) => {
    inlineDnsRecordForm.account_id = domain.account_id;
    inlineDnsRecordForm.zone_id = domain.id;
    inlineDnsRecordForm.type = 'CNAME';
    inlineDnsRecordForm.name = '';
    inlineDnsRecordForm.content = '';
    inlineDnsRecordForm.ttl = 300;
    inlineDnsRecordForm.proxied = false;
  };

  const cancelInlineDnsRecord = () => {
    inlineDnsRecordForm.zone_id = '';
  };

  const submitInlineDnsRecord = async () => {
    if (!inlineDnsRecordForm.name.trim() || !inlineDnsRecordForm.content.trim()) {
      ElMessage.warning('请填写 DNS 记录名和记录值');
      return;
    }
    inlineDnsSubmitting.value = true;
    const domain = createdDomains.value.find(item => item.id === inlineDnsRecordForm.zone_id);
    try {
      await cloudflare.createDnsRecord({
        account_id: inlineDnsRecordForm.account_id,
        zone_id: inlineDnsRecordForm.zone_id,
        record: {
          type: inlineDnsRecordForm.type,
          name: inlineDnsRecordForm.name.trim(),
          content: inlineDnsRecordForm.content.trim(),
          ttl: inlineDnsRecordForm.ttl,
          proxied: inlineDnsRecordForm.proxied,
        },
      });
      if (domain && selectedCfAccountIds.value.length) await loadDomainsBySelectedAccounts();
      ElMessage.success('DNS 记录添加成功');
      cancelInlineDnsRecord();
    } catch {
      ElMessage.error('DNS 记录添加失败');
    } finally {
      inlineDnsSubmitting.value = false;
    }
  };

  const handleDeleteDnsRecord = async (domain: DnsDomain, record: DnsRecord) => {
    try {
      await ElMessageBox.confirm(
        `确定要删除 DNS 记录 "${record.name}" (${record.type}) 吗？此操作不可撤销。`,
        '删除确认',
        {
          confirmButtonText: '确定删除',
          cancelButtonText: '取消',
          type: 'warning',
          confirmButtonClass: 'el-button--danger',
        }
      );
      await cloudflare.deleteDnsRecord({
        account_id: Number(domain.account_id),
        zone_id: domain.id,
        record_id: record.id,
      });
      ElMessage.success('DNS 记录删除成功');
      await loadDomainsBySelectedAccounts();
    } catch (error) {
      if (error !== 'cancel') ElMessage.error('DNS 记录删除失败');
    }
  };

  const findCloudflareDomainForFqdn = (fqdn: string): DnsDomain | null => {
    const target = String(fqdn || '')
      .trim()
      .replace(/\.$/, '');
    if (!target) return null;
    const candidates = createdDomains.value.filter(d => {
      const zoneName = String(d.name || '')
        .trim()
        .replace(/\.$/, '');
      return zoneName && (target === zoneName || target.endsWith(`.${zoneName}`));
    });
    return candidates.sort((a, b) => String(b.name || '').length - String(a.name || '').length)[0] || null;
  };

  const createDnsRecordFromAmplifyVerification = async (
    fqdn: string,
    record: string,
    slot?: AppSlotKey,
    recordNameOverride?: string
  ) => {
    const domain = findCloudflareDomainForFqdn(fqdn);
    if (!domain) {
      if (slot) options.updateSlotOperation(slot, `未找到匹配的 Cloudflare 域名：${fqdn}`, 'warning', 88);
      ElMessage.warning('未找到匹配的 Cloudflare 域名，无法自动创建 DNS 记录');
      return;
    }
    const parsed = parseCnameVerificationRecord(record);
    if (!parsed) {
      if (slot) options.updateSlotOperation(slot, '证书验证记录解析失败，需要手动检查', 'warning', 88);
      ElMessage.warning('未能解析证书验证记录，无法自动创建 DNS 记录');
      return;
    }
    Object.assign(inlineDnsRecordForm, {
      account_id: domain.account_id,
      zone_id: domain.id,
      type: 'CNAME',
      name: String(recordNameOverride || parsed.name)
        .trim()
        .replace(/\.$/, ''),
      content: parsed.content,
      ttl: 300,
      proxied: false,
    });

    inlineDnsSubmitting.value = true;
    if (slot) options.updateSlotOperation(slot, `正在写入 ${domain.name} 的证书验证 DNS`, 'running', 86);
    try {
      const res = await cloudflare.createDnsRecord({
        account_id: inlineDnsRecordForm.account_id,
        zone_id: inlineDnsRecordForm.zone_id,
        record: {
          type: inlineDnsRecordForm.type,
          name: inlineDnsRecordForm.name.trim(),
          content: inlineDnsRecordForm.content.trim(),
          ttl: inlineDnsRecordForm.ttl,
          proxied: inlineDnsRecordForm.proxied,
        },
      });
      ElMessage.success('已自动创建证书验证 DNS 记录');

      const resObj = res && typeof res === 'object' && !Array.isArray(res) ? (res as Record<string, unknown>) : {};
      const recordObj =
        resObj.result && typeof resObj.result === 'object' && !Array.isArray(resObj.result)
          ? resObj.result
          : resObj.record && typeof resObj.record === 'object' && !Array.isArray(resObj.record)
            ? resObj.record
            : resObj;
      const createdRecord = normalizeDnsRecord(recordObj);
      const idx = createdDomains.value.findIndex(d => d.id === domain.id);
      if (idx !== -1 && createdRecord.id) {
        const list = Array.isArray(createdDomains.value[idx].records) ? createdDomains.value[idx].records : [];
        createdDomains.value[idx].records = [...list, createdRecord];
      }
      if (slot) options.updateSlotOperation(slot, `证书验证 DNS 已写入 ${domain.name}`, 'success', 100);
      cancelInlineDnsRecord();
    } catch {
      if (slot) options.updateSlotOperation(slot, `DNS 验证记录写入失败：${domain.name}`, 'error', 100);
      ElMessage.error('自动创建 DNS 记录失败');
    } finally {
      inlineDnsSubmitting.value = false;
    }
  };

  const createApiBindARecord = async (domainName: string, slot?: AppSlotKey) => {
    const zoneName = String(domainName || '')
      .trim()
      .replace(/\.$/, '');
    const bindIp = options.getBindIp().trim();
    if (!zoneName) return;
    if (!bindIp) {
      if (slot) options.updateSlotOperation(slot, '未填写绑定 IP，跳过创建 api A 记录', 'warning', 100);
      return;
    }

    const domain = findCloudflareDomainForFqdn(zoneName);
    if (!domain) {
      if (slot) options.updateSlotOperation(slot, `未找到匹配的 Cloudflare 域名：${zoneName}`, 'warning', 100);
      ElMessage.warning('未找到匹配的 Cloudflare 域名，无法自动创建 api A 记录');
      return;
    }

    inlineDnsSubmitting.value = true;
    if (slot) options.updateSlotOperation(slot, `正在写入 ${domain.name} 的 api A 记录`, 'running', 92);
    try {
      const res = await cloudflare.createDnsRecord({
        account_id: domain.account_id,
        zone_id: domain.id,
        record: {
          type: 'A',
          name: `api.${zoneName}`,
          content: bindIp,
          ttl: 300,
          proxied: false,
        },
      });
      ElMessage.success('已自动创建 api A 记录');

      const resObj = res && typeof res === 'object' && !Array.isArray(res) ? (res as Record<string, unknown>) : {};
      const recordObj =
        resObj.result && typeof resObj.result === 'object' && !Array.isArray(resObj.result)
          ? resObj.result
          : resObj.record && typeof resObj.record === 'object' && !Array.isArray(resObj.record)
            ? resObj.record
            : resObj;
      const createdRecord = normalizeDnsRecord(recordObj);
      const idx = createdDomains.value.findIndex(item => item.id === domain.id);
      if (idx !== -1 && createdRecord.id) {
        const list = Array.isArray(createdDomains.value[idx].records) ? createdDomains.value[idx].records : [];
        createdDomains.value[idx].records = [...list, createdRecord];
      }
      if (slot) options.updateSlotOperation(slot, `api A 记录已写入 ${domain.name}`, 'success', 100);
    } catch {
      if (slot) options.updateSlotOperation(slot, `api A 记录写入失败：${domain.name}`, 'warning', 100);
      ElMessage.error('自动创建 api A 记录失败');
    } finally {
      inlineDnsSubmitting.value = false;
    }
  };

  return {
    cfAccountList,
    cfAccountLoading,
    selectedCfAccountIds,
    createdDomains,
    domainLoading,
    selectedCfAccounts,
    dnsRecordsVisibleMap,
    inlineDnsSubmitting,
    inlineDnsRecordForm,
    createDomainVisible,
    creatingDomain,
    createDomainForm,
    isDnsRecordsVisible,
    toggleDnsRecords,
    loadDomainsBySelectedAccounts,
    loadCfAccounts,
    addCreateDomainRow,
    openCreateDomainDialog,
    handleCreateDomain,
    removeDomain,
    startInlineDnsRecord,
    cancelInlineDnsRecord,
    submitInlineDnsRecord,
    handleDeleteDnsRecord,
    createDnsRecordFromAmplifyVerification,
    createApiBindARecord,
    normalizeCloudflareDomain,
  };
};
