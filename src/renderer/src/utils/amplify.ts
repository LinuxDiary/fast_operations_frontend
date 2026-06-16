import type { AmplifyAppSnapshot } from '@/types/market-publish';

type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const getFrom = (primary: UnknownRecord, secondary: UnknownRecord, key: string, altKey?: string): unknown =>
  primary[key] ?? (altKey ? primary[altKey] : undefined) ?? secondary[key] ?? (altKey ? secondary[altKey] : undefined);

const toStringOrEmpty = (value: unknown): string => (typeof value === 'string' ? value : '');
const toStringOrUndefined = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined);

const parseEpochMs = (value: unknown): number | undefined => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;

  if (/^-?\d+$/.test(trimmed)) {
    const n = Number(trimmed);
    if (!Number.isFinite(n)) return undefined;
    return n < 1e12 ? n * 1000 : n;
  }

  const t = Date.parse(trimmed);
  return Number.isNaN(t) ? undefined : t;
};

export const normalizeAmplifyAppSnapshot = (
  input: unknown,
  fallback: { aws_account_id: number; region: string }
): AmplifyAppSnapshot | null => {
  if (!isRecord(input)) return null;

  const appJsonRaw = input.app_json;
  const appJson = isRecord(appJsonRaw) ? appJsonRaw : null;
  const raw = appJson ?? input;

  const awsAccountIdRaw = getFrom(input, raw, 'aws_account_id', 'awsAccountId');
  const regionRaw = getFrom(input, raw, 'region');

  const appId = toStringOrEmpty(getFrom(raw, input, 'appId', 'app_id'));
  const name = toStringOrEmpty(getFrom(raw, input, 'name'));
  const defaultDomain = toStringOrEmpty(getFrom(raw, input, 'defaultDomain', 'default_domain'));
  const platform = toStringOrUndefined(getFrom(raw, input, 'platform'));
  const appArn = toStringOrUndefined(getFrom(raw, input, 'appArn', 'app_arn'));
  const repository = toStringOrUndefined(getFrom(raw, input, 'repository'));
  const description = toStringOrUndefined(getFrom(raw, input, 'description'));

  const enableBranchAutoBuildRaw = getFrom(raw, input, 'enableBranchAutoBuild');
  const enableBasicAuthRaw = getFrom(raw, input, 'enableBasicAuth');
  const enableBranchAutoDeletionRaw = getFrom(raw, input, 'enableBranchAutoDeletion');
  const enableAutoBranchCreationRaw = getFrom(raw, input, 'enableAutoBranchCreation');
  const customHeaders = toStringOrUndefined(getFrom(raw, input, 'customHeaders'));
  const cacheConfigRaw = getFrom(raw, input, 'cacheConfig');
  const jobConfigRaw = getFrom(raw, input, 'jobConfig');

  const customRulesRaw = getFrom(raw, input, 'customRules');
  const customRules = Array.isArray(customRulesRaw)
    ? customRulesRaw
        .filter(isRecord)
        .map(r => ({
          source: toStringOrEmpty(r.source),
          target: toStringOrEmpty(r.target),
          status: toStringOrUndefined(r.status),
          condition: toStringOrUndefined(r.condition),
        }))
        .filter(r => r.source && r.target)
    : undefined;

  const tagsRaw = getFrom(raw, input, 'tags');
  const tags = isRecord(tagsRaw)
    ? (Object.fromEntries(Object.entries(tagsRaw).filter(([, v]) => typeof v === 'string')) as Record<string, string>)
    : {};
  const customDomainsRaw =
    getFrom(raw, input, 'customDomains') ?? getFrom(raw, input, 'domains') ?? getFrom(raw, input, 'domains_json');
  const cloudflareDomainsRaw = getFrom(raw, input, 'cloudflare_domains');
  const customDomains = Array.isArray(customDomainsRaw)
    ? customDomainsRaw
        .filter(isRecord)
        .map(domain => ({
          ...domain,
          domainName: toStringOrEmpty(domain.domainName),
          status: toStringOrUndefined(domain.status),
          domainStatus: toStringOrUndefined(domain.domainStatus),
          statusReason: toStringOrUndefined(domain.statusReason),
          certificateVerificationDNSRecord: toStringOrUndefined(domain.certificateVerificationDNSRecord),
          certificateVerificationCname: toStringOrUndefined(domain.certificateVerificationCname),
          createTime: parseEpochMs(domain.createTime),
          updateTime: parseEpochMs(domain.updateTime),
          subDomains: Array.isArray(domain.subDomains) ? domain.subDomains : undefined,
        }))
        .filter(domain => domain.domainName)
    : undefined;
  const cloudflareDomains = Array.isArray(cloudflareDomainsRaw)
    ? cloudflareDomainsRaw
        .filter(isRecord)
        .map(domain => ({
          ...domain,
          domainName: toStringOrEmpty(domain.domainName),
          rootDomain: toStringOrUndefined(domain.rootDomain),
          cloudflareAccountId:
            typeof domain.cloudflareAccountId === 'number'
              ? domain.cloudflareAccountId
              : typeof domain.cloudflareAccountId === 'string' && domain.cloudflareAccountId.trim()
                ? Number(domain.cloudflareAccountId)
                : undefined,
          cloudflareAccountName: toStringOrUndefined(domain.cloudflareAccountName),
          cloudflareAccountEmail: toStringOrUndefined(domain.cloudflareAccountEmail),
          cloudflareZoneId: toStringOrUndefined(domain.cloudflareZoneId),
          cloudflareStatus: toStringOrUndefined(domain.cloudflareStatus),
          cloudflareNameServers: Array.isArray(domain.cloudflareNameServers)
            ? domain.cloudflareNameServers.filter(item => typeof item === 'string')
            : undefined,
          dnsRecords: Array.isArray(domain.dnsRecords) ? domain.dnsRecords : undefined,
          status: toStringOrUndefined(domain.status),
          domainStatus: toStringOrUndefined(domain.domainStatus),
          statusReason: toStringOrUndefined(domain.statusReason),
          certificateVerificationDNSRecord: toStringOrUndefined(domain.certificateVerificationDNSRecord),
          certificateVerificationCname: toStringOrUndefined(domain.certificateVerificationCname),
          createTime: parseEpochMs(domain.createTime),
          updateTime: parseEpochMs(domain.updateTime),
          subDomains: Array.isArray(domain.subDomains) ? domain.subDomains : undefined,
        }))
        .filter(domain => domain.domainName)
    : undefined;

  const pbRaw = getFrom(raw, input, 'productionBranch', 'production_branch');
  const productionBranch = isRecord(pbRaw)
    ? {
        branchName: toStringOrUndefined(pbRaw.branchName),
        lastDeployTime: parseEpochMs(pbRaw.lastDeployTime),
        status: toStringOrUndefined(pbRaw.status),
        thumbnailUrl:
          typeof pbRaw.thumbnailUrl === 'string' ? pbRaw.thumbnailUrl : pbRaw.thumbnailUrl === null ? null : undefined,
      }
    : null;

  const createTime =
    parseEpochMs(getFrom(raw, input, 'createTime', 'create_time')) ?? parseEpochMs(getFrom(input, raw, 'create_time'));
  const updateTime =
    parseEpochMs(getFrom(raw, input, 'updateTime', 'update_time')) ?? parseEpochMs(getFrom(input, raw, 'update_time'));

  const aws_account_id =
    typeof awsAccountIdRaw === 'number'
      ? awsAccountIdRaw
      : typeof awsAccountIdRaw === 'string' && awsAccountIdRaw.trim() && !Number.isNaN(Number(awsAccountIdRaw))
        ? Number(awsAccountIdRaw)
        : fallback.aws_account_id;

  const region = typeof regionRaw === 'string' && regionRaw.trim() ? regionRaw : fallback.region;

  return {
    aws_account_id,
    region,
    appId,
    appArn,
    name,
    defaultDomain,
    repository,
    platform,
    enableBranchAutoBuild: typeof enableBranchAutoBuildRaw === 'boolean' ? enableBranchAutoBuildRaw : undefined,
    enableBasicAuth: typeof enableBasicAuthRaw === 'boolean' ? enableBasicAuthRaw : undefined,
    enableBranchAutoDeletion:
      typeof enableBranchAutoDeletionRaw === 'boolean' ? enableBranchAutoDeletionRaw : undefined,
    enableAutoBranchCreation:
      typeof enableAutoBranchCreationRaw === 'boolean' ? enableAutoBranchCreationRaw : undefined,
    customRules,
    customHeaders,
    cacheConfig:
      isRecord(cacheConfigRaw) && typeof cacheConfigRaw.type === 'string' ? { type: cacheConfigRaw.type } : undefined,
    jobConfig:
      isRecord(jobConfigRaw) && typeof jobConfigRaw.buildComputeType === 'string'
        ? { buildComputeType: jobConfigRaw.buildComputeType }
        : undefined,
    tags,
    description,
    productionBranch,
    createTime,
    updateTime,
    customDomains,
    cloudflare_domains: cloudflareDomains,
  };
};
