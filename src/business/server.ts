import request from "./request";

export class Server {
  async getServerList({ ...params } = {}) {
    const res=await request.get('/host/findByTags', {
      params: {
        ...params
      }
    });
    return res.data.list;
  }
}