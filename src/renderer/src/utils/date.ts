import { dayjs } from 'element-plus';

type DateParamType = Date | number | string;

const REGEX_FORMAT = /\[([^\]]+)\]|Y{1,4}|M{1,2}|D{1,2}|h{1,2}|m{1,2}|s{1,2}/g;

class DateUtil {
  private d: Date;
  private Y: number;
  private M: number;
  private D: number;
  private h: number;
  private m: number;
  private s: number;
  private ms: number;

  private W: number;

  constructor(date: DateParamType) {
    this.d = new Date(date);

    const { d } = this;
    this.Y = d.getFullYear();
    this.M = d.getMonth();
    this.D = d.getDate();
    this.h = d.getHours();
    this.m = d.getMinutes();
    this.s = d.getSeconds();

    this.ms = d.getMilliseconds();
    this.W = d.getDay();
  }

  addZone(value: number): string {
    if (isNaN(value)) {
      return value.toString();
    }

    return value < 10 ? '0' + value : value.toString();
  }

  // get

  format(reg?: string) {
    const regStr = reg ?? 'YYY-MMMM-DD-hh-mm-ss';
    const { Y, M, D, h, m, s, ms } = this;

    const matchs = (match: string) => {
      switch (match) {
        case 'YY':
          return Y.toString().slice(-2);
        case 'YYYY':
          return Y;
        case 'M':
          return M + 1;
        case 'MM':
          return this.addZone(M + 1);
        case 'D':
          return D;
        case 'DD':
          return this.addZone(D);
        case 'h':
          return h;
        case 'hh':
          return this.addZone(h);
        case 'm':
          return m;
        case 'mm':
          return this.addZone(m);
        case 's':
          return s;
        case 'ss':
          return this.addZone(s);
        case 'ms':
          return ms;
      }
      return null;
    };
    return regStr.replace(REGEX_FORMAT, (match, $1) => $1 || matchs(match));
  }
}

const isDate = (date?: DateParamType): boolean => {
  if (date instanceof Date) {
    return true;
  }

  if (date == undefined) return false;

  const dateStr = new Date(date).toString();
  return dateStr != 'Invalid Date';
};

const dateUtil = (date?: DateParamType) => {
  let dateParam = Number(date);
  console.log(date, Number(date));
  if (!date || !isDate(Number(date))) {
    console.log(!date, date);
    console.log(!isDate(Number(date)));
    dateParam = Date.now();
  }

  return new DateUtil(dateParam!);
};
export const formatDate = (date?: DateParamType) => {
  if (!date) return '-';
  return dayjs(Number(date)).format('YYYY-MM-DD HH:mm');
};

// 通用：格式化为 YYYY/MM/DD HH:mm:ss（支持时间戳、Date、ISO字符串）
export const formatDateTimeSlash = (date?: DateParamType): string => {
  if (!date) return '';
  if (typeof date === 'number') {
    return dayjs(date).format('YYYY/MM/DD HH:mm:ss');
  }
  if (date instanceof Date) {
    return dayjs(date.getTime()).format('YYYY/MM/DD HH:mm:ss');
  }
  // 其余情况按字符串解析（例如：2024-08-01T17:37:11.538019Z）
  return dayjs(date).format('YYYY/MM/DD HH:mm:ss');
};

// 相对时间（同日显示 HH:mm，7日内显示“X天前”，否则显示 MM-DD）
export const formatRelativeDayOrDate = (timestamp: number): string => {
  if (!timestamp) return '-';

  const ts = Number(timestamp);
  if (Number.isNaN(ts)) return '-';

  const date = new Date(ts);
  const timeValue = date.getTime();
  if (Number.isNaN(timeValue)) return '-';

  const now = new Date();

  // 是否同一天（按本地时区）
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (sameDay) {
    return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  }

  // 以“自然日”计算天数差，避免同日但时间在未来时出现 -1 天前
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const startOfTarget = new Date(date);
  startOfTarget.setHours(0, 0, 0, 0);

  const DAY_MS = 24 * 60 * 60 * 1000;
  const diffDays = Math.floor((startOfToday.getTime() - startOfTarget.getTime()) / DAY_MS);

  if (diffDays >= 0 && diffDays < 7) {
    return `${diffDays}天前`;
  }

  // 对未来日期或超过7天的，统一显示 月-日
  return date.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' });
};

export default dateUtil;
