export function showBrowserNotification(
  message,
  {
    NotificationCtor = globalThis.Notification,
    focusWindow = () => globalThis.focus(),
  } = {},
) {
  if (!NotificationCtor || NotificationCtor.permission !== 'granted') return null;

  const notification = new NotificationCtor(message.title, { body: message.body });
  notification.onclick = () => {
    focusWindow();
    notification.close();
  };

  return notification;
}
