import React, { useEffect, useState } from "react";
import { Alert, Platform } from "react-native";
import {
  AndroidImportance, cancelScheduledNotificationAsync, getAllScheduledNotificationsAsync,
  requestPermissionsAsync, scheduleNotificationAsync, SchedulableTriggerInputTypes, setNotificationChannelAsync,
} from "expo-notifications";
import { Row, Card } from "@/components/tester/Cards";

const ID = "runway35-daily";
export const stopReminder = () => cancelScheduledNotificationAsync(ID);

export default function Reminder() {
  const [active, setActive] = useState<boolean>();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    getAllScheduledNotificationsAsync().then(list => setActive(list.some(n => n.identifier === ID))).catch(() => {});
  }, []);
  async function toggle() {
    if (busy || active === undefined) return;
    setBusy(true);
    try {
      if (active) await stopReminder();
      else {
        if (Platform.OS === "android") await setNotificationChannelAsync(ID, {
          name: "Daily Challenge", importance: AndroidImportance.DEFAULT,
        });
        if (!(await requestPermissionsAsync()).granted) {
          Alert.alert("Reminders are off", "Allow notifications for Runway 35 in your device settings to enable reminders.");
          return;
        }
        await scheduleNotificationAsync({
          identifier: ID,
          content: { title: "Runway 35", body: "Ready for today’s landing? Try the Daily Challenge." },
          trigger: { type: SchedulableTriggerInputTypes.DAILY, hour: 18, minute: 0, channelId: ID },
        });
      }
      setActive(!active);
    } catch { Alert.alert("Reminder unavailable", "The schedule could not be changed. Please try again."); }
    finally { setBusy(false); }
  }
  return active === undefined ? null : <Card>
    <Row first icon="notifications-none" hue="red" title="Daily Challenge reminder" value={busy ? "…" : active ? "On" : "Off"}
      detail="One local notification at 18:00 each day" onPress={() => void toggle()} />
  </Card>;
}
