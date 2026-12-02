import { router, useLocalSearchParams } from "expo-router";
import { ChevronRight, MapPin, Phone } from "lucide-react-native";
import { useState } from "react";
import { Alert, Pressable, View } from "react-native";

import {
  AppScreen,
  AppText,
  Badge,
  Button,
  Card,
  Header,
  PageScroll,
} from "@/src/components/ui";
import { Choice } from "@/src/components/ui/catalog-controls";
import { Input } from "@/src/components/ui/input";
import {
  changeBillingPolicy,
  defaultBillingPolicy,
  frequencies,
  weekdays,
} from "@/src/data/billing";
import { money, parseMoney, useMockData } from "@/src/data/mock-store";
import { colors } from "@/src/theme";

const tolerances = [
  "0 dias",
  "1 dia",
  "2 dias",
  "3 dias",
  "4 dias",
  "5 dias",
  "7 dias",
  "10 dias",
  "15 dias",
  "30 dias",
];

export default function EditCustomerInfo() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { customers, saveCustomer } = useMockData();
  const current = customers.find((item) => item.id === id);
  const [fields, setFields] = useState({
    tradeName: current?.tradeName ?? "",
    legalName: current?.legalName ?? "",
    document: current?.document ?? "",
    contactName: current?.contactName ?? "",
    phone: current?.phone ?? "",
    email: current?.email ?? "",
    address: current?.address ?? "",
    locality: current?.locality ?? "",
    postalCode: current?.postalCode ?? "",
    creditLimit: current ? money(current.creditLimit) : "",
    notes: current?.notes ?? "",
  });
  const [policyDraft, setPolicy] = useState<typeof defaultBillingPolicy>();
  const policy = policyDraft ?? current?.billingPolicy ?? defaultBillingPolicy;
  const update = (key: keyof typeof fields) => (value: string) =>
    setFields((previous) => ({ ...previous, [key]: value }));
  const initials = (current?.tradeName ?? fields.tradeName)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const tolerance =
    policy.tolerance === 1 ? "1 dia" : `${policy.tolerance} dias`;

  function back() {
    if (router.canGoBack()) router.back();
    else router.replace("/customers");
  }

  function submit() {
    if (
      !fields.tradeName.trim() ||
      !fields.phone.trim() ||
      !fields.document.trim()
    ) {
      Alert.alert(
        "Campos obrigatórios",
        "Informe o nome fantasia, o documento e o telefone.",
      );
      return;
    }
    const savedId = saveCustomer({
      ...current,
      ...fields,
      id,
      tradeName: fields.tradeName.trim(),
      creditLimit: parseMoney(fields.creditLimit),
      active: current?.active ?? true,
      ...(current
        ? changeBillingPolicy(current, policy)
        : { billingPolicy: policy }),
    });
    if (current && router.canGoBack()) router.back();
    else
      router.replace({
        pathname: "/customers/details",
        params: { id: savedId },
      });
  }

  if (id && !current)
    return (
      <AppScreen>
        <Header title="Editar cliente" back />
        <PageScroll>
          <AppText>Cliente não encontrado.</AppText>
        </PageScroll>
      </AppScreen>
    );
  return (
    <AppScreen>
      <Header title={current ? "Editar cliente" : "Novo cliente"} back />
      <PageScroll className="gap-3 bg-white pt-3">
        {current && (
          <Card className="flex-row items-start gap-3 !rounded-input !p-3">
            <View className="h-14 w-14 items-center justify-center rounded-full bg-danger-light">
              <AppText variant="screenTitle" tone="danger">
                {initials}
              </AppText>
            </View>
            <View className="min-w-0 flex-1 gap-1">
              <AppText variant="sectionTitle">{current.tradeName}</AppText>
              <AppText variant="caption" tone="secondary">
                {current.document || "Sem documento"}
              </AppText>
              {current.phone && (
                <View className="flex-row items-center gap-1">
                  <Phone size={14} color={colors.text.secondary} />
                  <AppText variant="caption" tone="secondary">
                    {current.phone}
                  </AppText>
                </View>
              )}
              {!!current.address && (
                <View className="flex-row items-start gap-1">
                  <MapPin size={14} color={colors.text.secondary} />
                  <AppText
                    variant="caption"
                    tone="secondary"
                    className="flex-1"
                  >
                    {[current.address, current.locality, current.postalCode]
                      .filter(Boolean)
                      .join(" · ")}
                  </AppText>
                </View>
              )}
            </View>
            <Badge variant={current.active ? "success" : "neutral"}>
              {current.active ? "Ativo" : "Inativo"}
            </Badge>
          </Card>
        )}
        <Card className="gap-3 !rounded-input !p-3">
          <AppText variant="cardTitle" className="!text-brand">
            Informações do cliente
          </AppText>
          <View className="flex-row gap-2">
            <Input
              containerClassName="min-w-0 flex-1"
              label="Nome fantasia"
              required
              value={fields.tradeName}
              onChangeText={update("tradeName")}
            />
            <Input
              containerClassName="min-w-0 flex-1"
              label="Razão social"
              value={fields.legalName}
              onChangeText={update("legalName")}
            />
          </View>
          <View className="flex-row gap-2">
            <Input
              containerClassName="min-w-0 flex-1"
              label="CNPJ / CPF"
              required
              value={fields.document}
              onChangeText={update("document")}
            />
            <Input
              containerClassName="min-w-0 flex-1"
              label="Responsável"
              value={fields.contactName}
              onChangeText={update("contactName")}
            />
          </View>
          <View className="flex-row gap-2">
            <Input
              containerClassName="min-w-0 flex-1"
              label="Telefone"
              required
              value={fields.phone}
              onChangeText={update("phone")}
              keyboardType="phone-pad"
            />
            <Input
              containerClassName="min-w-0 flex-1"
              label="E-mail"
              value={fields.email}
              onChangeText={update("email")}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>
          <Input
            label="Endereço"
            value={fields.address}
            onChangeText={update("address")}
          />
          <View className="flex-row gap-2">
            <Input
              containerClassName="min-w-0 flex-[2]"
              label="Bairro / Cidade / UF"
              value={fields.locality}
              onChangeText={update("locality")}
            />
            <Input
              containerClassName="min-w-0 flex-1"
              label="CEP"
              value={fields.postalCode}
              onChangeText={update("postalCode")}
              keyboardType="number-pad"
            />
          </View>
          <Input
            containerClassName="w-2/3"
            label="Limite de crédito"
            value={fields.creditLimit}
            onChangeText={update("creditLimit")}
            keyboardType="decimal-pad"
          />
          <Input
            label="Observações"
            value={fields.notes}
            onChangeText={update("notes")}
            multiline
            inputContainerClassName="!h-auto min-h-16"
          />
        </Card>
        <Card className="gap-2 !rounded-input !p-3">
          <View className="flex-row flex-wrap items-center justify-between gap-2">
            <AppText variant="cardTitle" className="!text-brand">
              Política de fechamento
            </AppText>
            {current && (
              <Pressable
                accessibilityRole="button"
                className="flex-row items-center gap-1"
                onPress={() =>
                  router.push({
                    pathname: "/customers/billing-policy",
                    params: { id: current.id },
                  })
                }
              >
                <AppText variant="caption" className="!text-brand">
                  Ver política
                </AppText>
                <ChevronRight size={15} color={colors.brand.primary} />
              </Pressable>
            )}
          </View>
          <View className="flex-row items-start gap-2">
            <View className="min-w-0 flex-1">
              <Choice
                label="Tipo"
                value={policy.frequency}
                options={frequencies}
                onChange={(frequency) => setPolicy({ ...policy, frequency })}
              />
            </View>
            {policy.frequency === "Semanal" && (
              <View className="min-w-0 flex-1">
                <Choice
                  label="Dia"
                  value={weekdays[policy.closingDay]}
                  options={weekdays}
                  onChange={(day) =>
                    setPolicy({ ...policy, closingDay: weekdays.indexOf(day) })
                  }
                />
              </View>
            )}
            <View className="min-w-0 flex-1">
              <Choice
                label="Tolerância"
                value={tolerance}
                options={tolerances}
                onChange={(value) =>
                  setPolicy({ ...policy, tolerance: parseInt(value, 10) })
                }
              />
            </View>
          </View>
        </Card>
        <View className="flex-row gap-2">
          <Button
            className="flex-1 !border-danger !px-1"
            variant="outline"
            size="md"
            onPress={back}
          >
            <AppText variant="label" tone="danger">
              Cancelar
            </AppText>
          </Button>
          <Button className="flex-1 !px-1" size="md" onPress={submit}>
            {current ? "Salvar alterações" : "Salvar"}
          </Button>
        </View>
      </PageScroll>
    </AppScreen>
  );
}
