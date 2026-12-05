
import ApiRequest from "../utils/makeRequest";
import { env } from "../utils/env";

const recipeUrl = `${env.api_base_url}${env.user_end_point}/api/ai/look-recipes`;
const historyUrl = `${env.api_base_url}${env.user_end_point}/api/ai/analyses`;

export const aiAnalyze = {
  recipes: () => ApiRequest.get(recipeUrl),
  addKit: (slug) => ApiRequest.post(`${recipeUrl}/${encodeURIComponent(slug)}/kit`),
  shades: () => ApiRequest.get(`${env.api_base_url}${env.user_end_point}/api/ai/shades`),
  feedback: (id, assessment) => ApiRequest.post(`${historyUrl}/${encodeURIComponent(id)}/feedback`, { assessment }),
  history: () => ApiRequest.get(historyUrl),
  deleteHistory: () => ApiRequest.delete(historyUrl),
  skinAnalyze: (payload) => {
    return ApiRequest.postFormData(
      `${env.api_base_url}${env.user_end_point}/skinAnalyze`,
      payload
    );
  },

  makeupBaseAnalyze: (payload) => {
    return ApiRequest.postFormData(
      `${env.api_base_url}${env.user_end_point}/makeupBaseAnalyze`,
      payload
    );
  },
};