import http from "@/services/httpservice";

function getServerMessage(error) {
  return (
    error.response?.data?.message ||
    error.response?.data?.error ||
    error.message ||
    "خطایی رخ داد. دوباره تلاش کنید."
  );
}

function toSafeUser(user) {
  if (!user) return null;
  const { password, ...safeUser } = user;
  return safeUser;
}

async function sendAuthRequest(endpoint, credentials) {
  try {
    const response = await http.post(`/user/${endpoint}`, credentials);
    const { message, user } = response.data?.data || {};
    return { message, user: toSafeUser(user) };
  } catch (error) {
    throw new Error(getServerMessage(error), { cause: error });
  }
}

const Authservice = {
  signup: (values) => sendAuthRequest("signup", values),
  signin: (values) => sendAuthRequest("signin", values),
  async getProfile() {
    try {
      const response = await http.get("/user/profile");
      return toSafeUser(response.data?.data?.user);
    } catch (error) {
      throw new Error(getServerMessage(error), { cause: error });
    }
  },
  async updateProfile(values) {
    try {
      const response = await http.patch("/user/update", values);
      const { message, user } = response.data?.data || {};
      return { message, user: toSafeUser(user) };
    } catch (error) {
      throw new Error(getServerMessage(error), { cause: error });
    }
  },
  async updateAvatar(file) {
    try {
      const formData = new FormData();
      formData.append("avatar", file);
      const response = await http.post("/user/upload-avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const { message, user } = response.data?.data || {};
      return { message, user: toSafeUser(user) };
    } catch (error) {
      throw new Error(getServerMessage(error), { cause: error });
    }
  },
  async deleteAvatar() {
    try {
      const response = await http.delete("/user/avatar");
      const { message, user } = response.data?.data || {};
      return { message, user: toSafeUser(user) };
    } catch (error) {
      throw new Error(getServerMessage(error), { cause: error });
    }
  },
  async recordPostRead(postId) {
    try {
      const response = await http.post(`/post/read/${encodeURIComponent(postId)}`);
      return response.data?.data || null;
    } catch (error) {
      throw new Error(getServerMessage(error), { cause: error });
    }
  },
  async recordReadingTime(postId, seconds, day) {
    try {
      const response = await http.post(`/post/read/${encodeURIComponent(postId)}/time`, { seconds, day });
      return response.data?.data || null;
    } catch (error) {
      throw new Error(getServerMessage(error), { cause: error });
    }
  },
  async getDashboard() {
    try {
      const response = await http.get("/user/dashboard");
      return response.data?.data || null;
    } catch (error) {
      throw new Error(getServerMessage(error), { cause: error });
    }
  },
  async getRecommendations({ page = 1, limit = 6, exclude = [], after, latest = false } = {}) {
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (exclude.length) params.set("exclude", exclude.join(","));
      if (after) params.set("after", after);
      if (latest) params.set("latest", "true");
      const response = await http.get(`/user/recommendations?${params.toString()}`);
      return response.data?.data || { recommendations: [], pagination: null };
    } catch (error) {
      throw new Error(getServerMessage(error), { cause: error });
    }
  },
  async getMyComments(page = 1, limit = 3) {
    try {
      const response = await http.get(`/user/comments?page=${page}&limit=${limit}`);
      return response.data?.data || { comments: [], pagination: null };
    } catch (error) {
      throw new Error(getServerMessage(error), { cause: error });
    }
  },
  async getAuthorFeedback(page = 1, limit = 3) {
    try {
      const response = await http.get(`/user/author-feedback?page=${page}&limit=${limit}`);
      return response.data?.data || { comments: [], pagination: null };
    } catch (error) {
      throw new Error(getServerMessage(error), { cause: error });
    }
  },
  async getUsers() {
    try {
      const response = await http.get("/user/list");
      return response.data?.data?.users || [];
    } catch (error) {
      throw new Error(getServerMessage(error), { cause: error });
    }
  },
  async updateUserRole(userId, role) {
    try {
      const response = await http.patch(`/user/${encodeURIComponent(userId)}/role`, { role });
      return response.data?.data?.user || null;
    } catch (error) {
      throw new Error(getServerMessage(error), { cause: error });
    }
  },
  async getMyAuthorApplication() {
    try {
      const response = await http.get("/user/author-application/mine");
      return response.data?.data?.application || null;
    } catch (error) {
      throw new Error(getServerMessage(error), { cause: error });
    }
  },
  async submitAuthorApplication(values) {
    try {
      const response = await http.post("/user/author-application", values);
      return response.data?.data?.application || null;
    } catch (error) {
      throw new Error(getServerMessage(error), { cause: error });
    }
  },
  async getPendingAuthorApplications() {
    try {
      const response = await http.get("/user/author-applications");
      return response.data?.data?.applications || [];
    } catch (error) {
      throw new Error(getServerMessage(error), { cause: error });
    }
  },
  async reviewAuthorApplication(id, action, note) {
    try {
      const response = await http.patch(`/user/author-applications/${encodeURIComponent(id)}`, { action, note });
      return response.data?.data?.application || null;
    } catch (error) {
      throw new Error(getServerMessage(error), { cause: error });
    }
  },
  async logout() {
    try {
      const response = await http.post("/user/logout");
      return response.data?.data || response.data;
    } catch (error) {
      throw new Error(getServerMessage(error), { cause: error });
    }
  },
};

export default Authservice;
