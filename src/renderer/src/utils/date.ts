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

export default dateUtil;
