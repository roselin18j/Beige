import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { UserAuthApi } from "../../api/userAuth";




export const LoginUser = createAsyncThunk(
    "auth/loginuser",
    async (payload, { rejectWithValue }) => {
        try {
            const res = await UserAuthApi.login(payload);
            return res;
        } catch (err) {
            return rejectWithValue(err?.response?.data || { message: err.message });
        }
    }
);


export const registerUser = createAsyncThunk(
    "auth/register",
    async (payload, { rejectWithValue }) => {
        try {
            const res = await UserAuthApi.register(payload);
            return res;
        } catch (err) {
            return rejectWithValue(err?.response?.data || { message: err.message });
        }
    }
);

export const sendLoginOtp = createAsyncThunk(
    "auth/otp/send",
    async (payload, { rejectWithValue }) => {
        try {
            const res = await UserAuthApi.resendOTP(payload);
            return res;
        } catch (err) {
            return rejectWithValue(err?.response?.data || { message: err.message });
        }
    }
);

export const verifyLoginOtp = createAsyncThunk(
    "auth/otp/verify",
    async (payload, { rejectWithValue }) => {
        try {
            const res = await UserAuthApi.verifyOtp(payload);
            return res;
        } catch (err) {
            return rejectWithValue(err?.response?.data || { message: err.message });
        }
    }
);

export const forgotPassword = createAsyncThunk(
    "auth/forgot-password",
    async (payload, { rejectWithValue }) => {
        try {
            const res = await UserAuthApi.forgotPassword(payload);
            return res;
        } catch (err) {
            return rejectWithValue(err?.response?.data || { message: err.message });
        }
    }
);

export const resetPassword = createAsyncThunk(
    "auth/reset-password",
    async (payload, { rejectWithValue }) => {
        try {
            const res = await UserAuthApi.resetPassword(payload);
            return res;
        } catch (err) {
            return rejectWithValue(err?.response?.data || { message: err.message });
        }
    }
);




function readStoredUser() {
    try {
        return JSON.parse(localStorage.getItem("userData")) || null;
    } catch {
        return null;
    }
}

const initialState = {
    userData: readStoredUser(),
    wallets: null,
    loading: false,
    isLogin: !!localStorage.getItem("token"),
    error: null,
    authChecked: true
};


const authSlice = createSlice({
    name: "auth",
    initialState,
    reducers: {
        establishSession: (state, { payload }) => {
            localStorage.setItem("token", payload.token);
            localStorage.setItem("userData", JSON.stringify(payload.user));
            state.userData = payload.user;
            state.isLogin = true;
            state.authChecked = true;
        },
        updateAuthUser: (state, action) => {
            state.userData = { ...state.userData, ...action.payload };
            localStorage.setItem("userData", JSON.stringify(state.userData));
        },
        resetAuth: (state) => {
            // Clear localStorage
            localStorage.removeItem("token");
            localStorage.removeItem("userData");

            // Clear Redux state
            state.userData = null;
            state.wallets = null;
            state.isLogin = false;
            state.loading = false;
            state.error = null;
            state.authChecked = true;
        },
    },
    extraReducers: (builder) => {
        builder


            .addCase(LoginUser.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(LoginUser.fulfilled, (state) => {
                state.loading = false;
            })
            .addCase(LoginUser.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload?.message || "Registration failed";
            })

            .addCase(registerUser.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(registerUser.fulfilled, (state) => {
                state.loading = false;
            })
            .addCase(registerUser.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload?.message || "Registration failed";
            })


            .addCase(sendLoginOtp.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(sendLoginOtp.fulfilled, (state) => {
                state.loading = false;
            })
            .addCase(sendLoginOtp.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload?.message || "Could not send the code";
            })

            .addCase(verifyLoginOtp.pending, (state) => {
                state.loading = true;
                state.error = null;
            })




            .addCase(verifyLoginOtp.fulfilled, (state, action) => {
                state.loading = false;

                const response = action.payload;

                if (response?.success) {
                    localStorage.setItem("token", response.token);
                    state.userData = response.user;
                    localStorage.setItem("userData", JSON.stringify(response.user));
                    state.isLogin = true;
                }

                state.authChecked = true;
            })

            .addCase(verifyLoginOtp.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload?.message || "Invalid or expired code";
            })

            .addCase(forgotPassword.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(forgotPassword.fulfilled, (state) => {
                state.loading = false;
            })
            .addCase(forgotPassword.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload?.message || "Could not send the reset link";
            })

            .addCase(resetPassword.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(resetPassword.fulfilled, (state) => {
                state.loading = false;
            })
            .addCase(resetPassword.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload?.message || "Could not reset the password";
            });
    },
});


export const { establishSession, resetAuth, updateAuthUser } = authSlice.actions;
export const selectAuthUser = (state) => state.auth.userData;
export const selectIsLogin = (state) => state.auth.isLogin;
export const selectAuthLoading = (state) => state.auth.loading;
export const selectAuthError = (state) => state.auth.error;
export const selectAuthChecked = (state) => state.auth.authChecked;
export const selectUserWallet = (state) => state.auth.wallets;
export default authSlice.reducer;