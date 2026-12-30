export interface FeaturedWork {
  kicker: string;
  title: string;
  copy: string;
  linkLabel: string;
}

export interface Identity {
  motto: string;
  learning: string;
}

/** GET /api/v1/profile 的返回结构与视图模型一致（后端已输出 camelCase） */
export interface Profile {
  heroTitle: string;
  heroSubtitle: string;
  featuredWork: FeaturedWork;
  identity: Identity;
}
