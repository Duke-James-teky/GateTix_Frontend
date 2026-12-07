import api from "./api";
import { endpoints } from "./endpoints";

export async function request(config) {
  const response = await api(config);
  return response.data;
}

export function buildQuery(params = {}) {
  const clean = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") clean[key] = value;
  });
  return clean;
}

// ---------------------------------------------------------------- auth
export const authService = {
  register: (payload) => request({ method: "post", url: endpoints.auth.register, data: payload }),
  verifyEmail: (payload) =>
    request({ method: "post", url: endpoints.auth.verifyEmail, data: payload }),
  resendVerification: (payload) =>
    request({ method: "post", url: endpoints.auth.resendVerification, data: payload }),
  login: (payload) => request({ method: "post", url: endpoints.auth.login, data: payload }),
  logout: () => request({ method: "post", url: endpoints.auth.logout }),
  logoutAll: () => request({ method: "post", url: endpoints.auth.logoutAll }),
  me: () => request({ method: "get", url: endpoints.auth.me }),
  forgotPassword: (payload) =>
    request({ method: "post", url: endpoints.auth.forgotPassword, data: payload }),
  resetPassword: (payload) =>
    request({ method: "post", url: endpoints.auth.resetPassword, data: payload }),
};

// ---------------------------------------------------------------- profile
export const userService = {
  update: (payload) => request({ method: "patch", url: endpoints.users.update, data: payload }),
  uploadAvatar: (file, onUploadProgress) => {
    const form = new FormData();
    form.append("file", file);
    return request({
      method: "put",
      url: endpoints.users.avatar,
      data: form,
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress,
    });
  },
  deactivate: (payload) =>
    request({ method: "delete", url: endpoints.users.deactivate, data: payload }),
};

// ---------------------------------------------------------------- events
export const eventService = {
  list: (params) =>
    request({ method: "get", url: endpoints.events.list, params: buildQuery(params) }),
  mine: (params) =>
    request({ method: "get", url: endpoints.events.mine, params: buildQuery(params) }),
  detail: (eventId) => request({ method: "get", url: endpoints.events.detail(eventId) }),
  manage: (eventId) => request({ method: "get", url: endpoints.events.manage(eventId) }),
  create: (payload) => request({ method: "post", url: endpoints.events.create, data: payload }),
  update: (eventId, payload) =>
    request({ method: "patch", url: endpoints.events.update(eventId), data: payload }),
  publish: (eventId) => request({ method: "post", url: endpoints.events.publish(eventId) }),
  unpublish: (eventId) => request({ method: "post", url: endpoints.events.unpublish(eventId) }),
  cancel: (eventId) => request({ method: "post", url: endpoints.events.cancel(eventId) }),
  uploadPoster: (eventId, file) => {
    const form = new FormData();
    form.append("file", file);
    return request({
      method: "put",
      url: endpoints.events.poster(eventId),
      data: form,
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  removePoster: (eventId) =>
    request({ method: "delete", url: endpoints.events.poster(eventId) }),
  uploadGalleryImage: (eventId, file) => {
    const form = new FormData();
    form.append("file", file);
    return request({
      method: "post",
      url: endpoints.events.gallery(eventId),
      data: form,
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  removeGalleryImage: (eventId, imageIndex) =>
    request({ method: "delete", url: endpoints.events.galleryImage(eventId, imageIndex) }),
  orders: (eventId, params) =>
    request({
      method: "get",
      url: endpoints.events.orders(eventId),
      params: buildQuery(params),
    }),
  report: (eventId) => request({ method: "get", url: endpoints.events.report(eventId) }),
  announcements: (eventId) =>
    request({ method: "get", url: endpoints.events.announcements(eventId) }),
  sendAnnouncement: (eventId, payload) =>
    request({ method: "post", url: endpoints.events.announcements(eventId), data: payload }),
  checkIn: (eventId, code) =>
    request({ method: "post", url: endpoints.events.checkIn(eventId), data: { code } }),
  waitlist: (eventId, params) =>
    request({
      method: "get",
      url: endpoints.events.waitlist(eventId),
      params: buildQuery(params),
    }),
};

// ---------------------------------------------------------------- tiers
export const tierService = {
  create: (eventId, payload) =>
    request({ method: "post", url: endpoints.tiers.create(eventId), data: payload }),
  update: (tierId, payload) =>
    request({ method: "patch", url: endpoints.tiers.update(tierId), data: payload }),
};

// ---------------------------------------------------------------- orders / payment
export const orderService = {
  create: (payload) => request({ method: "post", url: endpoints.orders.create, data: payload }),
  list: (params) =>
    request({ method: "get", url: endpoints.orders.list, params: buildQuery(params) }),
  detail: (orderId) => request({ method: "get", url: endpoints.orders.detail(orderId) }),
  startPayment: (orderId) =>
    request({ method: "post", url: endpoints.orders.startPayment(orderId) }),
  paymentStatus: (orderId) =>
    request({ method: "get", url: endpoints.orders.paymentStatus(orderId) }),
  verifyPayment: (orderId, reference) =>
    request({
      method: "post",
      url: endpoints.orders.verifyPayment(orderId),
      data: { reference },
    }),
  simulatePayment: (orderId) => request({ method: "post", url: endpoints.orders.pay(orderId) }),
  refund: (orderId) => request({ method: "post", url: endpoints.orders.refund(orderId) }),
};

export const ticketService = {
  list: (params) =>
    request({ method: "get", url: endpoints.tickets.list, params: buildQuery(params) }),
};

export const waitlistService = {
  join: (eventId, payload) =>
    request({ method: "post", url: endpoints.waitlist.join(eventId), data: payload }),
  mine: () => request({ method: "get", url: endpoints.waitlist.mine }),
  leave: (entryId) => request({ method: "delete", url: endpoints.waitlist.leave(entryId) }),
  claim: (entryId) => request({ method: "post", url: endpoints.waitlist.claim(entryId) }),
};

export const refundService = {
  create: (payload) => request({ method: "post", url: endpoints.refunds.create, data: payload }),
  list: (params) =>
    request({ method: "get", url: endpoints.refunds.list, params: buildQuery(params) }),
};

// ---------------------------------------------------------------- notifications
export const notificationService = {
  list: (params) =>
    request({ method: "get", url: endpoints.notifications.list, params: buildQuery(params) }),
  unreadCount: () => request({ method: "get", url: endpoints.notifications.unreadCount }),
  markRead: (notificationId) =>
    request({ method: "patch", url: endpoints.notifications.markRead(notificationId) }),
  markAllRead: () => request({ method: "post", url: endpoints.notifications.markAllRead }),
};

// ---------------------------------------------------------------- organiser application
export const organiserService = {
  apply: (payload) => request({ method: "post", url: endpoints.organisers.apply, data: payload }),
  myApplication: () => request({ method: "get", url: endpoints.organisers.myApplication }),
};

// ---------------------------------------------------------------- insights
export const insightService = {
  organiser: (params) =>
    request({ method: "get", url: endpoints.insights.organiser, params: buildQuery(params) }),
  admin: () => request({ method: "get", url: endpoints.insights.admin }),
};


// ---------------------------------------------------------------- subscriptions and AI
export const subscriptionService = {
  plans: (audience) =>
    request({ method: "get", url: endpoints.subscriptions.plans, params: buildQuery({ audience }) }),
  overview: () => request({ method: "get", url: endpoints.subscriptions.me }),
  history: () => request({ method: "get", url: endpoints.subscriptions.history }),
  payments: () => request({ method: "get", url: endpoints.subscriptions.payments }),
  credits: (audience) =>
    request({ method: "get", url: endpoints.subscriptions.credits(audience) }),
  usage: (limit = 50) =>
    request({ method: "get", url: endpoints.subscriptions.usage, params: { limit } }),
  start: (plan_code, billing_period = "monthly") =>
    request({ method: "post", url: endpoints.subscriptions.start, data: { plan_code, billing_period } }),
  verify: (reference) =>
    request({ method: "post", url: endpoints.subscriptions.verify, data: { reference } }),
  cancel: (subscriptionId, immediate = false) =>
    request({ method: "post", url: endpoints.subscriptions.cancel(subscriptionId), data: { immediate } }),
  renew: (subscriptionId) =>
    request({ method: "post", url: endpoints.subscriptions.renew(subscriptionId) }),
  concierge: (message, history = [], audience = "attendee") =>
    request({
      method: "post",
      url: endpoints.subscriptions.concierge,
      params: { audience },
      data: { message, history },
    }),
};
