// 手机号正则

import { ElMessageBox } from "element-plus";

export const phoneReg = /^1[3-9]\d{9}$/
// 身份证正则
export const idcardReg = /^[1-9]\d{5}(?:18|19|20)\d{2}(?:0[1-9]|10|11|12)(?:0[1-9]|[1-2]\d|30|31)\d{3}[\dXx]$/
// 中文名字正则
export const nameReg = /^(?:[\u4e00-\u9fa5·]{2,16})$/


/**
 *
 * @param shijiancuo 时间戳
 * @param start 时间开始索引
 * @param end 时间需要长度
 * @param grap 隔断
 * @param chinese 是否为中文
 * @returns 字符串  格式化后时间
 */
export const formatTime = (shijiancuo: string | Date | number, start: number = 0, end: number = 6, grap: string = '/', chinese: boolean = false) => {
    const { y, m, d, h, mm, s, isDate } = format(shijiancuo)

    const obj = [
        y + (chinese ? '年' : grap),
        m + (chinese ? '月' : grap),
        d + (chinese ? '日 ' : ' '),
        h + (chinese ? '时' : ':'),
        mm + (chinese ? '分' : ''),
        chinese ? `${s}秒` : `:${s}`
    ]

    return isDate ? obj.slice(start, end).join('').trim() : '-'
}

/**
 *
 * @param shijiancuo 时间戳
 * @param zero 是否加零
 * @returns
 */
const format = (shijiancuo: string | Date | number, zero: boolean = true) => {
    // 是否是时间格式
    let isDate = true
    let time = shijiancuo
    if (!isNaN(Number(shijiancuo)) && shijiancuo != null && shijiancuo != undefined) {
        const len = shijiancuo.toString().length
        time = len < 13 ? Number(`${shijiancuo}000`) : Number(shijiancuo)
    }

    var date = new Date(time)
    isDate = date.toString() != 'Invalid Date'
    date = isDate ? date : new Date()

    const addZero = (val: number) => {
        if (zero) return val < 10 ? `0${val}` : val
        return val
    }

    return {
        y: date.getFullYear(),
        m: addZero(date.getMonth() + 1),
        d: addZero(date.getDate()),
        h: addZero(date.getHours()),
        mm: addZero(date.getMinutes()),
        s: addZero(date.getSeconds()),
        ss: date.getTime(),
        isDate
    }
}

/**
 *
 * @param value 数据
 * @param list 列表
 * @param key 属性名
 */
export const globalDict = (value: number | string, list: any[], name: string = 'label') => {
    const obj = list.find((v: any) => value == v.value)
    return obj[name] ?? '-'
}

// 数字输入框校验
export const numberInpEvent = <T extends object, K extends keyof T>(value: string, obj: T, ident: K): void => {
    // console.log(value);
    // const val = value == '-' ? value : value.replace(/^\D*([0-9]\d*\.?\d{0,2})?.*$/, '$1')
    // obj[ident] = val as T[K]
    // /([+-]?[0-9]+\.[0-9]{2})/
    // obj[ident] = value.replace(/[^\d.]/g, '') as T[K]
    obj[ident] = value.replace(/^\D*([0-9]\d*\.?\d{0,2})?.*$/, '$1') as T[K]

    // console.log(value);
    // obj[ident] = value.replace(/^(-)(\d+).(\d\d).$/, '$1$2.$3') as T[K]
}

/**
 *
 * @param num 转换值
 * @param fixed  小数点后位数
 *
 */
// 获取数字类型
export const convertNumber = (num: string | number, fixed: number = 4) => {
    const convert = isNaN(Number(num)) ? 0 : Number(num)
    return Number(convert.toFixed(fixed))
}


/**
 *
 * @param value 数据
 * @param start 前几位保留
 * @param end 后几位保留
 */
// 掩码
export const maskNumber = (value: string | number) => {
    if (value) {
        const regOpts: any = {
            11: [/^(\d{3})\d+(\d{4})$/, "$1****$2"], // 手机号
            18: [/^(\d{6})\d+(\d{4})$/, "$1********$2"], // 身份证

            16: [/^(\d{4})\d+(\d{4})$/, "$1********$2"], // 银行卡
            19: [/^(\d{4})\d+(\d{4})$/, "$1***********$2"], // 银行卡
        }
        const regOpt = regOpts[value.toString().length]
        if (!regOpt) return value

        return String(value).replace(regOpt[0], regOpt[1])
    }
    return '-'
}

/**
 *
 * @param time 时间
 * @param max  大于
 *
 */
// element组件--禁止时间
export const disableDate = (time: Date, max: number = 0) => {
    const now = max ? Date.now() : Date.now() - 86400000
    return max ? time.getTime() > now : time.getTime() < now
}

/**
 *
 * @param number 数组
 *
 */
// 阿拉伯转中文
export const numToZn = (number: number | string) => {
    if (!number) return ''

    const str = number.toString().split('')
    const strOpt = ['一', '二', '三', '四', '五', '六', '七', '八', '九']
    let hanlderStr = ''
    for (const item of str) {
        hanlderStr += strOpt[Number(item) - 1]
    }
    return hanlderStr
}

/**
 *
 * @param date 时间
 * @param month 月份
 *
 */
// 计算结束时间
export const calcDate = (time: string | Date | number, plus_month: number) => {
    const { y, m, d } = format(time)
    // let nowYear = Number(y), nowMonth = Number(m), nowDay = Number(d)

    // let calcYear = y
    // let calcMonth = nowMonth + month
    // let calcDay = getDay(nowYear, nowMonth)

    // if (calcMonth > 12) {
    //     calcYear = nowYear + Math.trunc(calcMonth / 12)
    //     calcMonth = calcMonth - Math.trunc(calcMonth / 12) * 12
    //     if (calcMonth == 0) {
    //         calcYear--
    //         calcMonth = 12
    //     }
    // }

    // calcDay = calcDay()
    // console.log(calcYear);
    // console.log(calcMonth);


    // // const leaveDay = calcDay(y, Number(m)) - Number(d)
    // // console.log(leaveDay);
    //当前时间年份
    let time_year = Number(y)
    //当前时间月份
    let time_month = Number(m)
    //当前时间日
    let time_day = Number(d);

    //获取一个月中的天数
    let next_last_day = getDay(time_year, time_month);
    //当前月+签了多少月
    let next_time_month = time_month + plus_month;
    if (next_time_month > 12) {
        //超过一年，当前年加N年
        time_year = time_year + Math.trunc(next_time_month / 12)
        next_time_month = next_time_month - Math.trunc(next_time_month / 12) * 12;
        if (next_time_month == 0) {
            time_year--;
            next_time_month = 12;
        }
    }

    let next_time: any

    // 如果签约超过一年则重新计算一个月中的天数
    let last_day = getDay(time_year, next_time_month);
    // 判断是否是月底最后一天， 或第一个月的最后一天大于下一个月最后一天
    if (time_day == next_last_day || time_day > last_day) {
        //返回时间戳
        next_time = new Date(time_year, next_time_month - 1, last_day)
    } else {
        if ((last_day - time_day) < 4) {
            //返回时间戳
            next_time = new Date(time_year, next_time_month - 1, last_day - Math.abs(last_day - time_day));
        } else {
            next_time = new Date(time_year, next_time_month - 1, time_day)
        }
    }


    return formatTime(next_time, 0, 3)
}


// 计算某个月有多少天
const getDay = (year: number, month: number) => {
    return new Date(year, month, 0).getDate()
}


/**
 *
 * @param loadingTask
 * @param callback
 */
// 计算结束时间
// export const loadPDFFile = async (loadingTask: any, callback: any) => {
//     const pdf = await loadingTask.promise;
//     const numPages = pdf.numPages;
//     for (let curPage = 1; curPage <= numPages; curPage++) {
//         const page = await pdf.getPage(curPage);
//
//         const scale = 1.5;
//         const viewport = page.getViewport({ scale });
//         const outputScale = window.devicePixelRatio || 1;
//
//         const canvas = new OffscreenCanvas(200, 200);
//         const context = canvas.getContext("2d");
//
//         const transform = outputScale !== 1
//             ? [outputScale, 0, 0, outputScale, 0, 0]
//             : null;
//
//         const renderContext = {
//             canvasContext: context,
//             transform,
//             viewport,
//         };
//         const renderTask = page.render(renderContext);
//         await renderTask.promise;
//
//         const ops = await page.getOperatorList();
//
//         const imageNames = ops.fnArray.reduce((acc: any, curr: any, i: number) => {
//             if ([PDFJS.OPS.paintImageXObject, PDFJS.OPS.paintJpegXObject].includes(curr)) {
//                 acc.push(ops.argsArray[i][0]);
//             }
//             return acc;
//         }, []);
//         let isNullArr = false
//         for (const imageName of imageNames) {
//             isNullArr = true
//             page.objs.get(imageName, (image: any) => {
//                 (async function() {
//                     const bmp = image.bitmap;
//                     //  等比例缩小
//                     const resizeScale = 1/4;
//                     const width = bmp.width * resizeScale;
//                     const height = bmp.height * resizeScale;
//                     const canvas = new OffscreenCanvas(width, height);
//                     const ctx = canvas.getContext('bitmaprenderer');
//                     ctx?.transferFromImageBitmap(bmp);
//                     const blob = await canvas.convertToBlob();
//
//                     let reader = new FileReader();
//                     reader.readAsDataURL(blob);
//                     reader.onload = (e: any)=> {
//                         callback(e.target.result, numPages)
//                     }
//                 })();
//             });
//         }
//         if (!isNullArr) {
//             callback('', numPages)
//         }
//     }
// }


/**
 * @returns
 * @param func 回调函数
 * @param wait  时间
 */
type Func = (...args: any[]) => any
export const debounce = (func: Func, wait: number) => {
    let timeout: null | ReturnType<typeof setTimeout> = null;
    return function (this: unknown, ...args: any[]) {
        let _this: any = this
        if (timeout) clearTimeout(timeout);
        timeout = setTimeout(function () {
            func.apply(_this, args);
        }, wait)
    }
}

export const ElMessageBoxConfirm = (message: string, title: string, callback: () => void) => {
    ElMessageBox.confirm(message, title, {
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        type: 'warning',
    }).then(() => {
        callback()
    }).catch(() => {
    })
}



/**
 * This is just a simple version of deep copy
 * Has a lot of edge cases bug
 * If you want to use a perfect deep copy, use lodash's _.cloneDeep
 * @param {Object} source
 * @returns {Object}
 */
export function deepClone<T>(source: T): T {
    if (source === null || typeof source !== 'object') {
        throw new Error('Invalid argument: deepClone expects an object or array');
    }

    const targetObj: any = Array.isArray(source) ? [] : {};

    Object.keys(source).forEach(key => {
        const value = (source as any)[key];
        if (value && typeof value === 'object') {
            targetObj[key] = deepClone(value);
        } else {
            targetObj[key] = value;
        }
    });

    return targetObj as T;
}

/**
 * 导出对象为JSON文件下载
 * @param {any} data - 要导出的数据对象
 * @param {string} filename - 文件名（不包含扩展名）
 * @returns {void}
 */
export function exportToJsonFile(data: any, filename: string = 'export'): void {
    try {
        // 将对象转换为JSON字符串
        const jsonString = JSON.stringify(data, null, 2);

        // 创建Blob对象
        const blob = new Blob([jsonString], { type: 'application/json' });

        // 创建下载链接
        const url = URL.createObjectURL(blob);

        // 创建临时a标签进行下载
        const link = document.createElement('a');
        link.href = url;
        link.download = `${filename}.json`;

        // 触发下载
        document.body.appendChild(link);
        link.click();

        // 清理
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    } catch (error) {
        console.error('导出JSON文件失败:', error);
        throw new Error('导出JSON文件失败');
    }
}

/**
 * 递归删除对象中的所有id字段
 * @param {any} obj - 要处理的对象或数组
 * @returns {any} 删除id字段后的新对象
 */
export function removeIdFields(obj: any): any {
    if (obj === null || obj === undefined) {
        return obj;
    }

    // 如果是数组，递归处理每个元素
    if (Array.isArray(obj)) {
        return obj.map(item => removeIdFields(item));
    }

    // 如果是对象，递归处理每个属性
    if (typeof obj === 'object') {
        const newObj: any = {};
        for (const key in obj) {
            if (obj.hasOwnProperty(key) && key !== 'id') {
                newObj[key] = removeIdFields(obj[key]);
            }
        }
        return newObj;
    }

    // 基本类型直接返回
    return obj;
}

/**
 * 下载二进制文件
 * @param {Blob | ArrayBuffer | Uint8Array} data - 二进制数据
 * @param {string} filename - 文件名（包含扩展名）
 * @param {string} mimeType - MIME类型，默认为 'application/octet-stream'
 * @returns {void}
 */
export function downloadBinaryFile(
    data: Blob | ArrayBuffer | Uint8Array,
    filename: string,
    mimeType: string = 'application/octet-stream'
): void {
    try {
        let blob: Blob;

        // 如果数据已经是Blob，直接使用
        if (data instanceof Blob) {
            blob = data;
        } else {
            // 将ArrayBuffer或Uint8Array转换为Blob
            blob = new Blob([data], { type: mimeType });
        }

        // 创建下载链接
        const url = URL.createObjectURL(blob);

        // 创建临时a标签进行下载
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;

        // 触发下载
        document.body.appendChild(link);
        link.click();

        // 清理
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    } catch (error) {
        console.error('下载二进制文件失败:', error);
        throw new Error('下载二进制文件失败');
    }
}
/**
 * @description 生成唯一 uuid
 * @return string
 */
export function generateUUID() {
    if (typeof crypto === "object") {
        if (typeof crypto.randomUUID === "function") {
            return crypto.randomUUID();
        }
        if (typeof crypto.getRandomValues === "function" && typeof Uint8Array === "function") {
            const callback = (c: any) => {
                const num = Number(c);
                return (num ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (num / 4)))).toString(16);
            };
            return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, callback);
        }
    }
    let timestamp = new Date().getTime();
    let performanceNow = (typeof performance !== "undefined" && performance.now && performance.now() * 1000) || 0;
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
        let random = Math.random() * 16;
        if (timestamp > 0) {
            random = (timestamp + random) % 16 | 0;
            timestamp = Math.floor(timestamp / 16);
        } else {
            random = (performanceNow + random) % 16 | 0;
            performanceNow = Math.floor(performanceNow / 16);
        }
        return (c === "x" ? random : (random & 0x3) | 0x8).toString(16);
    });
}

export function searchParams(params: any) {
  Object.keys(params).forEach(key => {
    if (params[key] === '' || params[key]?.length === 0) {
      delete params[key]
    }
  })
  return params
}
