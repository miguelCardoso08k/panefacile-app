import { Image, View } from "react-native";

import type { Product } from "@/src/data/mock-store";
import { AppText } from "@/src/components/ui";

export function ProductImage({
  product,
  large = false,
}: {
  product: Pick<Product, "photoUri" | "icon">;
  large?: boolean;
}) {
  const size = large ? "h-24 w-24" : "h-11 w-11";
  return product.photoUri ? (
    <Image
      source={{ uri: product.photoUri }}
      className={`${size} rounded-full`}
    />
  ) : (
    <View
      className={`${size} items-center justify-center rounded-full bg-surface-muted`}
    >
      <AppText
        className={large ? "!text-5xl !leading-[60px]" : "!text-2xl !leading-8"}
      >
        {product.icon}
      </AppText>
    </View>
  );
}
