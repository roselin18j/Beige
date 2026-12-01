import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { commonApi } from "../../api/common";

const rejectError = (err, fallback) =>
    err?.response?.data || {
        message: err?.message || fallback,
    };

export const getAllDeliveries = createAsyncThunk(
    "delivery/getAllDeliveries",
    async (payload, { rejectWithValue }) => {
        try {
            return await commonApi.getAllDeliveries(payload);
        } catch (err) {
            return rejectWithValue(rejectError(err, "Failed to fetch deliveries."));
        }
    }
);

export const getDeliveryByOrderId = createAsyncThunk(
    "delivery/getDeliveryByOrderId",
    async (payload, { rejectWithValue }) => {
        try {
            return await commonApi.getDeliveryByOrderId(payload);
        } catch (err) {
            return rejectWithValue(rejectError(err, "Failed to fetch delivery."));
        }
    }
);

export const getUserDeliveries = createAsyncThunk(
    "delivery/getUserDeliveries",
    async (payload, { rejectWithValue }) => {
        try {
            return await commonApi.getUserDeliveries(payload);
        } catch (err) {
            return rejectWithValue(rejectError(err, "Failed to fetch user deliveries."));
        }
    }
);

export const getDeliveryHistory = createAsyncThunk(
    "delivery/getDeliveryHistory",
    async (payload, { rejectWithValue }) => {
        try {
            return await commonApi.getDeliveryHistory(payload);
        } catch (err) {
            return rejectWithValue(rejectError(err, "Failed to fetch delivery history."));
        }
    }
);

export const updateDeliveryStatus = createAsyncThunk(
    "delivery/updateDeliveryStatus",
    async (payload, { rejectWithValue }) => {
        try {
            return await commonApi.updateDeliveryStatus(payload);
        } catch (err) {
            return rejectWithValue(rejectError(err, "Failed to update delivery status."));
        }
    }
);

export const updateTrackingDetails = createAsyncThunk(
    "delivery/updateTrackingDetails",
    async (payload, { rejectWithValue }) => {
        try {
            return await commonApi.updateTrackingDetails(payload);
        } catch (err) {
            return rejectWithValue(rejectError(err, "Failed to update tracking details."));
        }
    }
);

export const createDelivery = createAsyncThunk(
    "delivery/createDelivery",
    async (payload, { rejectWithValue }) => {
        try {
            return await commonApi.createDelivery(payload);
        } catch (err) {
            return rejectWithValue(rejectError(err, "Failed to create delivery."));
        }
    }
);

export const deleteDelivery = createAsyncThunk(
    "delivery/deleteDelivery",
    async (payload, { rejectWithValue }) => {
        try {
            return await commonApi.deleteDelivery(payload);
        } catch (err) {
            return rejectWithValue(rejectError(err, "Failed to delete delivery."));
        }
    }
);



const mergeUpdatedDelivery = (state, updatedDelivery) => {
    if (!updatedDelivery?.orderId) return;

    const index = state.deliveries.findIndex(
        (item) => item.orderId === updatedDelivery.orderId
    );

    if (index !== -1) {
        state.deliveries[index] = {
            ...state.deliveries[index],
            ...updatedDelivery,
        };
    }

    if (state.deliveryDetails?.orderId === updatedDelivery.orderId) {
        state.deliveryDetails = {
            ...state.deliveryDetails,
            ...updatedDelivery,
        };
    }
};



const initialState = {
    deliveries: [],
    deliveryDetails: null,
    deliveryHistory: [],
    deliveryLoading: false,
    deliveryError: null,
};

const deliverySlice = createSlice({
    name: "delivery",
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        builder
            // GET ALL DELIVERIES
            .addCase(getAllDeliveries.pending, (state) => {
                state.deliveryLoading = true;
                state.deliveryError = null;
            })
            .addCase(getAllDeliveries.fulfilled, (state, action) => {
                state.deliveryLoading = false;
                state.deliveries = action.payload?.data || [];
            })
            .addCase(getAllDeliveries.rejected, (state, action) => {
                state.deliveryLoading = false;
                state.deliveryError =
                    action.payload?.message || "Failed to fetch deliveries.";
            })

            // GET DELIVERY BY ORDER ID
            .addCase(getDeliveryByOrderId.pending, (state) => {
                state.deliveryLoading = true;
                state.deliveryError = null;
            })
            .addCase(getDeliveryByOrderId.fulfilled, (state, action) => {
                state.deliveryLoading = false;
                state.deliveryDetails = action.payload?.data || null;
            })
            .addCase(getDeliveryByOrderId.rejected, (state, action) => {
                state.deliveryLoading = false;
                state.deliveryError =
                    action.payload?.message || "Failed to fetch delivery.";
            })

            // GET USER DELIVERIES
            .addCase(getUserDeliveries.pending, (state) => {
                state.deliveryLoading = true;
                state.deliveryError = null;
            })
            .addCase(getUserDeliveries.fulfilled, (state, action) => {
                state.deliveryLoading = false;
                state.deliveries = action.payload?.data || [];
            })
            .addCase(getUserDeliveries.rejected, (state, action) => {
                state.deliveryLoading = false;
                state.deliveryError =
                    action.payload?.message || "Failed to fetch user deliveries.";
            })

            // GET DELIVERY HISTORY
            .addCase(getDeliveryHistory.pending, (state) => {
                state.deliveryLoading = true;
                state.deliveryError = null;
            })
            .addCase(getDeliveryHistory.fulfilled, (state, action) => {
                state.deliveryLoading = false;
                state.deliveryHistory =
                    action.payload?.data?.statusHistory ||
                    action.payload?.data ||
                    [];
            })
            .addCase(getDeliveryHistory.rejected, (state, action) => {
                state.deliveryLoading = false;
                state.deliveryError =
                    action.payload?.message || "Failed to fetch delivery history.";
            })

            // UPDATE DELIVERY STATUS
            .addCase(updateDeliveryStatus.pending, (state) => {
                state.deliveryLoading = true;
                state.deliveryError = null;
            })
            .addCase(updateDeliveryStatus.fulfilled, (state, action) => {
                state.deliveryLoading = false;
                mergeUpdatedDelivery(state, action.payload?.data);
            })
            .addCase(updateDeliveryStatus.rejected, (state, action) => {
                state.deliveryLoading = false;
                state.deliveryError =
                    action.payload?.message || "Failed to update delivery status.";
            })

            // UPDATE TRACKING DETAILS
            .addCase(updateTrackingDetails.pending, (state) => {
                state.deliveryLoading = true;
                state.deliveryError = null;
            })
            .addCase(updateTrackingDetails.fulfilled, (state, action) => {
                state.deliveryLoading = false;
                mergeUpdatedDelivery(state, action.payload?.data);
            })
            .addCase(updateTrackingDetails.rejected, (state, action) => {
                state.deliveryLoading = false;
                state.deliveryError =
                    action.payload?.message || "Failed to update tracking details.";
            })

            // CREATE DELIVERY
            .addCase(createDelivery.pending, (state) => {
                state.deliveryLoading = true;
                state.deliveryError = null;
            })
            .addCase(createDelivery.fulfilled, (state, action) => {
                state.deliveryLoading = false;

                const newDelivery = action.payload?.data;

                if (newDelivery) {
                    const exists = state.deliveries.some(
                        (item) => item.orderId === newDelivery.orderId
                    );

                    if (!exists) {
                        state.deliveries.unshift(newDelivery);
                    }
                }
            })
            .addCase(createDelivery.rejected, (state, action) => {
                state.deliveryLoading = false;
                state.deliveryError =
                    action.payload?.message || "Failed to create delivery.";
            })

            // DELETE DELIVERY
            .addCase(deleteDelivery.pending, (state) => {
                state.deliveryLoading = true;
                state.deliveryError = null;
            })
            .addCase(deleteDelivery.fulfilled, (state, action) => {
                state.deliveryLoading = false;

                // Assumes the delete thunk receives the orderId as its payload.
                const orderId = action.meta.arg;

                state.deliveries = state.deliveries.filter(
                    (item) => item.orderId !== orderId
                );

                if (state.deliveryDetails?.orderId === orderId) {
                    state.deliveryDetails = null;
                }
            })
            .addCase(deleteDelivery.rejected, (state, action) => {
                state.deliveryLoading = false;
                state.deliveryError =
                    action.payload?.message || "Failed to delete delivery.";
            });
    },
});

export default deliverySlice.reducer;