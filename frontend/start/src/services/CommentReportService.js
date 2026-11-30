import http from "@/services/httpservice";

function getErrorMessage(error) {
  return error.response?.data?.message || error.response?.data?.error || error.message || "درخواست انجام نشد.";
}

const CommentReportService = {
  async report(commentId, values) {
    try {
      const response = await http.post(`/comment/${encodeURIComponent(commentId)}/report`, values);
      return response.data?.data?.report || null;
    } catch (error) {
      throw new Error(getErrorMessage(error), { cause: error });
    }
  },
  async getPending() {
    try {
      const response = await http.get("/comment/reports/pending");
      return response.data?.data?.reports || [];
    } catch (error) {
      throw new Error(getErrorMessage(error), { cause: error });
    }
  },
  async review(reportId, action, note) {
    try {
      const response = await http.patch(`/comment/reports/${encodeURIComponent(reportId)}`, { action, note });
      return response.data?.data?.report || null;
    } catch (error) {
      throw new Error(getErrorMessage(error), { cause: error });
    }
  },
};

export default CommentReportService;
