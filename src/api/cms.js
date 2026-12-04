import ApiRequest from "../utils/makeRequest";
import { env } from "../utils/env";

const cmsUrl = (path) => `${env.user_end_point}/api/cms/${path}`;

export const cmsApi = {
  home: () => ApiRequest.get(cmsUrl("home")),
  banners: () => ApiRequest.get(cmsUrl("banners")),
  blogs: () => ApiRequest.get(cmsUrl("blogs")),
  blog: (slug) => ApiRequest.get(`${cmsUrl("blogs")}/${encodeURIComponent(slug)}`),
  pages: () => ApiRequest.get(cmsUrl("pages")),
  page: (slug) => ApiRequest.get(`${cmsUrl("pages")}/${encodeURIComponent(slug)}`),
};
