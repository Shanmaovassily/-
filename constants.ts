
import { Moon, Armchair, Activity } from 'lucide-react';
import { CatStatus } from './types';

export const STATUS_CONFIG = {
  [CatStatus.SLEEPING]: {
    label: '熟睡', // Keeping for fallback, but UI should use TRANSLATIONS
    icon: Moon,
    activeColor: 'text-blue-400',
    theme: {
      text: 'text-blue-400',
      bg: 'bg-blue-500/10',
      iconBg: 'bg-blue-400/20',
      accent: '#60A5FA' // Blue 400
    }
  },
  [CatStatus.RESTING]: {
    label: '休息',
    icon: Armchair,
    activeColor: 'text-emerald-400',
    theme: {
      text: 'text-emerald-400',
      bg: 'bg-emerald-500/10',
      iconBg: 'bg-emerald-400/20',
      accent: '#34D399' // Emerald 400
    }
  },
  [CatStatus.POST_EXERCISE]: {
    label: '运动后',
    icon: Activity,
    activeColor: 'text-orange-400',
    theme: {
      text: 'text-orange-400',
      bg: 'bg-orange-500/10',
      iconBg: 'bg-orange-400/20',
      accent: '#FB923C' // Orange 400
    }
  },
};

export const TRANSLATIONS = {
  zh: {
    common: {
      bpm: '次/分',
      seconds: '秒',
      cancel: '取消',
      save: '保存',
      confirm: '确认',
      retry: '重测',
      copy: '复制数据',
      copied: '已复制',
      loading: '加载中...',
      delete: '删除',
      edit: '编辑',
      add: '添加',
    },
    status: {
      [CatStatus.SLEEPING]: '熟睡',
      [CatStatus.RESTING]: '休息',
      [CatStatus.POST_EXERCISE]: '运动后',
    },
    statusDesc: {
      [CatStatus.SLEEPING]: '最准确 (推荐)',
      [CatStatus.RESTING]: '供参考',
      [CatStatus.POST_EXERCISE]: '数值偏高',
    },
    settings: {
      title: '设置',
      done: '完成',
      language: '语言',
      threshold: '呼吸过快警报阈值',
      duration: '单次测量时长',
    },
    profile: {
      manageTitle: '猫咪管理',
      addTitle: '添加猫咪',
      editTitle: '编辑猫咪',
      name: '昵称',
      namePlaceholder: '输入昵称',
      breed: '品种 / 签名',
      breedPlaceholder: '输入品种或签名',
      current: '当前选中',
      deleteConfirm: '确定要删除这只猫咪及其所有历史数据吗？此操作无法撤销。',
    },
    dashboard: {
      avg: '平均值',
      count: '记录数',
      trends: '趋势分析',
      history: '历史记录',
      viewAll: '查看全部',
      noData: '暂无数据',
      startMeasure: '开始测量',
      ranges: {
        today: '今天',
        days3: '3天',
        days7: '7天',
        days30: '30天',
      }
    },
    feedback: {
      noData: {
        label: '暂无数据',
        title: '等待测量',
        desc: (status: string) => `点击下方按钮开始记录${status}时的呼吸。`
      },
      postExercise: {
        label: '状态正常',
        title: '数据收集中',
        desc: '运动后呼吸频率升高属正常现象，不用于静息心率评估。'
      },
      danger: {
        label: '呼吸急促',
        title: '需密切关注',
        desc: '此次监测数值明显偏高，若持续如此，建议联系医生。',
        resultDesc: '数值明显偏高。若持续高频，请联系医生。'
      },
      warning: {
        label: '轻微升高',
        title: '建议复测',
        desc: '数值略高于基准线，可能是环境或做梦导致。建议多时段监测。',
        resultDesc: '建议1小时后重测，排除做梦、环境热或刚翻身的影响。'
      },
      safe: {
        label: '呼吸平稳',
        title: '状况良好',
        desc: '近期监测数据都在健康范围内，请保持。',
        resultDesc: '数值在正常范围内，保持监测即可。'
      },
      info: {
         resultDesc: '运动后呼吸较快属正常现象，请在猫咪熟睡后再次测量以获得准确的心脏监测数据。',
         title: '运动后数据',
      }
    },
    measure: {
      measuring: '正在测量',
      ready: '准备就绪',
      change: '切换',
      timeLeft: '剩余时间',
      currentCount: '当前计数',
      tapStart: '点击屏幕任意位置开始',
      tapMeasuring: '正在监测中... 请跟随呼吸点击',
      selectStatus: '选择状态',
      selectStatusDesc: '请确保猫咪处于以下状态之一',
    },
    history: {
      title: '历史记录列表',
      aboutTitle: '关于睡眠呼吸率 (SRR)',
      aboutDesc: '建议在猫咪完全熟睡时监测。健康猫咪的 SRR 通常在 15-30 次/分。',
      empty: '暂无记录',
      badge: {
        normal: '正常',
        elevated: '轻微升高',
        high: '偏高',
        postExercise: '运动后'
      }
    }
  },
  en: {
    common: {
      bpm: 'BPM',
      seconds: 's',
      cancel: 'Cancel',
      save: 'Save',
      confirm: 'Confirm',
      retry: 'Retry',
      copy: 'Copy Data',
      copied: 'Copied',
      loading: 'Loading...',
      delete: 'Delete',
      edit: 'Edit',
      add: 'Add',
    },
    status: {
      [CatStatus.SLEEPING]: 'Sleeping',
      [CatStatus.RESTING]: 'Resting',
      [CatStatus.POST_EXERCISE]: 'Post-Ex',
    },
    statusDesc: {
      [CatStatus.SLEEPING]: 'Best (Recommended)',
      [CatStatus.RESTING]: 'Reference Only',
      [CatStatus.POST_EXERCISE]: 'Naturally High',
    },
    settings: {
      title: 'Settings',
      done: 'Done',
      language: 'Language',
      threshold: 'BPM Alert Threshold',
      duration: 'Measure Duration',
    },
    profile: {
      manageTitle: 'Manage Cats',
      addTitle: 'Add Cat',
      editTitle: 'Edit Cat',
      name: 'Name',
      namePlaceholder: 'Enter name',
      breed: 'Breed / Signature',
      breedPlaceholder: 'Enter breed or signature',
      current: 'Current',
      deleteConfirm: 'Are you sure you want to delete this cat and all its history? This cannot be undone.',
    },
    dashboard: {
      avg: 'Average',
      count: 'Count',
      trends: 'Trends',
      history: 'History',
      viewAll: 'View All',
      noData: 'No Data',
      startMeasure: 'Measure',
      ranges: {
        today: 'Today',
        days3: '3 Days',
        days7: '7 Days',
        days30: '30 Days',
      }
    },
    feedback: {
      noData: {
        label: 'No Data',
        title: 'Ready to Measure',
        desc: (status: string) => `Tap the button below to start recording ${status} breath rate.`
      },
      postExercise: {
        label: 'Normal Status',
        title: 'Data Collecting',
        desc: 'Elevated rate is normal after exercise. Not for resting heart rate assessment.'
      },
      danger: {
        label: 'Rapid Breathing',
        title: 'Attention Needed',
        desc: 'This measurement is significantly high. Please consult a vet if this persists.',
        resultDesc: 'Value is significantly high. Consult a vet if this persists.'
      },
      warning: {
        label: 'Slightly Elevated',
        title: 'Retest Suggested',
        desc: 'Slightly above baseline. Could be dreaming or heat. Measure again later.',
        resultDesc: 'Suggest retesting in 1h. Rule out dreaming or environmental heat.'
      },
      safe: {
        label: 'Stable',
        title: 'Good Condition',
        desc: 'Recent measurements are within the healthy range.',
        resultDesc: 'Value is within normal range. Keep monitoring.'
      },
      info: {
         resultDesc: 'Elevated rate is normal after exercise. Please measure when cat is sleeping for SRR.',
         title: 'Post-Exercise',
      }
    },
    measure: {
      measuring: 'Measuring',
      ready: 'Ready',
      change: 'Change',
      timeLeft: 'Time Left',
      currentCount: 'Count',
      tapStart: 'Tap anywhere to start',
      tapMeasuring: 'Measuring... Tap with breath',
      selectStatus: 'Select Status',
      selectStatusDesc: 'Ensure cat is in one of these states',
    },
    history: {
      title: 'History List',
      aboutTitle: 'About SRR',
      aboutDesc: 'Measure when fully asleep. Healthy feline SRR is typically 15-30 BPM.',
      empty: 'No records found',
      badge: {
        normal: 'Normal',
        elevated: 'Elevated',
        high: 'High',
        postExercise: 'Post-Ex'
      }
    }
  }
};
