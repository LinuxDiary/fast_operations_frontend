import { defineStore } from 'pinia';
import { ref } from 'vue';

export const systemStore = defineStore(
  'system',
  () => {
    // 筛选表单
    const sysFilterForm = ref({
      imageId: '',
      imageName: '',
      description: '',
      architecture: [] as string[],
      platform: [] as string[],
      state: [] as string[],
      imageType: [] as string[],
      visibility: '',
      virtualizationType: [] as string[],
      rootDeviceType: [] as string[],
      ownerId: '',
      enaSupport: '',
      freeTier: '',
      hypervisor: [] as string[],
      bootMode: [] as string[],
    });

    // 筛选表单
    const instancefilterForm = ref({
      name: '',
      cpuCountMin: null as number | null,
      cpuCountMax: null as number | null,
      cpuCoresMin: null as number | null,
      cpuCoresMax: null as number | null,
      sizeInMiBMin: null as number | null,
      sizeInMiBMax: null as number | null,
      supportedArchitectures: '',
      currentGeneration: '',
      freeTierEligible: '',
      instanceStorageSupported: '',
      supportedVirtualizationTypes: '',
      dedicatedHostsSupported: '',
      hypervisor: '',
      architectureOptions: '',
    });
    return { sysFilterForm, instancefilterForm };
  },
  {
    persist: true,
  }
);
