import ApiRequest from "../utils/makeRequest";
import { env } from "../utils/env";

export const commonApi = {
  storeCredit: () => ApiRequest.get(`${env.api_base_url}${env.user_end_point}/api/v1/store-credit`),
  checkoutSettings: (pincode) => ApiRequest.get(`${env.api_base_url}${env.user_end_point}/api/checkout-settings`, { pincode }),

  marketingRewards: async () => ApiRequest.get(
    `${env.api_base_url}${env.user_end_point}/api/marketing/rewards`,
  ),

  activeOffers: async () => ApiRequest.get(
    `${env.api_base_url}${env.user_end_point}/api/marketing/rewards`,
  ),

  applyCoupon: async (payload) => ApiRequest.post(
    `${env.api_base_url}${env.user_end_point}/api/marketing/apply-coupon`,
    payload,
  ),

  referralSummary: async () => ApiRequest.get(
    `${env.api_base_url}${env.user_end_point}/api/marketing/referral`,
  ),


  productList: async (payload) => {
    return ApiRequest.get(
      `${env.api_base_url}${env.user_end_point}/products`,
    );
  },

  productVariants: (productId) => ApiRequest.get(
    `${env.api_base_url}${env.user_end_point}/products/${encodeURIComponent(productId)}/variants`,
  ),

  productReviews: async (productId) => {
    return ApiRequest.get(
      `${env.api_base_url}${env.user_end_point}/products/${encodeURIComponent(productId)}/reviews`,
    );
  },

  submitProductReview: async (productId, payload) => {
    return ApiRequest.post(
      `${env.api_base_url}${env.user_end_point}/products/${encodeURIComponent(productId)}/reviews`,
      payload,
    );
  },

  Wishlist: async (payload) => {
    return ApiRequest.post(
      `${env.api_base_url}${env.user_end_point}/Wishlist`,
      payload
    );
  },


  cartList: async (payload) => {
    return ApiRequest.post(
      `${env.api_base_url}${env.user_end_point}/cart`,
      payload
    );
  },

  createOrder: async (payload) => {
    return ApiRequest.post(
      `${env.api_base_url}${env.user_end_point}/create-order`,
      payload
    );
  },


  verifyPayment: async (payload) => {
    return ApiRequest.post(
      `${env.api_base_url}${env.user_end_point}/verify-payments`,
      payload
    );
  },


  cancelOrder: (id, reason) => ApiRequest.post(
    `${env.api_base_url}${env.user_end_point}/api/v1/orders/${encodeURIComponent(id)}/cancel`, { reason }),

  pastOrders: async (payload) => {
    return ApiRequest.post(
      `${env.api_base_url}${env.user_end_point}/past-orders`,
      payload
    );
  },


  getAllDeliveries: async (payload) => {
    return ApiRequest.get(
      `${env.api_base_url}${env.user_end_point}/all-deliveries`,
    );
  },

  getDeliveryByOrderId: async (payload) => {
    return ApiRequest.get(
      `${env.api_base_url}${env.user_end_point}/delivery/${payload}`,
    );
  },


  getUserDeliveries: async (payload) => {
    return ApiRequest.get(
      `${env.api_base_url}${env.user_end_point}/user-deliveries/:userid`,
    );
  },


  getDeliveryHistory: async (payload) => {
    return ApiRequest.get(
      `${env.api_base_url}${env.user_end_point}/delivery-history/:orderId`,
    );
  },

  updateDeliveryStatus: async (payload) => {
    return ApiRequest.post(
      `${env.api_base_url}${env.user_end_point}/update-delivery/:orderId`,
      payload
    );
  },

  updateTrackingDetails: async (payload) => {
    return ApiRequest.post(
      `${env.api_base_url}${env.user_end_point}/update-tracking/:orderId`,
      payload
    );
  },
  
  createDelivery: async (payload) => {
    return ApiRequest.post(
      `${env.api_base_url}${env.user_end_point}/create-delivery`,
      payload
    );
  },

  deleteDelivery: async (payload) => {
    return ApiRequest.delete(
      `${env.api_base_url}${env.user_end_point}/delete-delivery/:orderId`,
      payload
    );
  },


  // With photos the request is multipart: a "data" JSON field plus up to 3 "photos".
  returnOrder :  async ({ photos = [], ...payload }) => {
    const url = `${env.api_base_url}${env.user_end_point}/return-Orders`;
    if (!photos.length) return ApiRequest.post(url, payload);
    const form = new FormData();
    form.append("data", JSON.stringify(payload));
    photos.forEach((photo) => form.append("photos", photo));
    return ApiRequest.postFormData(url, form);
  },

  getProductPrice:  async (payload) => {
    return ApiRequest.post(
      `${env.api_base_url}${env.user_end_point}/product-offer`,
      payload
    );
  },



};







