export interface GetPageParams {
    page?: number
    pageSize?: number
}
export interface PageList<T> extends GetPageParams {
    total: number
    list: T
}

export interface VectorImportType {
    vector_database_name: string
    vector_text_key: string
    vector_type: string
    cache_tags: string[]
    vector_answer: {
        content: string
    }
    vector_id?: number
}
export interface VectorImportData {
    data: VectorImportType[]
}
export interface VectorListParams {
    vector_database_name?: string;
    vector_text_key?: string;
    page: number;
    pageSize: number;
}
export type VectorSearchType = Pick<VectorListParams, 'vector_database_name' | 'vector_text_key'>

export interface VectorList {
    vector_database_name: string
    vector_text_key: string
    vector_type: string
    cache_tags: string[]
    vector_answer: {
        content: string
    }
    create_time: string
    vector_length: number
    vector_id: number
}

export interface VectorDeleteParams {
    vector_ids: number[]
}


export interface VectorEditParams {
    vector_id: number
    vector_answer: {
        content: string
    }
}


