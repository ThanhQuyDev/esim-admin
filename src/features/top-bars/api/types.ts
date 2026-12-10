export type FileRelation = string | { id?: string; url?: string; path?: string } | null;

export type TopBar = {
  id: string;
  icon?: FileRelation;
  title: string;
  buttonContent: string;
  language: string;
  url: string;
  /** Shown on the site; off keeps it for later (vande-0612 #024). */
  isActive?: boolean;
  createdAt: string;
  updatedAt: string;
};

export type TopBarFilters = { page?: number; limit?: number; filters?: string; sort?: string };
export type TopBarResponse = { data: TopBar[]; hasNextPage: boolean; totalCount: number };

export type CreateTopBarPayload = {
  icon?: string;
  title: string;
  buttonContent: string;
  language: string;
  url: string;
  isActive?: boolean;
};

export type UpdateTopBarPayload = Partial<CreateTopBarPayload>;
