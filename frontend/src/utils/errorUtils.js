import axios from 'axios';

export function parseApiError(error, fallback = 'Đã xảy ra lỗi, vui lòng thử lại') {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const data = error.response?.data;

    if (data && typeof data === 'object') {
      return {
        message: data.message || fallback,
        code: data.code,
        status,
        fieldErrors: data.errors,
      };
    }

    if (error.code === 'ERR_NETWORK') {
      return {
        message: 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng.',
        code: 'NETWORK_ERROR',
      };
    }

    return { message: fallback, status };
  }

  if (error instanceof Error && error.message) {
    return { message: error.message };
  }

  return { message: fallback };
}
