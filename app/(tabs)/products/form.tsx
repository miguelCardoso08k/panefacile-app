import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import {
  Camera,
  Check,
  ChevronRight,
  Package,
  Tag,
  Trash2,
} from "lucide-react-native";
import { useState } from "react";
import { Alert, Pressable, Switch, View } from "react-native";

import { ProductImage } from "@/src/components/product-image";
import {
  AppScreen,
  AppText,
  Button,
  Card,
  Header,
  PageScroll,
} from "@/src/components/ui";
import { Choice } from "@/src/components/ui/catalog-controls";
import { Input } from "@/src/components/ui/input";
import { money, parseMoney, useMockData } from "@/src/data/mock-store";
import {
  productCategories,
  productCategory,
  productUnits,
} from "@/src/data/product-catalog";
import { colors } from "@/src/theme";

const productionTypes = ["Sob demanda", "Estoque"] as const;
const brand = colors.brand.primary;

export default function ProductFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { products, saveProduct } = useMockData();
  const current = products.find((item) => item.id === id);
  const [name, setName] = useState(current?.name ?? "");
  const [description, setDescription] = useState(current?.description ?? "");
  const [unit, setUnit] = useState(current?.unit ?? "Unidade");
  const [category, setCategory] = useState(
    current ? productCategory(current) : "Pães",
  );
  const [code, setCode] = useState(current?.code ?? "");
  const [defaultPrice, setDefaultPrice] = useState(
    current ? money(current.defaultPrice) : "",
  );
  const [minimumPrice, setMinimumPrice] = useState(
    current ? money(current.minimumPrice) : "",
  );
  const [production, setProduction] = useState(
    current?.production ?? "Sob demanda",
  );
  const [stock, setStock] = useState(current?.stock?.toString() ?? "0");
  const [active, setActive] = useState(current?.active ?? true);
  const [notes, setNotes] = useState(current?.notes ?? "");
  const [photoUri, setPhotoUri] = useState(current?.photoUri);
  const units = productUnits.includes(unit)
    ? productUnits
    : [...productUnits, unit];

  async function selectPhoto() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 1,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      const allowed = asset.mimeType
        ? /^image\/(jpeg|png|webp)$/i.test(asset.mimeType)
        : /\.(jpe?g|png|webp)$/i.test(asset.fileName ?? asset.uri);
      const bytes =
        asset.fileSize ?? (await (await fetch(asset.uri)).blob()).size;
      if (!allowed || bytes > 5 * 1024 * 1024) {
        Alert.alert(
          "Foto inválida",
          "Selecione um JPG, PNG ou WEBP de até 5 MB.",
        );
        return;
      }
      setPhotoUri(asset.uri);
    } catch {
      Alert.alert(
        "Não foi possível abrir a foto",
        "Selecione a imagem novamente.",
      );
    }
  }

  function back() {
    if (router.canGoBack()) router.back();
    else router.replace("/products");
  }

  function submit() {
    const price = parseMoney(defaultPrice);
    const minimum = parseMoney(minimumPrice);
    const quantity = Number(stock.replace(",", "."));
    if (
      !name.trim() ||
      price <= 0 ||
      !minimumPrice.trim() ||
      minimum < 0 ||
      minimum > price
    ) {
      Alert.alert(
        "Revise os campos",
        "Informe o nome, um preço padrão positivo e um mínimo de zero até o preço padrão.",
      );
      return;
    }
    if (
      production === "Estoque" &&
      (!stock.trim() || !Number.isFinite(quantity) || quantity < 0)
    ) {
      Alert.alert(
        "Estoque inválido",
        "Informe uma quantidade igual ou maior que zero.",
      );
      return;
    }
    const productCode = code.trim();
    if (
      productCode &&
      products.some(
        (item) =>
          item.id !== id &&
          item.code?.toLowerCase() === productCode.toLowerCase(),
      )
    ) {
      Alert.alert(
        "Código em uso",
        "Informe um código diferente para este produto.",
      );
      return;
    }
    saveProduct({
      id,
      name: name.trim(),
      description,
      unit,
      category,
      code: productCode || undefined,
      defaultPrice: price,
      minimumPrice: minimum,
      production,
      stock: production === "Estoque" ? quantity : undefined,
      notes,
      active,
      photoUri,
      icon: current?.icon ?? "🥖",
    });
    back();
  }

  function deactivate() {
    if (!current) return;
    Alert.alert("Inativar produto", current.name, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Inativar",
        style: "destructive",
        onPress: () => {
          saveProduct({ ...current, active: false });
          back();
        },
      },
    ]);
  }

  if (id && !current)
    return (
      <AppScreen>
        <Header title="Editar produto" back />
        <PageScroll>
          <AppText>Produto não encontrado.</AppText>
        </PageScroll>
      </AppScreen>
    );
  return (
    <AppScreen>
      <Header
        title={current ? "Editar produto" : "Novo produto"}
        back
        action={
          <Button
            size="sm"
            className="!px-2"
            accessibilityLabel="Salvar produto"
            onPress={submit}
          >
            <Check size={20} color="white" />
          </Button>
        }
      />
      <PageScroll className="gap-3 bg-white pt-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            photoUri || current ? "Alterar foto" : "Adicionar foto"
          }
          className="min-h-28 flex-row items-center justify-center rounded-input border border-dashed border-border bg-surface-muted p-3"
          onPress={selectPhoto}
        >
          {(current || photoUri) && (
            <View className="flex-1 items-center border-r border-border">
              <ProductImage
                large
                product={{ photoUri, icon: current?.icon ?? "🥖" }}
              />
            </View>
          )}
          <View className="flex-1 items-center gap-1">
            <View className="rounded-full bg-brand-light p-3">
              <Camera size={21} color={brand} />
            </View>
            <AppText variant="label" className="!text-brand">
              {photoUri || current ? "Alterar foto" : "Adicionar foto"}
            </AppText>
            <AppText variant="caption" tone="secondary" className="text-center">
              JPG, PNG ou WEBP · Máx. 5 MB
            </AppText>
          </View>
        </Pressable>
        <Input
          label="Nome do produto"
          required
          value={name}
          onChangeText={setName}
        />
        <Choice
          label="Categoria *"
          value={category}
          options={productCategories}
          onChange={setCategory}
        />
        <Input
          label="Código"
          value={code}
          onChangeText={setCode}
          autoCapitalize="characters"
        />
        <Input
          label="Descrição"
          value={description}
          onChangeText={setDescription}
          multiline
          inputContainerClassName="!h-auto min-h-16"
        />
        <Choice
          label="Unidade *"
          value={unit}
          options={units}
          onChange={setUnit}
        />
        <View className="flex-row gap-2">
          <Input
            containerClassName="min-w-0 flex-1"
            label="Preço padrão"
            required
            value={defaultPrice}
            onChangeText={setDefaultPrice}
            keyboardType="decimal-pad"
          />
          <Input
            containerClassName="min-w-0 flex-1"
            label="Preço mínimo"
            required
            value={minimumPrice}
            onChangeText={setMinimumPrice}
            keyboardType="decimal-pad"
            helperText="Valores abaixo do mínimo exigem justificativa."
          />
        </View>
        {current && (
          <Card
            className="flex-row items-center gap-3 !rounded-input !border-brand !p-3"
            accessibilityRole="button"
            onPress={() =>
              router.push({
                pathname: "/products/customer-prices",
                params: { id: current.id },
              })
            }
          >
            <Tag size={20} color={brand} />
            <View className="flex-1">
              <AppText variant="label" className="!text-brand">
                Preços personalizados
              </AppText>
              <AppText variant="caption" tone="secondary">
                Defina preços por cliente.
              </AppText>
            </View>
            <ChevronRight size={17} color={brand} />
          </Card>
        )}
        <View className="gap-1">
          <AppText variant="label">Tipo de produção *</AppText>
          <View className="flex-row gap-2">
            {productionTypes.map((type) => (
              <Button
                key={type}
                size="sm"
                variant="outline"
                className={`flex-1 !px-1 ${production === type ? "!bg-brand-light" : "!border-border !bg-surface-muted"}`}
                accessibilityState={{ selected: production === type }}
                leftIcon={<Package size={16} color={brand} />}
                onPress={() => setProduction(type)}
              >
                {type}
              </Button>
            ))}
          </View>
          <AppText variant="caption" tone="secondary">
            {production === "Sob demanda"
              ? "Produto produzido conforme os pedidos."
              : "Informe a quantidade disponível em estoque."}
          </AppText>
        </View>
        {production === "Estoque" && (
          <Input
            label="Estoque disponível"
            value={stock}
            onChangeText={setStock}
            keyboardType="decimal-pad"
          />
        )}
        <View className="flex-row items-center justify-between">
          <AppText variant="label">Ativo</AppText>
          <Switch
            accessibilityLabel="Produto ativo"
            value={active}
            trackColor={{ true: brand }}
            onValueChange={setActive}
          />
        </View>
        <Input
          label="Observações"
          value={notes}
          onChangeText={setNotes}
          multiline
          inputContainerClassName="!h-auto min-h-14"
        />
        <View className="flex-row gap-2">
          <Button
            variant="outline"
            size="md"
            className="flex-1 !px-1"
            onPress={back}
          >
            Cancelar
          </Button>
          <Button size="md" className="flex-1 !px-1" onPress={submit}>
            {current ? "Salvar alterações" : "Salvar"}
          </Button>
        </View>
        {current?.active && (
          <Button
            size="sm"
            variant="outline"
            className="!border-danger !bg-danger-light"
            leftIcon={<Trash2 size={16} color={colors.danger.default} />}
            onPress={deactivate}
          >
            <AppText variant="label" tone="danger">
              Inativar produto
            </AppText>
          </Button>
        )}
      </PageScroll>
    </AppScreen>
  );
}
