import ApiRequest from "../utils/makeRequest";
import { env } from "../utils/env";

const googleUrl = `${env.api_base_url}${env.user_end_point}/api/auth/google`;
const deletionUrl = `${env.api_base_url}${env.user_end_point}/api/account/deletion-request`;

export const UserAuthApi = {
  getDeletionRequest: () => ApiRequest.get(deletionUrl),
  requestDeletion: () => ApiRequest.post(deletionUrl),



  login: async (payload) => {
    return ApiRequest.post(
      `${env.api_base_url}${env.user_end_point}/login`,
      payload
    );
  },

  register: async (payload) => {
    return ApiRequest.post(
      `${env.api_base_url}${env.user_end_point}/register`,
      payload
    );
  },

  resendOTP: async (payload) => {
    return ApiRequest.post(
      `${env.api_base_url}${env.user_end_point}/resendOTP`,
      payload
    );
  },

  verifyOtp: async (payload) => {
    return ApiRequest.post(
      `${env.api_base_url}${env.user_end_point}/verifyOTP`,
      payload
    );
  },

  forgotPassword: async (payload) => {
    return ApiRequest.post(
      `${env.api_base_url}${env.user_end_point}/forgot-password`,
      payload
    );
  },

  resetPassword: async (payload) => {
    return ApiRequest.post(
      `${env.api_base_url}${env.user_end_point}/reset-password`,
      payload
    );
  },

  profileUpdate: async (payload) => {
    return ApiRequest.post(
      `${env.api_base_url}${env.user_end_point}/updateProfile`,
      payload
    );
  },

  checkAuth: async () => {
    return ApiRequest.get(
      `${env.api_base_url}${env.user_end_point}/api/auth/me`,
    );
  },

  logout: () => {
    return ApiRequest.post(
      `${env.api_base_url}${env.user_end_point}/api/auth/logout`
    )
  },

  googleChallenge: () => ApiRequest.get(googleUrl),
  googleLogin: (credential, challenge) => ApiRequest.post(googleUrl, { credential, challenge }),

};