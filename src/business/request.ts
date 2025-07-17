import axios from '@/api/request'
class Request {
  // baseURL: string;
  // constructor() {
  //   this.baseURL = import.meta.env.VITE_BASE_URL;
  // }
  get(url: string, params?: any): Promise<any> {
    return axios.get(url, { params });
  }
  post(url: string, data: any): Promise<any> {
    return axios.post(url, data);
  }
  put(url: string, data: any): Promise<any> {
    return axios.put(url, data);
  }
  delete(url: string): Promise<any> {
    return axios.delete(url);
  }
  patch(url: string, data: any): Promise<any> {
    return axios.patch(url, data);
  }
}
export default new Request();
