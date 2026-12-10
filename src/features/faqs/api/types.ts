export type Faq = {
  id: number;
  language: string;
  isActive: boolean;
  sortOrder: number;
  answer: string;
  question: string;
  url: string | null;
  /** Every page the question shows on (vande-0612 #040); `url` is the first. */
  urls?: string[];
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

export type FaqFilters = { page?: number; limit?: number; filters?: string; sort?: string };
export type FaqsResponse = { data: Faq[]; hasNextPage: boolean; totalCount: number };
export type CreateFaqPayload = {
  language: string;
  isActive?: boolean;
  sortOrder?: number;
  answer: string;
  question: string;
  url?: string;
  /** Several pages for one question (vande-0612 #040); wins over `url`. */
  urls?: string[];
};
export type UpdateFaqPayload = Partial<CreateFaqPayload>;

export type FaqByContextFilters = {
  url?: string;
  blogId?: string;
  language?: string;
  limit?: number;
};
