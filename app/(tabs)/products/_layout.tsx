import { Stack } from "expo-router";

export const unstable_settings = { anchor: "index" };

export default function ProductsLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
