export async function apiRequest(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) {
    const message =
      typeof data.detail === "string"
        ? data.detail
        : "Check the form details and try again.";
    throw new Error(message);
  }
  return data;
}

export function authJsonOptions(method, body, token = localStorage.token || "") {
  return {
    method,
    headers: {
      "Content-Type": "application/json",
      "X-Token": token,
    },
    body: body ? JSON.stringify(body) : undefined,
  };
}

export async function adminRequest(path, adminKey, method = "GET", body) {
  return apiRequest(`/api/admin${path}`, {
    method,
    headers: {
      "X-Admin-Key": adminKey,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}
