import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, View } from "react-native";

import {
  AppScreen,
  AppText,
  Button,
  Card,
  Header,
  PageScroll,
} from "@/src/components/ui";
import { Input } from "@/src/components/ui/input";
import { formatDate } from "@/src/data/billing";
import { parseMoney, useMockData } from "@/src/data/mock-store";

export default function ExpenseScreen() {
  const { customerId } = useLocalSearchParams<{ customerId?: string }>();
  const { customers, saveExpense } = useMockData();
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const customer = customers.find((item) => item.id === customerId);
  const date = formatDate(new Date());
  const back = () =>
    router.canGoBack() ? router.back() : router.replace("/finance");

  function submit() {
    const value = parseMoney(amount);
    if (!description.trim() || value <= 0) {
      Alert.alert(
        "Revise os campos",
        "Informe a descrição e um valor maior que zero.",
      );
      return;
    }
    saveExpense({
      description: description.trim(),
      amount: value,
      date,
      customerId: customer?.id,
    });
    back();
  }

  return (
    <AppScreen>
      <Header title="Registrar despesa" back />
      <PageScroll className="gap-3 bg-white pt-3">
        <Card className="gap-3">
          <AppText variant="caption" tone="secondary">
            {customer ? `${customer.tradeName} · ${date}` : date}
          </AppText>
          <Input
            label="Descrição"
            required
            value={description}
            onChangeText={setDescription}
          />
          <Input
            label="Valor"
            required
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
          />
        </Card>
        <View className="flex-row gap-2">
          <Button variant="outline" className="flex-1" onPress={back}>
            Cancelar
          </Button>
          <Button className="flex-1" onPress={submit}>
            Salvar
          </Button>
        </View>
      </PageScroll>
    </AppScreen>
  );
}
