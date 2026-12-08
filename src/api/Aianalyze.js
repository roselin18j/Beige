
import ApiRequest from "../utils/makeRequest";
import { env } from "../utils/env";

const recipeUrl = `${env.api_base_url}${env.user_end_point}/api/ai/look-recipes`;
const historyUrl = `${env.api_base_url}${env.user_end_point}/api/ai/analyses`;

export const aiAnalyze = {
  config: (module = "skin") => ApiRequest.get(`${env.api_base_url}${env.user_end_point}/api/v1/ai/config`, { module }),
  subscribeAvailability: (onMessage) => {
    if (typeof EventSource === "undefined") return () => {};
    const stream = new EventSource(`${env.api_base_url}${env.user_end_point}/api/v1/ai/availability`);
    stream.onmessage = ({ data }) => {
      try { onMessage(JSON.parse(data)); } catch { /* Polling refreshes configuration. */ }
    };
    return () => stream.close();
  },
  recipes: () => ApiRequest.get(recipeUrl),
  addKit: (slug, scanId, ownedRoles, matchToken, productId) => ApiRequest.post(`${recipeUrl}/${encodeURIComponent(slug)}/kit`, { scanId, ownedRoles, matchToken, productId }),
  shades: () => ApiRequest.get(`${env.api_base_url}${env.user_end_point}/api/ai/shades`),
  feedback: (id, feedback) => ApiRequest.post(`${historyUrl}/${encodeURIComponent(id)}/feedback`, feedback),
  history: () => ApiRequest.get(historyUrl),
  // Anonymous funnel step count for AI metrics; failures are ignored.
  event: (module, step) => ApiRequest.post(`${env.api_base_url}${env.user_end_point}/api/v1/ai/events`, { module, step }).catch(() => {}),
  deleteHistory: () => ApiRequest.delete(historyUrl),
  skinAnalyze: (payload) => {
    return ApiRequest.postFormData(
      `${env.api_base_url}${env.user_end_point}/skinAnalyze`,
      payload
    );
  },

  skinFollowUp: (payload) => ApiRequest.post(`${env.api_base_url}${env.user_end_point}/skinAnalyze/follow-up`, payload),
  makeupBaseAnalyze: (payload) => {
    return ApiRequest.postFormData(
      `${env.api_base_url}${env.user_end_point}/makeupBaseAnalyze`,
      payload
    );
  },
};