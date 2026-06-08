import { defineComponent, type PropType } from 'vue';
import { Refresh } from '@element-plus/icons-vue';
import TagSelector from '@/components/TagSelector/index.vue';
import ResourcePickerDrawer from '@/components/ResourcePickerDrawer/index.vue';
import GitLabAuthPanel from '@/components/GitLabAuthPanel/index.vue';
import AmplifyAppsSection from './AmplifyAppsSection.vue';
import CloudflareDomainsSection from './CloudflareDomainsSection.vue';
import CreateCustomDomainDialog from './CreateCustomDomainDialog.vue';
import CreateDomainDialog from './CreateDomainDialog.vue';
import DnsGuideDialog from './DnsGuideDialog.vue';
import { useMarketPublishDrawer, type MarketPublishDrawerEmit, type MarketPublishDrawerProps } from '../composables/useMarketPublishDrawer';

export default defineComponent({
  name: 'MarketPublishDrawer',
  components: {
    AmplifyAppsSection,
    CloudflareDomainsSection,
    GitLabAuthPanel,
    ResourcePickerDrawer,
    TagSelector,
    CreateCustomDomainDialog,
    CreateDomainDialog,
    DnsGuideDialog,
    Refresh,
  },
  props: {
    visible: { type: Boolean, default: false },
    editId: { type: Number as PropType<MarketPublishDrawerProps['editId']>, default: undefined },
    defaultAwsAccountId: { type: String, default: '' },
    defaultRegion: { type: String, default: '' },
  },
  emits: {
    'update:visible': (_visible: boolean) => true,
    saved: () => true,
  },
  setup(props, { emit }) {
    return useMarketPublishDrawer(props, emit as MarketPublishDrawerEmit);
  },
});
