import { useLocalSearchParams } from "expo-router";

import { UnderDevelopment } from "@/src/components/ui/under-development";

export default function PaymentReceiptScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();

  return <UnderDevelopment />;
}
