import request from "./request";

class query {
    // page: number = 1
    // size: number = 10

}
interface detail {
    create_time: string;
    update_time: string;
    id: number;
    run_id: string;
    start_time: string;
    end_time: string;
    cmd: string;
    "stdout": string;
    errout: string;
    script_id: number;
    project_id: number;
    button_id: number;
}
abstract class tableData{
    abstract getdata(): Promise<logList>
    abstract querydata(query: query): Promise<logList>
}

class logList {
    list:log[]=[]
}


class log {
    create_time: string;
    update_time: string;
    id: number;
    run_id: string;
    start_time: string;
    end_time: string;
    cmd: string;
    stdout: string;
    errout: string;
    script_id: number;
    project_id: number;
    button_id: number;
    constructor(detail: detail) {
        this.create_time = detail.create_time
        this.update_time = detail.update_time
        this.id = detail.id
        this.run_id = detail.run_id
        this.start_time = detail.start_time
        this.end_time = detail.end_time
        this.cmd = detail.cmd
        this.stdout = detail.stdout
        this.errout = detail.errout
        this.script_id = detail.script_id
        this.project_id = detail.project_id
        this.button_id = detail.button_id
    }

}
export class Log extends query {
    loading: boolean = false;
    total: number = 0;
    list: any[] = [];

    // 详情相关状态
    rowDetail: any = {};
    dialogVisible: boolean = false;
    currentRow: any = {};

    // 私有属性存储实际值
    private _page: number = 1;
    private _size: number = 10;
    private debounceTimer: number | null = null;

    get page(): number {
        return this._page;
    }

    set page(value: number) {
        if (this._page !== value) {
            this._page = value;
            this.debouncedGetLogList();
        }
    }

    get size(): number {
        return this._size;
    }

    set size(value: number) {
        if (this._size !== value) {
            this._size = value;
            this.debouncedGetLogList();
        }
    }

    /**
     * 防抖版本的getLogList调用，避免频繁请求
     */
    private debouncedGetLogList(): void {
        if (this.debounceTimer) {
            clearTimeout(this.debounceTimer);
        }
        this.debounceTimer = setTimeout(() => {
            this.getLogList();
        }, 300);
    }

    /**
     * 获取日志列表
     * @param params 额外的查询参数
     * @returns Promise<any>
     */
    async getLogList(params: any = {}) {
        this.loading = true;
        try {
            const res = await request.post('/command-logs/list', {
                page: this._page,
                size: this._size,
                ...params
            });
            this.list = res.data;
            this.total = res.total;
            return res.data;
        } catch (error) {
            console.error('获取日志列表失败:', error);
            throw error;
        } finally {
            this.loading = false;
        }
    }
    /**
     * 获取日志详情
     * @param id 日志ID
     * @returns Promise<any>
     */
    async getLogDetail(id: number) {
        try {
            const res = await request.get(`/command-logs/${id}`);
            return res;
        } catch (error) {
            console.error('获取日志详情失败:', error);
            throw error;
        }
    }

    /**
     * 显示日志详情弹窗
     * @param row 行数据
     */
    async showDetail(row: any): Promise<void> {
        this.currentRow = row;
        try {
            const res = await this.getLogDetail(row.id);
            this.rowDetail = res;
            this.dialogVisible = true;
        } catch (error) {
            console.error('获取日志详情失败:', error);
            throw error;
        }
    }

    /**
     * 关闭详情弹窗
     */
    closeDetail(): void {
        this.dialogVisible = false;
        this.rowDetail = {};
        this.currentRow = {};
    }

    /**
     * 重置分页到第一页
     */
    resetPage(): void {
        this.page = 1;
    }

    /**
     * 销毁方法，清理定时器和重置状态
     */
    destroy(): void {
        if (this.debounceTimer) {
            clearTimeout(this.debounceTimer);
            this.debounceTimer = null;
        }
        this.closeDetail();
    }

}