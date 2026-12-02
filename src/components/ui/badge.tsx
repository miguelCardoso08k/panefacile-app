import { View, type ViewProps } from "react-native";

import { radius, spacing, statusColors } from "@/src/theme";

import { AppText } from "./app-text";

type BadgeVariant = "success" | "warning" | "danger" | "info" | "neutral";

const toneVariants = {
  green: "success",
  gold: "warning",
  red: "danger",
  gray: "neutral",
} as const;

interface BadgeProps extends ViewProps {
  variant?: BadgeVariant;
  label?: string;
  tone?: keyof typeof toneVariants;
  className?: string;
}

export function Badge({
  children,
  variant,
  label,
  tone,
  className = "",
  style,
  ...props
}: BadgeProps) {
  const colors =
    statusColors[variant ?? (tone ? toneVariants[tone] : "neutral")];

  if (children && label)
    return (
      <View
        {...props}
        className={`self-start flex-row gap-1 ${className}`}
        style={[
          {
            backgroundColor: colors.background,
            borderRadius: radius.sm,

            paddingHorizontal: spacing[3],
            paddingVertical: spacing[1],
          },
          style,
        ]}
      >
        <View>
          <AppText
            variant="caption"
            style={{
              color: colors.foreground,
            }}
          >
            {children}
          </AppText>
        </View>
        <View>
          <AppText
            variant="caption"
            tone="primary"
            style={{
              color: colors.foreground,
            }}
          >
            {label}
          </AppText>
        </View>
      </View>
    );

  return (
    <View
      {...props}
      className={`self-start ${className}`}
      style={[
        {
          backgroundColor: colors.background,
          borderRadius: radius.sm,

          paddingHorizontal: spacing[3],
          paddingVertical: spacing[1],
        },
        style,
      ]}
    >
      <AppText
        variant="caption"
        style={{
          color: colors.foreground,
        }}
      >
        {children ?? label}
      </AppText>
    </View>
  );
}
