export interface Deployment {
  id: string;
  status: string;
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  gitUrl: string;
  subDomain: string;
  createdAt: string;
  deployments?: Deployment[];
}
