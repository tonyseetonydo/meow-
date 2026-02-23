export const requestNotificationPermission = async () => {
  if (typeof window === "undefined" || !window.Notification) return "denied" as NotificationPermission;
  if (Notification.permission === "granted") return "granted";
  return Notification.requestPermission();
};

export const canNotify = () => typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted";

export const pushNotification = (title: string, body: string) => {
  if (!canNotify()) return;
  new Notification(title, { body });
};
