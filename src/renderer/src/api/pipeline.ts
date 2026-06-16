import request from './request';
import type {
  BatchPipelineRunRequest,
  ClonePipelineProjectRequest,
  CreatePipelineProjectRequest,
  CreatePipelineRunRequest,
  PipelineProject,
  PipelineRun,
  PipelineStepKindSchema,
  PipelineStepRun,
  PipelineTemplate,
  UpdatePipelineProjectRequest,
} from '@/types/project-v3-pipeline';

export const pipelineProjectApi = {
  list: (): Promise<PipelineProject[]> => request.get('/pipeline-projects'),
  detail: (id: number): Promise<PipelineProject> => request.get(`/pipeline-projects/${id}`),
  create: (data: CreatePipelineProjectRequest): Promise<PipelineProject> => request.post('/pipeline-projects', data),
  update: (id: number, data: UpdatePipelineProjectRequest): Promise<PipelineProject> =>
    request.patch(`/pipeline-projects/${id}`, data),
  delete: (id: number): Promise<void> => request.delete(`/pipeline-projects/${id}`),
  clone: (id: number, data: ClonePipelineProjectRequest): Promise<PipelineProject> =>
    request.post(`/pipeline-projects/${id}/clone`, data),
};

export const pipelineTemplateApi = {
  list: (): Promise<PipelineTemplate[]> => request.get('/pipeline-templates'),
  detail: (id: number): Promise<PipelineTemplate> => request.get(`/pipeline-templates/${id}`),
  stepKinds: (): Promise<PipelineStepKindSchema[]> => request.get('/pipeline-templates/step-kinds'),
};

export const pipelineRunApi = {
  list: (): Promise<PipelineRun[]> => request.get('/pipeline-runs'),
  detail: (id: number): Promise<PipelineRun> => request.get(`/pipeline-runs/${id}`),
  steps: (id: number): Promise<PipelineStepRun[]> => request.get(`/pipeline-runs/${id}/steps`),
  create: (data: CreatePipelineRunRequest): Promise<PipelineRun> => request.post('/pipeline-runs', data),
  batch: (
    data: BatchPipelineRunRequest
  ): Promise<Array<{ project_id: number; run_id: number | null; error: string | null }>> =>
    request.post('/pipeline-runs/batch', data),
  retry: (id: number): Promise<PipelineRun> => request.post(`/pipeline-runs/${id}/retry`),
  cancel: (id: number): Promise<PipelineRun> => request.post(`/pipeline-runs/${id}/cancel`),
};
