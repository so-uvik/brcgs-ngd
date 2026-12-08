import axios from "axios";
import qs from "qs";
import ContentType from "./ContentType";
import HttpStatus from "./HttpStatus";
import {
  getAccessToken,
  verifyAuth,
} from "../../Authentication/Auth";
import { dispatch } from "../App/App";
import setError from "../../store/error/actions/setError";
import getErrorMessage from "./getErrorMessage";

declare module "axios" {
  export interface AxiosRequestConfig {
    readonly noGlobalError?: boolean;
  }
}

const axiosApi = axios.create({
  baseURL: process.env.REACT_APP_AXIOS_API,
  headers: {
    Accept: "application/json",
    "Content-Type": ContentType.APPLICATION_JSON,
  },
  paramsSerializer(params) {
    return qs.stringify(params, { indices: false });
  },
});


const isPrivatePage = () =>
  window.location.pathname.startsWith("/private");

let authenticationInProgress = false;

axiosApi.interceptors.request.use(
  async (requestConfig) => {
    if (!isPrivatePage()) {
      return requestConfig;
    }

    try {
      const accessToken = await getAccessToken();

      if (!accessToken) {
        throw new Error("Access token is empty.");
      }

      requestConfig.headers = requestConfig.headers ?? {};
      requestConfig.headers.Authorization = `Bearer ${accessToken}`;

      return requestConfig;
    } catch (error) {
      if (!authenticationInProgress) {
        authenticationInProgress = true;

        try {
          await verifyAuth();
        } finally {
          authenticationInProgress = false;
        }
      }

      return Promise.reject(error);
    }
  }
);

axiosApi.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (axios.isCancel(error)) {
      return Promise.reject(error);
    }

    if (error.config?.noGlobalError) {
      return Promise.reject(error);
    }

    const status = error.response?.status;

    if (status === HttpStatus.UNAUTHORIZED) {
      // loging only on private area
      if (
        isPrivatePage() &&
        !authenticationInProgress
      ) {
        authenticationInProgress = true;

        try {
          await verifyAuth();
        } catch (authError) {
          console.error(
            "Authentication refresh failed:",
            authError
          );
        } finally {
          authenticationInProgress = false;
        }
      }

      return Promise.reject(error);
    }

    const method = error.config?.method;

    dispatch(setError(getErrorMessage(status, method)));

    return Promise.reject(error);
  }
);

export default axiosApi;
