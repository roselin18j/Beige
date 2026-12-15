import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { commonApi } from "../../api/common";

const rejectError = (err, fallback) =>
    err?.response?.data || {
        message: err?.message || fallback,
    };

export const productList = createAsyncThunk(
    "common/productList",
    async (payload, { rejectWithValue }) => {
        try {
            return await commonApi.productList(payload);
        } catch (err) {
            return rejectWithValue(rejectError(err, "Failed to fetch products."));
        }
    }
);

export const Wishlist = createAsyncThunk(
    "common/Wishlist",
    async (payload, { rejectWithValue }) => {
        try {
            return await commonApi.Wishlist(payload);
        } catch (err) {
            return rejectWithValue(rejectError(err, "Failed to fetch wishlist."));
        }
    }
);

export const cartList = createAsyncThunk(
    "common/cartList",
    async (payload, { rejectWithValue }) => {
        try {
            return await commonApi.cartList(payload);
        } catch (err) {
            return rejectWithValue(rejectError(err, "Failed to fetch cart."));
        }
    }
);

export const createOrder = createAsyncThunk(
    "common/createOrder",
    async (payload, { rejectWithValue }) => {
        try {
            return await commonApi.createOrder(payload);
        } catch (err) {
            return rejectWithValue(rejectError(err, "Failed to create order."));
        }
    }
);

export const verifyPayment = createAsyncThunk(
    "common/verifyPayment",
    async (payload, { rejectWithValue }) => {
        try {
            return await commonApi.verifyPayment(payload);
        } catch (err) {
            return rejectWithValue(rejectError(err, "Failed to verify payment."));
        }
    }
);

export const pastOrders = createAsyncThunk(
    "common/pastOrders",
    async (payload, { rejectWithValue }) => {
        try {
            return await commonApi.pastOrders(payload);
        } catch (err) {
            return rejectWithValue(rejectError(err, "Failed to fetch past orders."));
        }
    }
);


export const returnOrder = createAsyncThunk(
    "common/returnOrder",
    async (payload, { rejectWithValue }) => {
        try {
            return await commonApi.returnOrder(payload);
        } catch (err) {
            return rejectWithValue(rejectError(err, "Failed to fetch past orders."));
        } 
    }
);



export const getProductPrice = createAsyncThunk(
    "common/getProductPrice",
    async (payload, { rejectWithValue }) => {
        try {
            return await commonApi.getProductPrice(payload);
        } catch (err) {
            return rejectWithValue(rejectError(err, "Failed to fetch past orders."));
        }
    }
);




const initialState = {
    products: [],
    wishlist: [],
    cart: [],
    loading: false,
    error: null,
};

const commonSlice = createSlice({
    name: "common",
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        builder
            // PRODUCT LIST
            .addCase(productList.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(productList.fulfilled, (state, action) => {
                state.loading = false;
                state.products = action.payload?.data || [];
            })
            .addCase(productList.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload?.message || "Failed to fetch products.";
            })

            // WISHLIST
            .addCase(Wishlist.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(Wishlist.fulfilled, (state, action) => {
                state.loading = false;
                state.wishlist = action.payload?.data || [];
            })
            .addCase(Wishlist.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload?.message || "Failed to fetch wishlist.";
            })

            // CART
            .addCase(cartList.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(cartList.fulfilled, (state, action) => {
                state.loading = false;
                state.cart = action.payload?.data || [];
            })
            .addCase(cartList.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload?.message || "Failed to fetch cart.";
            });
    },
});

export default commonSlice.reducer;